import {it,expect} from 'vitest'
import {createNewRun,rollInitialStats} from '../../src/tuTien/engine'
import {act,start,facts,type Act} from '../../src/tuTien/fair'
import type {PlayerRun} from '../../src/tuTien/types'
const born=()=>createNewRun({name:'An',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])})
function turn(r:PlayerRun,a:Act){
 const g=r.arts!.game!
 return act(r,g.key,g.table!.turn,a)
}
it('1000 lots, three professions, reload and double settlement',()=>{
 const base=born()
 for(let seed=0;seed<1000;seed++){
 let r=structuredClone(base)
 r.linhThach=70;r.spirit=20
 start(r,13,false,0,seed,true)
 const f=facts(r.arts!.game!.table!.lot)
 turn(r,{op:'scan',id:f.part,angle:f.angle,light:0})
 r=JSON.parse(JSON.stringify(r))
 turn(r,{op:f.spirit?'soul':'fake'})
 turn(r,{op:'claim'})
 start(r,12,false)
 const a=seed%2?['wax','oil','rub']:['key','bell','file']
 a.forEach((id,i)=>{turn(r,{op:'link',id,other:['alibi','dawn','oath'][i]});turn(r,{op:'pick',id})})
 turn(r,{op:'judge'});turn(r,{op:'claim'})
 start(r,14,false)
 const g=r.arts!.game!,t=g.table!
 for(let i=0;i<8&&!t.done;i++)turn(r,{op:'jump'})
 expect(t.win).toBe(true)
 turn(r,{op:'claim'})
 const after=r.linhThach
 act(r,g.key,t.turn,{op:'claim'})
 expect(r.linhThach).toBe(after)
 expect(r.arts!.market!.owned[0]).toMatchObject({known:true,seed,price:70-after})
 expect(r.arts!.rank.slice(12)).toEqual([1,1,1])
 }
})
it('missing proof rejected, false accusation retained',()=>{
 const r=born();start(r,12,false)
 turn(r,{op:'judge'})
 expect(r.arts!.game!.table!.done).toBe('')
 for(const [id,other] of [['alibi','key'],['dawn','bell'],['oath','file']]){
 turn(r,{op:'link',id,other});turn(r,{op:'pick',id})
 }
 turn(r,{op:'judge'});turn(r,{op:'claim'})
 const report=r.arts!.market!.cases[0]
 expect(report.truth).not.toBe(report.public)
 expect(r.arts!.market!.memory).toBe(1)
})
it('practice, stale bid and insufficient capital',()=>{
 const r=born();r.linhThach=0
 start(r,14,true)
 const g=r.arts!.game!
 turn(r,{op:'jump'});act(r,g.key,0,{op:'jump'})
 expect(g.table!.turn).toBe(1)
 turn(r,{op:'leave'});turn(r,{op:'claim'})
 expect(r.arts!.market).toBeUndefined()
 start(r,14,false);turn(r,{op:'jump'})
 expect(r.arts!.game!.table!.turn).toBe(0)
 turn(r,{op:'leave'});turn(r,{op:'claim'})
 expect(r.linhThach).toBe(0)
})
