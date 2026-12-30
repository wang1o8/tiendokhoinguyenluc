import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const root='public/story/packs/',m=read('public/story/manifest.json')
const files=fs.readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.json')).map(x=>'/story/packs/'+x.replaceAll('\\','/')).sort()
const missing=files.filter(f=>!m.packs.includes(f)),obsolete=m.packs.filter(f=>!files.includes(f))
if(process.argv.includes('--register')&&missing.length){
 m.packs.push(...missing)
 fs.writeFileSync('public/story/manifest.json',JSON.stringify(m,null,2))
}
assert.deepEqual(obsolete,[])
assert.equal(files.length,m.packs.length)
const loc=read('public/story/catalog/locations.json')
const events=new Map(),counts={},ex={},rows=[]
for(const file of files){
 const p=read('public'+file),path=file.split('/')[4]
 if(file.includes('/paths/'))counts[path]=(counts[path]??0)+p.events.length
 if(/_ex/i.test(file))ex[file]=p.events.length
 for(const e of p.events){
 assert(!events.has(e.id),e.id)
 events.set(e.id,{e,file})
 }
}
const flags=new Set(),targets=new Set(),edges=[]
for(const {e} of events.values())for(const c of e.choices)for(const [k,o] of Object.entries(c)){
 if(!k.startsWith('on_')||!o)continue
 for(const id of [o.queue_event?.id,o.next_event].filter(Boolean)){assert(events.has(id),id);targets.add(id)
 const target=events.get(id)
 const extra=target.e.trigger?.require_flags?.filter(f=>!o.effects?.add_flags?.includes(f)&&!e.trigger?.require_flags?.includes(f))??[]
 edges.push([e.id,e.choices.indexOf(c),k,id,o.queue_event?.id===id?o.queue_event.delay_turns:0,extra.join('|')].join(','))}
 for(const f of o.effects?.add_flags??[])flags.add(f)
}
for(const [id,{e,file}] of events){
 const t=e.trigger??{},sites=t.require_locations?.map(k=>loc.find(x=>x.id===k))??[]
 assert(sites.every(Boolean),id)
 const missing=(t.require_flags??[]).filter(f=>!flags.has(f))
 const cap=sites.length&&Math.min(...sites.map(x=>x.minStage))>t.max_realm?Math.min(...sites.map(x=>x.minStage)):0
 const status=[missing.length?'check-flag':false,t.queued_only&&!targets.has(id)?'check-queue':false,cap?'cap-'+cap:false,sites.some(x=>x.worldId==='linh_gioi')?'world-by-site':false].filter(Boolean)
 rows.push([file,id,e.type,status.join('+')||'registered',t.exact_age??'',(t.require_flags??[]).join('|'),(t.require_locations??[]).join('|')].join(','))
}
fs.writeFileSync('docs/gameplay-reborn/merge7/events.csv','file,id,type,static_status,age,flags,places\n'+rows.join('\n'))
fs.writeFileSync('docs/gameplay-reborn/merge7/edges.csv','from,choice_index,outcome,to,delay_turns,additional_flags\n'+edges.join('\n'))
console.log('edges',edges.length,'additional flags',edges.filter(x=>!x.endsWith(',')).length)
const manifest=read('public/orchestra/manifest.json'),release='public/orchestra/releases/'+manifest.release+'/'
const registry=k=>fs.readFileSync(release+k+'.jsonl','utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x))
const data=read('src/tuTien/expedition.json')
for(const [key,list] of [['methods',data.gear],['treasures',data.gear],['places',data.towns],['realms',data.realms]]){
 const present=new Set(list.map(x=>x.id))
 const missing=registry(key).filter(x=>!present.has(x.id))
 console.log(key,'missing IDs',missing.map(x=>x.id))
}
const actors={},windows=[]
for(const item of manifest.routes){
 const q=read(release+item.id+'.json')
 if(q.nodes.length>2)assert.deepEqual(q,read('story_pipeline/inbox/orchestra/v4/routes/'+item.id+'.json'))
 for(const n of q.nodes){
  const offset=q.nodes.length>2?13:null
  const earliest={bskt_y17_craft_04:34,bskt_y17_craft_05:38}[n.id]??n.year_window[0]
  windows.push([q.arc_id,n.id,n.location,...n.year_window,offset?earliest+offset:'local',offset?n.year_window[1]+offset:'local'].join(','))
 }
 for(const a of q.actors)actors[a.id]=a.name
}
fs.writeFileSync('docs/gameplay-reborn/merge7/windows.csv','arc,scene,source_site,script_from,script_to,world_from,world_to\n'+windows.join('\n'))
console.log({counts,ex,files:files.length,events:events.size,targets:targets.size,issues:rows.filter(x=>x.includes('check-')).length,actors:Object.keys(actors).length})
if(process.argv.includes('--sync')){
 const records=['creatures','factions'].flatMap(k=>registry(k).map(x=>{
 const f=x.mechanics.facts
 return {id:x.id,name:x.name,world:x.world_id,group:k,base:f.mountain_gate_id??f.habitat??'',seasons:Array.isArray(f.season)?f.season:[],links:x.relations.map(v=>v.target_id).filter(Boolean)}
 }))
 fs.writeFileSync('src/tuTien/encounters.json',JSON.stringify({actors,records},null,2))
}
