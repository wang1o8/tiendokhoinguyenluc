import {describe,it,expect} from 'vitest';
import {createNewRun,getEventById,openStoryEvent,resolveChoiceWithRoll} from '../../src/tuTien/engine';
import {storyOf,afterword,nextChapter,useArt} from '../../src/tuTien/dao';
import {CULTIVATION_PATHS,type RealmStageId} from '../../src/tuTien/types';
import {REALM_MAX_SUB} from '../../src/tuTien/data';
import {forecast,retreat} from '../../src/tuTien/balance';
import {judge,ordeal} from '../../src/tuTien/ritual';
import {mirror,intent} from '../../src/tuTien/shadow';
import {startCombat} from '../../src/tuTien/engine';

function hero(){
 const r=createNewRun({name:'An',gender:'female',mode:'custom',backgroundId:'thu_sinh',talentIds:[],stats:{nhuc_than:7,can_co:9,ngo_tinh:9,than_phap:7,than_thuc:7,khi_van:7},thienTuPct:65});
 r.linhThach=500;
 return r;
}
describe('Đạo truyện',()=>{
 for(const path of CULTIVATION_PATHS)it(path.name+' · ba chương và tám tổ hợp lựa chọn',()=>{
   for(let mask=0;mask<8;mask++){
    const r=hero();r.pathId=path.id;
    for(const [i,stage] of ([3,6,8] as const).entries()){
      r.stage=stage;
      expect(nextChapter(r)).toBe(i);
      const ev=storyOf(r,i)!;
      openStoryEvent(r,ev);
      const restored=JSON.parse(JSON.stringify(r));
      expect(getEventById(ev.id,restored)?.text).toBe(ev.text);
      const index=(mask>>i)&1;
      resolveChoiceWithRoll(r,ev.choices[index],index);
      r.activeEvent=null;
    }
    expect(nextChapter(r)).toBe(-1);
    expect(afterword(r)).toBeTruthy();
    expect(ordeal(r).budget).toBe(mask&2?6:7);
    expect(r.flags.includes('dao_bind')).toBe(Boolean(mask&4));
    r.insight=2;r.hp=r.hpMax-1;r.activePetId='linh_ho';
    expect(useArt(r)).toBe(true);
    expect(useArt(r)).toBe(false);
   }
 });
});
describe('Xung quan',()=>{
 it('reduces later success and protects repeated attempts',()=>{
   const r=hero();r.practiceBonus=3;
   let prev=101;
   for(const n of [6,7,8,9]){
    r.stage=n as RealmStageId;r.subLayer=REALM_MAX_SUB[r.stage];
    const plan=forecast(r,7,2);
    expect(plan.win).toBeLessThan(prev);
    prev=plan.win;
    expect(plan.death).toBe(0);
    expect(forecast(r,-6,3).regress).toBe(0);
    r.setbacks={[plan.key]:2};
    expect(forecast(r,-6,1).regress).toBe(0);
    expect(forecast(r,7,2).retry).toBe(4);
   }
   expect(forecast(r,-4,1).death).toBeGreaterThan(0);
 });
 it('honors support, memory and retreat cap',()=>{
   const r=hero();r.stage=9;r.flags=['dao_guard','dao_share','art_ngu_thu_tu'];
   const t=ordeal(r);
   const a={ward:true,flow:t.pressure,face:true,marks:[...t.order],shields:[3,3,2]};
   a.marks[0]=(a.marks[0]+1)%t.tiles.length;
   expect(judge(r,a)?.corrected).toBe(t.order.length);
   expect(retreat(r,500).gain).toBe(Math.round(r.tuViMax*1.1));
   startCombat(r,mirror(r));
   const seq=Array.from({length:4},(_,i)=>intent({...r.activeCombat!,turn:i+1}));
   expect(new Set(seq).size).toBe(4);
 });
});
