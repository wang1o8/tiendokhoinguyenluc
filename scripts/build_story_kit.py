import json,re,sys,csv
from pathlib import Path
root=Path(__file__).resolve().parents[1]
v=root/'story_pipeline/v2'
pub=root/'public/story'
def read(f):return json.loads(f.read_text('utf-8-sig'))
def save(f,d):f.write_text((d if isinstance(d,str) else json.dumps(d,ensure_ascii=False,indent=2))+'\n','utf8')
def cat(k):return read(pub/'catalog'/f'{k}.json')
def obj(p,required=None):return dict(type='object',properties=p,required=list(p) if required is None else required,additionalProperties=False)
def arr(i,n=1,m=100):return dict(type='array',items=i,minItems=n,maxItems=m)
def enum(a):return dict(type='string',enum=list(a))
S={'type':'string'}
I={'type':'integer'}
B={'type':'boolean'}
def build():
 r=read(v.parent/'REGISTRY.json')
 r.update(version='2.0.0',worlds=['pham_gioi','linh_gioi'],draft_worlds=['ma_gioi','quy_gioi','yeu_gioi','tien_gioi','other','unknown'],items=list(cat('items')),map={x['id']:[x['worldId'],x['minStage']] for x in cat('locations')})
 for k in ['backgrounds','talents','endings','locations']:r[k]=[x['id'] for x in cat(k)]
 r['realms']=r['realms'][:6]+[dict(id=i,name=cat('realm_names')[str(i)],dc_min=i+9,dc_max=i+14) for i in range(7,10)]
 paths={p['id']:p['gauge'] for p in r['cultivation_paths']}
 save(v/'REGISTRY.json',r)
 def schema(name,s):save(v/'schemas'/f'{name}.json',s)
 def seal(x):
  if isinstance(x,dict):
   if x.get('type')=='object':x['additionalProperties']=False
   for val in x.values():seal(val)
 s=read(v.parent/'AI_STUDIO_SCHEMA.json')
 p=s['properties']
 p.update(version=dict(type='integer',enum=[2]),path_id=enum(['common',*paths]),world=enum(r['worlds']),pack_id=S,source_chapters=S)
 s=obj(p)
 p['events'].update(minItems=1,maxItems=30)
 ev=p['events']['items']
 ev['required']=list(ev['properties'])
 e=ev['properties']
 e['id']=S
 e['weight']=dict(I,minimum=1,maximum=20)
 t=e['trigger']
 t['required']=['min_realm','max_realm','once']
 tp=t['properties']
 for k in ['backgrounds','talents','locations']:tp['require_'+k]=arr(enum(r[k]))
 tp['content_tags']=arr(enum(['catastrophe','mature','gore']),1,3)
 tp.update(queued_only=B,unaligned=B,min_realm=dict(I,minimum=1,maximum=9),max_realm=dict(I,minimum=1,maximum=9))
 e['choices'].update(minItems=2,maxItems=4)
 c=e['choices']['items']['properties']
 for k in ['roll','require_stat']:c[k]['required']=list(c[k]['properties'])
 o=c['on_success']['properties']
 o['effects']['properties'].pop('time_cost',None)
 o['effects']['properties']['add_items']=arr(enum(r['items']))
 o['ending_id']=enum(r['endings'])
 o['queue_event']=obj(dict(id=S,delay_turns=dict(I,minimum=1)))
 for k in ['on_fail','on_fumble','on_crit']:c[k]=c['on_success']
 seal(s)
 schema('events',s)
 schema('draft',obj(dict(p,kind=enum(['draft']),world=enum(r['draft_worlds'][:-1]))))
 seg=obj(dict(start_marker=I,end_marker=I,start_heading=S,end_heading=S,world=enum(r['worlds']+r['draft_worlds']),world_name=S,evidence=arr(S),confidence=enum(['high','medium','low']),needs_review=B,realm_basis=S,conflicts=arr(S,0),beats=arr(S,0)))
 schema('analysis',obj(dict(kind=enum(['analysis']),path_id=enum(paths),source_chapters=S,segments=arr(seg),missing=arr(S,0))))
 schema('review',obj(dict(kind=enum(['review']),target=S,issues=arr(obj(dict(id=S,problem=S,evidence=S,fix=S)),0),ready=B)))
 stats=obj(dict.fromkeys(r['stats'],I),[])
 base=dict(id=S,name=S,desc=S,cost=I)
 for k,x in dict(backgrounds=obj(dict(base,stats=stats,linhThach=I,startLocation=enum([a for a,b in r['map'].items() if b==['pham_gioi',1]]),startItems=arr(enum(r['items'])),flags=arr(enum(r['core_flags']))),[*base,'stats','linhThach','startLocation']),talents=obj(dict(base,quality=enum('white green blue purple orange'.split()),stats=stats,tuViPct=I,checkBonus=I,lifespanBonus=I,rerollStart=I),[*base,'quality']),endings=obj(dict(id=S,title=S,subtitle=S,text=S,bonusLegacy=I))).items():
  schema(k,obj(dict(kind=enum([k]),entries=arr(x,1,30))))
 save(v/'STYLE_GUIDE.md',(v.parent/'STYLE_GUIDE.md').read_text('utf-8-sig').replace('Phàm Nhân Tu Tiên Lộ','Tiên Đồ Khởi Nguyên Lục · Khởi'))
 jobs=[]
 with (v/'index/audit.csv').open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(['file','world','count','check_world_or_realm','review_title_or_text'])
  for path,g in paths.items():
   idx={};done=set()
   for file in sorted((pub/'packs/paths'/path).glob('*.json')):
    d=read(file);a=[];b=[]
    done.add(file.stem.removeprefix('pham_'+path+'_'))
    for x in d['events']:
     idx[x['id']]=x['title'];tr=x.get('trigger') or {}
     if any(r['map'].get(loc,[None])[0]!=d['world'] for loc in tr.get('require_locations',[])) or (d['world']=='pham_gioi' and tr.get('min_realm',0)>=7):a.append(x['id'])
     if re.search('linh giới|phi thăng|tiên giới|ma giới|luyện hư|hợp thể|đại thừa',x['title']+' '+x['text'],re.I):b.append(x['id'])
    w.writerow([file.name,d['world'],len(d['events']),' '.join(a),' '.join(b)])
   save(v/'index'/f'{path}.json',idx)
   for file in sorted((v.parent/'chunks'/path).glob('*.txt')):
    if file.stem in done:continue
    name=path+'_'+file.stem
    jobs.append(name)
    save(v/'jobs'/f'{name}.md',f"""Đính kèm chunks/{path}/{file.name}, index/{path}.json và REGISTRY.json. Schema analysis.json.
Phân tích path_id={path}, gauge tham chiếu {g}, source_chapters={file.stem}. Chưa viết event.
Đọc theo thứ tự marker ===== CHƯƠNG n =====. Ghi riêng số của marker và tiêu đề thật trong văn bản, ghi thiếu nếu không có. Báo nhảy số, lặp, phần bị cắt trong missing. Tách đoạn liên tiếp theo nơi nhân vật thực sự hoạt động, ghi cảnh chuyển tiếp trong conflicts. Nếu đổi giới giữa chương, ghi mốc cảnh và cho phép hai đoạn cùng chạm marker ấy. Không bỏ khoảng trống.
Mỗi đoạn nêu ít nhất hai căn cứ có số chương (địa danh, quy luật, nhân vật đã qua cổng hay chưa). Lời đồn, hồi tưởng, tên truyện, sức mạnh hay số chương không đủ xác nhận. Thiếu căn cứ dùng unknown, thế giới mới dùng other kèm tên. needs_review=true nếu chưa chắc, số lệch, xuyên giới hoặc world chưa mở. Đề xuất cảnh giới game qua realm_basis, không ép tương đương. beats ghi từng xung đột, lựa chọn, cái giá và dư âm có thể chơi, loại mô-típ đã thấy trong index. Chỉ trả JSON.""")
 save(v/'index/jobs.json',jobs)
 print(len(jobs),r['map'])
if __name__=='__main__':build()
