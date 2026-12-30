import {examine,review,pending,chains} from '../../src/tuTien/dossier'
import {writeFileSync} from 'node:fs'
import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {begin,attempt,options,validate,verdict,age,epilogues,type Route} from '../../src/tuTien/orchestra'
const tags=(i:number)=>({catastrophe:!!(i&1),mature:!!(i&2),gore:!!(i&4)})
const release=JSON.parse(readFileSync('public/orchestra/manifest.json','utf8')).release
const load=(id:string):Route=>validate(JSON.parse(readFileSync('public/orchestra/'+(release?'releases/'+release+'/':'')+id+'.json','utf8')))
for(const file of ['ben_song_khong_ten','muoi_ba_tieng_mo','viet_quoc_phong_hoa']){
 test(file+' · eight filters, all scenes and endings',()=>{
 const r=load(file),seen=new Set(),ends=new Set(),subs=new Set()
 const traces:Record<string,unknown>={}
 let seed=7
 const rand=(n:number)=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
 for(let i=0;i<640;i++){
 const t=tags(i)
 const args=[rand(r.origin_hooks.length),rand(r.talent_hooks.length),rand(r.entry_nodes?.length??1)] as const
 const steps:unknown[]=[]
 let l=begin(r,...args,t)
 for(let j=0;j<60;j++){
 if(r.endings.some(e=>e.ending_id===l.id)){
 ends.add(l.id)
 const parts=epilogues(r,l)
 for(const x of parts){
 subs.add(x.subending_id)
 traces[x.subending_id]??={i,args,t,steps,end:l.id,clues:l.s.clues??l.seen}
 }
 if(new Set(parts.map(x=>x.exclusion_group)).size!==parts.length)throw Error('duplicate epilogue')
 break
 }
 seen.add(l.id)
 if(l.id==='bskt_y0_mortal_03'&&l.verdict==null){
 const ids=i%13?chains[i%2]:['thread','ferry','seal']
 for(const id of ids)l=examine(examine(l,id),id,true)
 steps.push(ids);l=verdict(r,l);continue
 }
 if(pending(l)){const d=i%3?'publish':'hide';steps.push(d);l=review(l,d);continue}
 const cs=options(r,l,t)
 if(!cs.length)throw Error('blocked '+i+' '+l.id+' '+l.s.abs_year)
 const prev=l
 const c=cs[rand(cs.length)],roll=1+rand(20)
 steps.push([l.id,c.id??c.label,roll])
 l=attempt(r,l,c,t,roll)
 if(l.s.abs_year<prev.s.abs_year||(!l.s.pc_alive&&l.s.pc_death_year==null))throw Error('calendar')
 if(prev.s.pc_alive&&!l.s.pc_alive&&file.startsWith('ben_')&&age(l.s)!==l.s.descendant_age)throw Error('age')
 if(l.s.cave_loot_claimed?.length!==undefined&&new Set(l.s.cave_loot_claimed).size!==l.s.cave_loot_claimed.length)throw Error('loot')
 if(j===59)throw Error('loop')
 }
 }
 console.log(file,seen.size,ends.size,subs.size,r.subendings.filter(x=>!subs.has(x.subending_id)).map(x=>x.subending_id))
 if(process.env.TRACE7)writeFileSync('docs/gameplay-reborn/phase7/'+file+'.json',JSON.stringify(traces,null,2))
 expect(subs.size).toBe(r.subendings.length)
 expect([...seen].sort()).toEqual(r.nodes.map(n=>n.id).sort())
 expect([...ends].sort()).toEqual(r.endings.map(n=>n.ending_id).sort())
 },120000)
}
test('detect broken references',()=>{
 const r=load('ben_song_khong_ten')
 r.nodes[0].choices[0].outcomes[0].next='missing'
 expect(()=>validate(r)).toThrow()
})
