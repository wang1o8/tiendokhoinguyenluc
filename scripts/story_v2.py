"""Check an AI Studio response. Publication is explicit, never overwrite an existing pack."""
import argparse,re
from pathlib import Path
from jsonschema import Draft202012Validator
from build_story_kit import v,pub,read,save,cat,build

def check(ok,msg):
 if not ok:raise ValueError(msg)
def replace(path,data):
 tmp=path.with_suffix('.v2.tmp')
 save(tmp,data)
 tmp.replace(path)
def main():
 ap=argparse.ArgumentParser()
 ap.add_argument('file',type=Path)
 ap.add_argument('--publish',action='store_true')
 args=ap.parse_args()
 d=read(args.file)
 k=d.get('kind','events')
 check(k in ('events','analysis','review','draft','backgrounds','talents','endings'),'unknown schema')
 for err in Draft202012Validator(read(v/'schemas'/f'{k}.json')).iter_errors(d):
  raise ValueError(err.json_path+' '+err.message[:240])
 if k in ('analysis','review','draft'):
  check(not args.publish,'editorial only')
  return
 def unique(rows):
  ids={x['id'] for x in rows}
  check(len(ids)==len(rows) and all(re.fullmatch('[a-z][a-z0-9_]*',i) for i in ids),'duplicate/invalid id')
  return ids
 if k!='events':
  old=cat(k)
  check(not unique(d['entries']).intersection(x['id'] for x in old),'catalog id exists')
  if args.publish:
   replace(pub/'catalog'/f'{k}.json',old+d['entries'])
   build()
  return
 r=read(v/'REGISTRY.json')
 pid=d['pack_id'];path=d['path_id'];world=d['world']
 check(re.fullmatch(world+'_'+path+'_[a-z0-9_]+',pid),'pack_id prefix')
 manifest=pub/'manifest.json';m=read(manifest)
 ids=unique(d['events'])
 existing={x['id'] for x in cat('events')}
 for url in m['packs']:
  pack=read(pub.parent/url.lstrip('/'))
  check(pack['pack_id']!=pid,'existing pack')
  existing.update(x['id'] for x in pack['events'])
 check(not ids.intersection(existing),'existing event id')
 flags=unique(d['proposed_flags'])
 check(all(f.startswith(pid+'_') for f in flags|ids),'local prefix')
 allowed=flags|set(r['core_flags'])
 gauges={'tam_ma'}|{p['gauge'] for p in r['cultivation_paths'] if p['id']==path}
 made=set();edges={};reachable=set()
 for x in d['events']:
  i=x['id'];t=x['trigger'];lo=t['min_realm'];hi=t['max_realm']
  check(lo<=hi and (hi<=6 if world=='pham_gioi' else lo>=5),i+' realm')
  for loc in t.get('require_locations',[]):
   w,n=r['map'][loc];check(w==world and n<=hi,i+' location')
  check(not t.get('require_paths') and (path=='common' or not t.get('unaligned')),i+' path')
  if not t.get('queued_only'):reachable.add(i)
  if x['type']=='threshold' or 'condition' in t:
   match=re.fullmatch(r'([a-z_]+)\s*(>=|<=|>|<|==)\s*(-?\d+)',t.get('condition',''))
   check(match and match[1] in gauges|{'hp','spirit','age','linh_thach'},i+' condition')
  if x['type'] in ('hidden','variant'):check(x['weight']<=3,i+' weight')
  if x['type']=='hidden':check(t.get('require_flags'),i+' hidden')
  check(45<=len(x['text'].split())<=120,i+' text length')
  check(set(t.get('require_flags',[])+t.get('forbid_flags',[]))<=allowed,i+' flags')
  check(any('roll' in c for c in x['choices']),i+' missing roll')
  check(any(not any(a=='roll' or a.startswith('require_') for a in c) and not c['on_success'].get('ending_id') for c in x['choices']),i+' no free exit')
  edges[i]=set()
  for c in x['choices']:
   check(set(c.get('require_flags',[]))<=allowed,i+' choice flags')
   if 'roll' in c:check({'on_crit','on_success','on_fail','on_fumble'}<=c.keys(),i+' roll outcomes')
   for key,o in c.items():
    if not key.startswith('on_'):continue
    fx=o.get('effects',{})
    check(('gauge_key' in fx)==('gauge_delta' in fx) and fx.get('gauge_key','tam_ma') in gauges,i+' gauge')
    made.update(fx.get('add_flags',[]))
    check(set(fx.get('add_flags',[])+fx.get('remove_flags',[]))<=allowed,i+' effects flags')
    refs=[o['queue_event']['id']] if 'queue_event' in o else []
    if 'next_event' in o:refs.append(o['next_event'])
    check(len(refs)<=1 and set(refs)<=ids,i+' link')
    edges[i].update(refs)
 check(flags<=made,'missing flag producers')
 for _ in ids:reachable.update({j for i in reachable for j in edges[i]})
 check(ids==reachable,'unreachable queued event')
 def visit(i,stack):
  check(i not in stack,i+' cycle')
  if i in visited:return
  for j in edges[i]:visit(j,stack|{i})
  visited.add(i)
 visited=set()
 for i in ids:visit(i,set())
 if args.publish:
  folder='world' if path=='common' else 'paths/'+path
  file=pub/'packs'/folder/(pid+'.json')
  file.parent.mkdir(parents=True,exist_ok=True)
  check(not file.exists(),'file exists')
  save(file,d)
  m['packs'].append('/'+file.relative_to(pub.parent).as_posix())
  replace(manifest,m)
  build()
if __name__=='__main__':
 try:main();print('OK')
 except ValueError as e:raise SystemExit(str(e))
