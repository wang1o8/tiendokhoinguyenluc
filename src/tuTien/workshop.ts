import w from '../../public/story/text/Workshop.json';
import {ARTIFACTS,PETS,REALM_NAMES} from './data';
import type {PlayerRun,EnemyDef} from './types';
import {enoughTime,occupied,prosperity} from './world';

export type Trade=0|1|2;
export type Workshop={xp:[number,number,number];levels:Record<string,number>};
export const level=(r:PlayerRun,key:string)=>r.workshop?.levels[key]??0;
export const rank=(r:PlayerRun,i:Trade)=>Math.floor((r.workshop?.xp[i]??0)/2);
export function order(r:PlayerRun,i:Trade){
  const target=i===0?ARTIFACTS.find(a=>a.id===r.equipped.artifact):i===1?PETS.find(p=>p.id===r.activePetId):undefined;
  const key=i+'_'+target?.id;
  const tier=level(r,key),cost=35*(tier+1),grade=rank(r,i);
  const pay=7+r.stage*2+grade*3+prosperity(r,r.locationId)*2;
  const reason=!target?w.need[i]:tier===3?w.limit:tier>=grade?w.locked:'';
  const available=!occupied(r)&&enoughTime(r,1);
  return {target,key,tier,cost,pay,grade,reason,available,canImprove:!!target&&available&&!reason&&r.linhThach>=cost};
}
export function performJob(r:PlayerRun,i:Trade,upgrade:boolean){
  const a=order(r,i);
  if((!upgrade&&a.grade>=3)||!a.available||(upgrade&&!a.canImprove))return;
  const book:Workshop=r.workshop??={xp:[0,0,0],levels:{}};
  if(upgrade){
    book.levels[a.key]=a.tier+1;
    r.linhThach-=a.cost;
    return w.upgrade[i]+' · '+a.target?.name+' · '+w.tier+' '+(a.tier+1);
  }
  book.xp[i]=Math.min(6,book.xp[i]+1);
  r.linhThach+=a.pay;
  return w.done+' · '+w.jobs[i]+' +'+a.pay+' '+w.pay;
}
export const seal=(r:PlayerRun)=>'spar_'+r.stage;
export function sparring(r:PlayerRun,atk:number,def:number):EnemyDef{
  const rewarded=r.flags.includes(seal(r));
  return {id:seal(r),name:w.dummy,realmLabel:REALM_NAMES[r.stage],avatar:'/assets/moc-nhan.svg',
    hp:Math.max(70,atk*5),atk:Math.ceil(def*.45+r.hpMax*.16),def:Math.round(atk*.35),dodgePct:0,
    rewardLinhThach:rewarded?0:r.stage*15,rewardTuVi:0,onWinFlags:[seal(r)]};
}
export function technique(r:PlayerRun){
  const p=r.pathId,c=r.activeCombat;
  if(!p)return;
  const hp=p==='ma_tu'?Math.ceil(r.hpMax*.15):0;
  const spirit=p==='phap_tu'?12:p==='dan_phu_tu'?8:0;
  const reason=c?.techUsed?w.spent:r.hp<=hp?w.blood:r.spirit<spirit?w.mana:p==='ngu_thu_tu'&&!r.activePetId?w.pet:'';
  const power={phap_tu:2,the_tu:1+2*(1-r.hp/r.hpMax),kiem_tu:c&&c.enemyHp*2<=c.enemyMaxHp?3:1.2,
    ma_tu:3,co_tu:1,quy_tu:1.4,dan_phu_tu:1,ngu_thu_tu:1.6+.4*level(r,'1_'+r.activePetId)}[p];
  return {name:w.arts[p][0],desc:w.arts[p][1],power,hp,spirit,reason};
}
export function invoke(r:PlayerRun){
  const c=r.activeCombat,a=technique(r);
  if(!c||c.finished||!a||a.reason)return;
  c.techUsed=true;
  r.hp-=a.hp;
  r.spirit-=a.spirit;
  if(r.pathId==='ma_tu')r.gauges={...r.gauges,tam_ma:Math.min(100,(r.gauges?.tam_ma??0)+5)};
  if(r.pathId==='co_tu')c.venom=3;
  if(r.pathId==='the_tu'||r.pathId==='dan_phu_tu')c.ward=r.pathId==='the_tu'?1:2;
  return a;
}
export function poison(r:PlayerRun){
  const c=r.activeCombat;
  if(!c?.venom||c.finished)return 0;
  c.venom--;
  return Math.ceil(c.enemyMaxHp*.07);
}
