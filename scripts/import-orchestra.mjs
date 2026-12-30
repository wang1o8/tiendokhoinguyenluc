// Node 24+. Validate a complete snapshot before publishing its index.
import {readFileSync,readdirSync,existsSync,mkdirSync,renameSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {validate} from '../src/tuTien/orchestra.ts'
const root=resolve(process.argv[2]||'story_pipeline/inbox/orchestra/v4')
import {createHash} from 'node:crypto'
import {mkdtempSync} from 'node:fs'
const out=resolve('public/orchestra')
try{
const itemIds=JSON.parse(readFileSync(resolve('public/story/catalog/items.json'),'utf8'))
const rows={},routes=[],ids=new Set(),files=new Map()
const read=p=>readFileSync(p,'utf8').replace(/^\uFEFF/,'')
const safe=k=>{if(!/^[a-z0-9][a-z0-9_-]*$/i.test(k)||Object.hasOwn(Object.prototype,k))throw Error('Invalid key '+k);return k}
for(const dir of ['codex','atlas','realms']){
 const folder=join(root,dir)
 if(!existsSync(folder))continue
 for(const f of readdirSync(folder).filter(f=>f.endsWith('.jsonl'))){
 const k=safe(f.slice(0,-6))
 if(rows[k])throw Error('Duplicate category '+k)
 const lines=read(join(folder,f)).split(/\r?\n/).filter(x=>x.trim())
 rows[k]=lines.map((line,i)=>{
 const x=JSON.parse(line)
 if(k!=='realm_comparisons'){
 if(!x.id||!x.name||ids.has(x.id))throw Error(f+':'+(i+1)+' duplicate or missing id/name '+x.id)
 ids.add(x.id)
 }
 return x
 })
 files.set(k+'.jsonl',lines.join('\n')+'\n')
 }}
for(const k of ['places','connections','methods','creatures','recipes','resources','treasures','realms','realm_comparisons','factions','ancient_sites','battlefields'])if(!rows[k]?.length)throw Error('Missing '+k)
const realms=new Set(rows.realms.map(x=>x.id))
for(const x of rows.realm_comparisons)if(!realms.has(x.left_id)||!realms.has(x.right_id))throw Error(JSON.stringify([x.left_id,x.right_id]))
for(const x of rows.connections){
 const {from_id,to_id}=x.mechanics.facts
 if(!ids.has(from_id)||!ids.has(to_id))throw Error(x.id+' '+from_id+' '+to_id)
}
const extra=resolve('story_pipeline/runtime-routes')
for(const dir of [join(root,'routes'),extra].filter(existsSync))
for(const f of readdirSync(dir).filter(f=>f.endsWith('.json'))){
 const raw=read(join(dir,f)),r=validate(JSON.parse(raw)),id=safe(r.arc_id)
 for(const scene of r.nodes)for(const choice of scene.choices)for(const outcome of choice.outcomes){
 const item=outcome.world?.item
 if(item&&!(Array.isArray(itemIds)?itemIds.some(x=>x.id===item):Object.hasOwn(itemIds,item)))throw Error('Unknown reward item '+item)
 }
 if(files.has(id+'.json')||id==='manifest')throw Error('Duplicate route '+id)
 if(r.status&&r.status!=='complete'&&r.status!=='released')throw Error('Unfinished '+id)
 files.set(id+'.json',raw)
 routes.push({id,title:r.title||id.replaceAll('_',' '),faces:r.perspective_contracts?.map(x=>x.perspective_id.replaceAll('_',' '))||[],version:r.version,nodes:r.nodes.length})
}
if(!routes.length)throw Error('Missing routes')
const mapping=join(root,'catalogs','v3_bskt_id_map.json')
if(existsSync(mapping)){
 const map=JSON.parse(read(mapping))
 const catalog={}
 for(const kind of ['backgrounds','talents','endings']){
 const entries=JSON.parse(read(join(root,'catalogs',kind+'_v3_bskt.json'))).entries
 catalog[kind]=entries.map(x=>({...x,hook:map[kind+'_map']?.find(y=>y.catalog_id===x.id)}))
 }
 files.set('bskt-hooks.json',JSON.stringify(catalog))
}
const release=createHash('sha256').update(JSON.stringify([...files])).digest('hex').slice(0,20)
const manifest={release,routes,counts:Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v.length]))}
if(!process.argv.includes('--check')){
 const base=join(out,'releases')
 mkdirSync(base,{recursive:true})
 const target=join(base,release)
 const ptr=join(out,'manifest.json')
 const old=existsSync(ptr)?JSON.parse(read(ptr)):null

 for(const prior of old?.routes??[]){
 const cur=routes.find(r=>r.id===prior.id)
 if(!cur)throw Error('Missing live arc '+prior.id)
 if(cur.version===prior.version&&old.release&&read(join(base,old.release,prior.id+'.json'))!==files.get(cur.id+'.json'))throw Error('Content changed without version bump '+cur.id)
 if(cur.version.localeCompare(prior.version,'en',{numeric:true})<0)throw Error('Version rollback '+prior.id)
 }
 if(!existsSync(target)){
 const stage=mkdtempSync(join(base,'.stage-'))
 for(const [f,data] of files)writeFileSync(join(stage,f),data)
 renameSync(stage,target)
 }
 for(const [f,data] of files)if(read(join(target,f))!==data)throw Error('Corrupt '+f)
 const temp=ptr+'.'+process.pid+'.tmp'
 writeFileSync(temp,JSON.stringify(manifest,null,2))
 renameSync(temp,ptr)
}
console.log(manifest.counts,routes.length+' routes',release)
}catch(err){
 if(!process.argv.includes('--check')){
 const q=resolve('.backup/orchestra-quarantine')
 mkdirSync(q,{recursive:true})
 writeFileSync(join(q,Date.now()+'.json'),JSON.stringify({root,error:String(err)}))
 }
 throw err
}
