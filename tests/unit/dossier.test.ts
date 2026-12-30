import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {compatible} from '../../src/tuTien/heaven'
import {attempt,begin,options,verdict,validate,epilogues,type Life,type Route} from '../../src/tuTien/orchestra'
import {chains,examine,review,work,bequest,trades,pending,assess,exhibits} from '../../src/tuTien/dossier'
const json=(path:string)=>JSON.parse(readFileSync(path+'.json','utf8'))
const folder='public/orchestra/releases/'+json('public/orchestra/manifest').release+'/'
const load=(id:string):Route=>validate(json(folder+id))
const b=load('ben_song_khong_ten'),t={mature:false,gore:false,catastrophe:false}
function walk(l:Life,selection=0){
 return attempt(b,l,options(b,l,t)[selection],t,15)
}
const first=begin(b,0,0,0,t)
const trial=walk(walk(walk(walk(first),1)))
function fill(l:Life,ids:string[]){
 for(const id of ids)l=examine(examine(l,id),id,true)
 return l
}
test('two independent proofs, editable before locking, no numeric keys',()=>{
 for(const path of chains){
 const d=fill(trial,path)
 expect(assess(Object.fromEntries(Object.entries(exhibits).reverse()),chains,d.draft!)).toBe(true)
 expect(verdict(b,d).verdict).toBe(true)
 expect(verdict(b,fill(d,['thread'])).verdict).toBe(false)
 expect(()=>verdict(b,verdict(b,d))).toThrow()
 expect(()=>examine(trial,'1')).toThrow()
 expect(()=>examine(trial,path[0],true)).toThrow()
 d.draft!.found.shift()
 expect(()=>verdict(b,d)).toThrow()
 }
 expect(()=>verdict(b,fill(trial,['receipt','tide','tracing']))).toThrow()
 expect(options(b,trial,t)).toHaveLength(0)
})
test('legacy save without evidence cannot gain it from actor presence',()=>{
 const old=structuredClone(trial)
 delete old.s.clues;delete old.s.exhibits
 old.history=[]
 const upgraded=compatible(b,old)!
 expect(upgraded.s.exhibits).toEqual([])
 expect(verdict(b,fill(upgraded,chains[1])).verdict).toBe(true)
 expect(compatible(b,{...old,version:'999.0'})).toBeUndefined()
})
test('all seven trades finish as mortals and descendants dispose of each asset once',()=>{
 for(const [i,job] of trades.entries()){
 const lead=work(trial,i)
 expect(lead.s.silver).toBe(trial.s.silver+job[3])
 expect(()=>work(lead,i)).toThrow()
 let l=verdict(b,fill(lead,['thread','ferry','seal']))
 for(let j=0;j<30&&!pending(l);j++)l=walk(l)
 expect(pending(l)).toBe(true)
 expect(()=>review({...l,s:{...l.s,player_relation:'outsider'}},'hide')).toThrow()
 expect(options(b,l,t)).toHaveLength(0)
 for(const choice of ['publish','hide'] as const){
 const heir=review(l,choice)
 expect(heir.layers!.truth).toBe(l.layers!.truth)
 expect(heir.layers!.original).toBe(l.layers!.original)
 expect(()=>review(heir,choice)).toThrow()
 for(const to of ['port','family'] as const){
 let a=bequest(heir,to)
 expect(()=>bequest(a,to)).toThrow()
 for(let j=0;j<15&&!a.axes;j++)a=walk(a)
 expect(a.axes?.legacy).toBe(choice==='publish'?'exposed_false_hero':'praised_false_hero')
 if(to==='port')expect(a.axes?.port).toBe('port_thriving_refuge_hamlet')
 else expect(a.axes?.family).toBe(choice==='publish'?'restored_debt_paid':'hidden_reunited')
 }
 }
 }
 expect(()=>work({...trial,s:{...trial.s,silver:14}},6)).toThrow()
})
for(const id of [b.arc_id,'muoi_ba_tieng_mo','viet_quoc_phong_hoa']){
 test(id+' · replay every saved subending and withhold its evidence',()=>{
 const r=load(id),traces=json('docs/gameplay-reborn/phase7/'+id)
 expect(Object.keys(traces).sort()).toEqual(r.subendings.map(e=>e.subending_id).sort())
 for(const e of r.subendings){
 const key=e.subending_id,{args,t,steps,end}=traces[key]
 let l=begin(r,args[0],args[1],args[2],t)
 for(const step of steps){
 if(typeof step==='string')l=review(l,step==='hide'?'hide':'publish')
 else if(typeof step[2]==='string')l=verdict(r,fill(l,step))
 else{
 expect(l.id).toBe(step[0])
 const c=r.nodes.find(n=>n.id===l.id)!.choices.find(c=>(c.id??c.label)===step[1])!
 const year=l.s.abs_year
 l=attempt(r,l,c,t,step[2])
 if(c.action==='late_convoy')expect(l.s.abs_year).toBeGreaterThanOrEqual(Math.max(41,year))
 }
 }
 expect(l.id).toBe(end)
 expect(epilogues(r,l)).toContain(e)
 if(l.s.archiveYear)expect(l.history.at(-1)?.year).toBe(l.s.archiveYear)
 if(id==='viet_quoc_phong_hoa')l.seen=l.seen.filter(x=>!e.seeded_evidence.includes(x))
 else l.s.exhibits=l.s.exhibits.filter((x:string)=>x!==key)
 expect(epilogues(r,l)).not.toContain(e)
 }
 })
}
