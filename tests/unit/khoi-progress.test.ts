import {describe,it,expect} from 'vitest';
import {BACKGROUNDS,TALENTS,REALM_MAX_SUB} from '../../src/tuTien/data';
import {createNewRun,pickExploreEvent,openStoryEvent,resolveChoiceWithRoll,rollInitialStats} from '../../src/tuTien/engine';
import {CULTIVATION_PATHS,type RealmStageId} from '../../src/tuTien/types';
import {exercise} from '../../src/tuTien/practice';
import {ordeal,judge} from '../../src/tuTien/ritual';
function born(backgroundId='son_thon'){
 return createNewRun({name:'Vân',gender:'female',mode:'custom',backgroundId,talentIds:[],...rollInitialStats(backgroundId,[])})
}
describe('Khởi · tiến trình',()=>{
 it('keeps unique options and resolves both echoes',()=>{
   expect(new Set(BACKGROUNDS.map(b=>b.id)).size).toBe(32);
   expect(new Set(TALENTS.map(t=>t.id)).size).toBe(121);
   for(const bg of BACKGROUNDS)for(const i of [0,1]){
     const r=born(bg.id),ev=pickExploreEvent(r);
     expect(ev.id).toMatch(/^memory_/);
     openStoryEvent(r,ev);resolveChoiceWithRoll(r,ev.choices[i],i);
     r.activeEvent=null;r.stage=2;
     expect(pickExploreEvent(r).id).toBe('echo_'+ev.id+(i?'_debt':'_vow'));
   }
 });
 it('provides solvable exercises for every path',()=>{
   const r=born();r.stage=2;
   function solve(m:number[]):boolean{
     const a=exercise(r,m);
     return a.done?a.ok:m.length<7 && a.keys.some((_,i)=>solve([...m,i]));
   }
   for(const p of CULTIVATION_PATHS){
     r.pathId=p.id;
     for(let i=0;i<15;i++){r.rngState=i;expect(solve([]),p.name+' '+i).toBe(true)}
   }
 });
 it('scores all nine major trials and rejects excess protection',()=>{
   const r=born();
   for(let stage=1;stage<=9;stage++){
     r.stage=stage as RealmStageId;r.subLayer=REALM_MAX_SUB[r.stage];
     const t=ordeal(r),a={flow:t.pressure,marks:t.order,face:true,ward:false,shields:[2,2,2]};
     expect(judge(r,a)?.hits).toBe(t.order.length);
     expect(judge(r,{...a,shields:[3,3,3]})).toBeNull();
   }
 });
});
