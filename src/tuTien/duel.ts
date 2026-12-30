import {REALM_MAX_SUB} from './data';
import type {PlayerRun,EnemyDef,CombatState} from './types';
export function foe(e:EnemyDef,stage:number){
  if(/^(mirror_|spar_)/.test(e.id))return e;
  // Stage floors keep old mortal encounters relevant without scaling to equipped gear.
  const s=[1,1.5,2.4,3.8,6,9.5,14,21,32][stage-1]??1;
  const tier=Math.min(1.45,1+Math.max(0,e.hp-65)/800);
  return {...e,hp:Math.max(e.hp,Math.round(235*s*tier)),atk:Math.max(e.atk,Math.round(49*s*tier)),
    def:Math.max(e.def,Math.round(10*s))};
}
export function incoming(c:CombatState,def:number,heavy:boolean,fumble:boolean,guard:boolean){
  const hit=Math.max(c.enemy.atk*.32,c.enemy.atk-def*.45);
  return Math.max(1,Math.round(hit*(heavy?2:1)*(fumble?1.35:1)*(guard?.25:1)));
}
export function field(r:PlayerRun){
  const count=r.flags.filter(f=>f.startsWith('visit_'+r.stage+'_')).length;
  const marks=[count>=2,r.flags.includes('victory_'+r.stage),r.flags.includes('gather_'+r.stage),r.flags.includes('array_'+r.stage),r.flags.includes('spar_'+r.stage),r.flags.includes('ferry_'+r.stage)];
  const needed=r.stage===1?1:r.stage<6?2:3;
  const done=marks.filter(Boolean).length;
  return {count,marks,needed,done,blocked:r.subLayer>=REALM_MAX_SUB[r.stage]&&done<needed};
}
export function experience(r:PlayerRun,key:string){
  if(!r.flags.includes(key))r.flags.push(key);
  r.stillness=0;
}
export const efficiency=(r:PlayerRun)=>1-.12*Math.min(4,r.stillness??0);
export function layout(r:PlayerRun){
  const seed=(r.rngState>>>0)%8;
  const transform=(n:number)=>{
    let x=n%4,y=Math.floor(n/4);
    if(seed&1)x=3-x;
    if(seed&2)y=3-y;
    if(seed&4)[x,y]=[y,x];
    return x+4*y;
  };
  const variants=[[0,2,9,15,5,6,10],[0,8,6,15,4,5,14],[0,3,12,15,5,10,13],[0,7,8,15,6,9,14]];
  const variant=((r.rngState>>>4)+r.stage)%4;
  const [start,a,b,end,...fire]=variants[variant].map(transform);
  return {start,a,b,end,fire,budget:variant===2?14:12};
}
export function circuit(r:PlayerRun,steps:number[]){
  const l=layout(r);
  const path=[l.start,...steps];
  const cost=steps.reduce((n,x)=>n+1+Number(l.fire.includes(x)),0);
  const valid=cost<=l.budget&&new Set(path).size===path.length&&steps.every((n,i)=>
    Number.isInteger(n)&&n>=0&&n<16&&path[i]!==l.end&&Math.abs(n%4-path[i]%4)+Math.abs((n>>2)-(path[i]>>2))===1);
  const pearls=Number(path.includes(l.a))+Number(path.includes(l.b));
  const last=path[path.length-1];
  return {...l,path,valid:valid&&(last!==l.end||pearls===2),won:valid&&last===l.end&&pearls===2,pearls,last,left:l.budget-cost};
}
