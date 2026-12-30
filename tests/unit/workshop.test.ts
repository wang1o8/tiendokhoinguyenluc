import {it,expect} from 'vitest';
import {createNewRun,rollInitialStats,startCombat,computeDerived} from '../../src/tuTien/engine';
import {CULTIVATION_PATHS} from '../../src/tuTien/types';
import {PETS,ARTIFACTS} from '../../src/tuTien/data';
import {performJob,rank,invoke,poison,sparring,seal,technique} from '../../src/tuTien/workshop';
const born=()=>createNewRun({name:'A',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])});

for(const path of CULTIVATION_PATHS)it(path.name+' · one use per combat, including reload',()=>{
  const r=born();
  r.pathId=path.id;
  r.spirit=30;
  startCombat(r,sparring(r,20,10));
  if(path.id==='ngu_thu_tu'){
    expect(invoke(r)).toBeUndefined();
    r.activePetId=PETS[0].id;
  }
  const hp=r.hp;
  expect(invoke(r)).toBeTruthy();
  expect(invoke(JSON.parse(JSON.stringify(r)))).toBeUndefined();
  expect(performJob(r,0,false)).toBeUndefined();
  switch(path.id){
    case 'ma_tu':expect(r.hp).toBe(hp-Math.ceil(r.hpMax*.15));break;
    case 'phap_tu':expect(r.spirit).toBe(18);break;
    case 'co_tu':expect([0,1,2,3].map(()=>poison(r))).toEqual([8,8,8,0]);break;
    case 'dan_phu_tu':expect(r.activeCombat?.ward).toBe(2);break;
    case 'the_tu':expect(r.activeCombat?.ward).toBe(1);break;
    case 'kiem_tu':r.activeCombat!.enemyHp=1;expect(technique(r)?.power).toBe(3);break;
    case 'quy_tu':expect(technique(r)?.power).toBe(1.4);break;
    case 'ngu_thu_tu':expect(technique(r)?.power).toBe(1.6);break;
  }
});
it('limits upgrades to equipped targets and trade rank',()=>{
  const r=born();
  r.linhThach=500;
  const base=computeDerived(r).atk;
  for(const i of [0,1,2] as const){
    expect(performJob(r,i,true)).toBeUndefined();
    performJob(r,i,false);performJob(r,i,false);
    expect(rank(r,i)).toBe(1);
    if(i===2)continue;
    if(i===0)r.equipped.artifact=ARTIFACTS[0].id;
    else r.activePetId=PETS[0].id;
    const prev=computeDerived(r).atk;
    expect(performJob(r,i,true)).toBeTruthy();
    expect(computeDerived(r).atk).toBeGreaterThan(prev);
    expect(performJob(r,i,true)).toBeUndefined();
    r.activePetId=null;r.equipped.artifact=null;
    expect(computeDerived(r).atk).toBe(base);
  }
});
it('guards health, spirit and repeated rewards',()=>{
  const r=born();
  r.hp=1;r.spirit=0;
  r.pathId='ma_tu';
  startCombat(r,sparring(r,20,10));
  expect(invoke(r)).toBeUndefined();
  r.pathId='phap_tu';
  expect(invoke(r)).toBeUndefined();
  r.flags.push(seal(r));
  expect(sparring(r,20,10).rewardLinhThach).toBe(0);
});
