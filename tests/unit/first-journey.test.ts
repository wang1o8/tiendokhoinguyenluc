import {it,expect} from 'vitest';
import {flowStart,flowResult} from '../../src/tuTien/flow';
import {retreat} from '../../src/tuTien/balance';
import {createNewRun,rollBaseStats,rollInitialStats,rootMatches} from '../../src/tuTien/engine';
const born=()=>createNewRun({name:'A',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])});
it('preserves the underlying dice when changing an origin',()=>{
  const base=rollBaseStats();
  const a=rollInitialStats('son_thon',[],base);
  rollInitialStats('duoc_dong',['can_than'],base);
  expect(rollInitialStats('son_thon',[],base)).toEqual(a);
});
it('uses the same affinity rules as the hero sheet',()=>{
  expect(rootMatches('Kim','kiem_tu')).toBe(true);
  expect(rootMatches('Kim','co_tu')).toBe(false);
  expect(rootMatches('Hỗn Độn','quy_tu')).toBe(true);
});
it('checks both cycles at all five starting elements',()=>{
  const r=born();
  r.gauges={...r.gauges,tam_ma:4};
  for(let y=1;y<=5;y++){
    r.year=y;
    const path=(step:number)=>Array.from({length:5},(_,i)=>(flowStart(r)+step*i)%5);
    expect(flowResult(r,path(1))?.gain).toBe(Math.round(retreat(r,1).gain*1.2));
    expect(flowResult(r,path(2))?.relief).toBe(4);
    expect(flowResult(r,path(1))?.relief).toBe(0);
    expect(flowResult(r,path(0))).toBeNull();
  }
  expect(flowResult(r,[0,1,2,3,5])).toBeNull();
  r.stage=8;r.tuVi=109;r.tuViMax=100;
  expect(flowResult(r,[0,1,2,3,4])?.gain).toBeLessThanOrEqual(1);
});
