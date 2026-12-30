import {efficiency} from './duel';
import {computeDerived} from './engine';
import {REALM_MAX_SUB} from './data';
import {sealOf} from './shadow';
import type {PlayerRun} from './types';

export function forecast(r:PlayerRun,ritualScore=0,blocked=3){
  const d=computeDerived(r);
  const major=r.subLayer>=REALM_MAX_SUB[r.stage];
  const raw=Math.floor((d.stats.can_co+d.stats.ngo_tinh)*.4)+d.checkBonus;
  // Diminishing returns preserve the value of ritual choices for veteran cultivators.
  const base=r.stage<6?raw:Math.min(10,Math.min(raw,6)+Math.floor(Math.max(0,raw-6)/3));
  const dc=major?[0,15,17,18,20,21,23,25,27,29][r.stage]:9+r.stage;
  const support=major?(2*Number(r.river?.gift==='lotus'||r.river?.gift==='both')+Number(r.flags.includes(sealOf(r)))+2*Number(r.flags.includes('dao_bind'))):0;
  const key=r.stage+'_'+r.subLayer;
  const retry=Math.min(4,2*(r.setbacks?.[key]??0));
  const mod=base+support+(r.practiceBonus??0)+retry+(major?ritualScore:0);
  const test=(die:number)=>{
    const margin=die+mod-dc;
    const ok=die===20 || (die!==1 && margin>=0);
    return {ok,fatal:!ok && r.stage===9 && blocked<2 && margin<=-6,
      drop:!ok && major && r.subLayer>1 && margin<=-8 && retry<4 && blocked<3 && !r.flags.includes('art_co_tu')};
  };
  const faces=Array.from({length:20},(_,i)=>test(i+1));
  return {key,mod,dc,base,retry,support,test,win:faces.filter(f=>f.ok).length*5,
    death:faces.filter(f=>f.fatal).length*5,regress:faces.filter(f=>f.drop).length*5};
}

export function retreat(r:PlayerRun,seasons:number){
  const d=computeDerived(r);
  const rate=efficiency(r)*(9+r.thienTuPct*.24+d.stats.can_co*1.8)*(1+d.tuViRatePct/100)*(1+Math.max(0,r.stage-3)**2*.12);
  const limit=Math.max(0,Math.round(r.tuViMax*1.1)-r.tuVi);
  const gain=Math.min(limit,Math.round(rate*seasons));
  const needed=Math.max(0,Math.ceil((r.tuViMax-r.tuVi)/rate));
  return {gain,needed};
}

// Natural 20 accounts for the first five points. The remaining 18 faces
// share the extra probability, using the unused fraction of the seeded roll.
export function combatCrit(roll:{die:number;fraction:number},pct:number){
  if(roll.die===1||roll.die===20)return roll.die===20;
  return (roll.fraction*20-(roll.die-1))*90<Math.max(0,Math.min(50,pct)-5);
}
