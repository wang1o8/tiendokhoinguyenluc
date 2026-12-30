import {it,expect} from 'vitest';
import {createNewRun,rollInitialStats,advanceSeason,settleEnding,finishRunInPlace} from '../../src/tuTien/engine';
import {act,heir,inherit,sectRank,epilogues,offer} from '../../src/tuTien/kin';
import type {MetaProgress} from '../../src/tuTien/types';
const born=()=>createNewRun({name:'Hà',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])});
const meta:MetaProgress={legacy:0,totalRuns:0,bestStage:1,endings:[],unlockedBackgrounds:[],unlockedTalents:[],openedGates:[]};
function life(){
 const r=born();
 r.linhThach=500;r.age=21;r.stage=2;r.locationId='that_huyen';
 for(let i=0;i<3;i++)advanceSeason(r,act(r,{kind:'visit',i:0})!.time);
 advanceSeason(r,act(r,{kind:'adopt'})!.time);
 advanceSeason(r,act(r,{kind:'build'})!.time);
 finishRunInPlace(r,'e_house');
 return settleEnding(r,meta);
}
it('archives exactly once and resumes in a later year',()=>{
 const a=life();
 expect(epilogues(a.run)).toEqual([0,1]);
 expect(heir(a.meta)).toBeTruthy();
 expect(settleEnding(a.run,a.meta).meta.chronicle?.lives).toHaveLength(1);
 const b=born();inherit(b,a.meta,true);
 expect(b.age).toBe(10);
 expect(b.year).toBeGreaterThan(a.run.year);
 expect(b.atlas?.reports.length).toBeGreaterThan(0);
 expect(b.kin?.parent).toBe(0);
});
for(const close of [true,false])it('guards cave and alternative reward '+close,()=>{
 const a=life(),b=born();inherit(b,a.meta,close);
 b.locationId='gia_nguyen';
 expect(act(b,{kind:'claim',i:0})).toBeUndefined();
 b.locationId='that_huyen';
 const cash=b.linhThach;
 expect(act(b,{kind:'claim',i:0})).toBeTruthy();
 expect(b.linhThach-cash).toBe(close?90:45);
 expect(act(structuredClone(b),{kind:'donate',i:0})).toBeUndefined();
 expect(a.meta.chronicle?.used).toEqual([]);
});
it('respects age and location and cannot repeat a finished bond',()=>{
 const r=born();r.locationId='that_huyen';r.linhThach=500;
 expect(offer(r,{kind:'visit',i:1}).enabled).toBe(false);
 for(let i=0;i<3;i++)act(r,{kind:'visit',i:0});
 expect(act(r,{kind:'visit',i:0})).toBeUndefined();
 expect(offer(r,{kind:'marry',i:0}).enabled).toBe(false);
 expect(offer(r,{kind:'adopt'}).enabled).toBe(false);
});
it('tracks promotions per sect',()=>{
 const r=born();r.sectId='a';r.contribution=240;
 for(let i=0;i<3;i++)act(r,{kind:'promote'});
 expect(sectRank(r)).toBe(3);
 expect(r.contribution).toBe(0);
 r.sectId='b';expect(sectRank(r)).toBe(0);
});
