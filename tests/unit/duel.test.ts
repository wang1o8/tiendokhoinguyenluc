import {expect,it} from 'vitest';
import {createNewRun,rollInitialStats,canBreakthrough,startCombat} from '../../src/tuTien/engine';
import {retreat} from '../../src/tuTien/balance';
import {circuit,experience,field,incoming} from '../../src/tuTien/duel';
import {intent} from '../../src/tuTien/shadow';
import {scene} from '../../src/tuTien/presentation';
import type {UiState} from '../../src/tuTien/store';
const born=()=>createNewRun({name:'A',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])});
it('can solve each orientation and does not allow a jump or revisit',()=>{
 const r=born();
 const canSolve=(path:number[]):boolean=>{
  const t=circuit(r,path);
  if(!t.valid)return false;
  if(t.won)return true;
  return [1,4,-1,-4].some(step=>canSolve([...path,t.last+step]));
 };
 for(let i=0;i<4;i++)for(let j=0;j<8;j++){
  r.rngState=i*16+j;
  expect(canSolve([])).toBe(true);
  const s=circuit(r,[]).start;
  expect(circuit(r,[s^15]).valid).toBe(false);
  expect(circuit(r,[s^1,s]).valid).toBe(false);
 }
});
it('requires a real feat for a major breakthrough and caps stockpiling',()=>{
 const r=born();
 const base=retreat(r,1).gain;r.stillness=4;
 expect(retreat(r,1).gain).toBeLessThan(base);
 expect(retreat(r,40).gain).toBe(Math.round(1.1*r.tuViMax));
 r.tuVi=r.tuViMax;expect(canBreakthrough(r)).toBe(false);
 experience(r,'visit_1_a');experience(r,'visit_1_a');
 expect(field(r).count).toBe(1);
 experience(r,'visit_1_b');expect(canBreakthrough(r)).toBe(true);
 r.stage=2;r.subLayer=13;
 expect(canBreakthrough(r)).toBe(false);
});
it('protects the calm menu and establishes a meaningful counterattack',()=>{
 const r=born(),ui={screen:'play',tab:'journal',subMode:'menu'} as UiState;
 expect(scene(ui,r)[0]).toBe('BGM_BenVang');
 startCombat(r,{name:'X',id:'son_tac',hp:65,def:4,atk:12,dodgePct:6,rewardLinhThach:50,rewardTuVi:25,realmLabel:'A'});
 expect(scene(ui,r)[0]).toContain('Battle');
 const c=r.activeCombat!;
 expect(incoming(c,20,false,false,false)).toBe(40);
 c.turn++;expect(intent(c)).toBe('heavy');
 expect(incoming(c,20,true,false,true)).toBe(20);
 c.turn++;expect(intent(c)).toBe('open');
});
