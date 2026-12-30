import {it,expect} from 'vitest'
import {createNewRun,rollInitialStats,computeDerived,advanceSeason} from '../../src/tuTien/engine'
import {act,gear,power,empty,market,towns,trial,systems,realms,effect} from '../../src/tuTien/expedition'
const born=()=>createNewRun({name:'A',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])})
it('equips every entry once and preserves the two slots',()=>{
 const r=born();r.linhThach=100000
 expect(new Set(gear.map(x=>x.id)).size).toBe(146)
 for(const g of gear){
 expect(act(r,'equip',g.id,10)).toBe(1)
 expect(effect(g)).toBeTruthy()
 expect(power(r,g.kind)).toBeGreaterThanOrEqual(g.power)
 expect(act(r,'equip',g.id,10)).toBe(0)
 expect(computeDerived(r).atk).toBeGreaterThan(0)
 }
 expect(r.journey?.owned.length).toBe(146)
})
it('all 22 schools enter and their 131 records are reachable',()=>{
 const r=born();r.linhThach=99999;r.seasonIdx=0
 const j=r.journey=empty()
 j.town=towns.find(t=>market(r,t.id).supply===1)!.id
 j.cargo=12;j.methods=gear.at(-1)!.id;j.treasures=gear[0].id;j.owned=gear.map(x=>x.id)
 const seen=new Set()
 for(const sys of systems){
 const town:string|undefined=j.town
 if(sys==='tn_tu_chan_phap')delete j.town
 r.hp=r.hpMax;r.spirit=r.spiritMax
 const t=trial(r,sys)
 expect(t.ready,sys).toBe(true)
 expect(act(r,'trial',t.next[0].id,20)).toBe(1)
 expect(j.active).toBe(sys)
 j.town=town
 const queue=[...t.next]
 for(const x of queue){
 if(seen.has(x.id))continue
 seen.add(x.id)
 queue.push(...realms.filter(v=>v.sys===sys&&x.next.includes(v.id)))
 }
 }
 expect(seen.size).toBe(131)
})
it('trade conserves money, blocks duplicate purchases and responds to seasons',()=>{
 const r=born();r.linhThach=100
 const id=towns[1].id
 advanceSeason(r,act(r,'visit',id,1))
 const cash=r.linhThach,p=market(r,id).price
 expect(act(r,'buy','',1)).toBe(1)
 expect(act(r,'buy','',1)).toBeUndefined()
 advanceSeason(r,4)
 const sale=market(r,id).price
 expect(act(r,'sell','',1)).toBe(1)
 expect(r.linhThach).toBe(cash-p+sale-2)
 expect(act(r,'sell','',1)).toBeUndefined()
})