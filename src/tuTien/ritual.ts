import words from '../../public/story/text/ritual.json';
import type {PlayerRun} from './types';
import {seals} from './lineage';

export type Ritual={rhythm?:number;ward:boolean; flow:number; marks:number[]; face:boolean; shields:number[]};
export function ordeal(r:PlayerRun){
  const tiles=seals[r.stage];
  const seed=r.rngState>>>0;
  const count=Math.min(6,2+Math.ceil(r.stage/2));
  const order=Array.from({length:count},(_,i)=>(seed%tiles.length+i+(i>=3?(seed>>>i)%3:0))%tiles.length);
  const pressure=4+seed%8;
  const waves=[1+seed%3,1+(seed>>>6)%3,1+(seed>>>10)%3];
  const debt=r.flags.includes('no_cu')||r.rep.ma>r.rep.chinh;
  const fear=r.gauges?.tam_ma??0;
  const memory=r.flags.includes('no_cu')?words.t001:
    r.flags.includes('giu_loi')?words.t002:
    debt?words.t003:words.t004;
  const price=10*r.stage;
  const budget=6+Number(r.flags.includes('dao_guard'))+Number(r.flags.includes('art_ngu_thu_tu'));
  return {tiles,order,pressure,waves,memory,price,fear,debt,budget};
}
export function judge(r:PlayerRun,a:Ritual){
  const t=ordeal(r);
  if(!Number.isInteger(a.flow)||a.flow<0||a.flow>t.pressure+2||a.marks.some(x=>!Number.isInteger(x)||x<0||x>=t.tiles.length)||a.marks.length!==t.order.length || a.shields.length!==3 || !a.shields.every(n=>Number.isInteger(n)&&n>=0&&n<=3)
    || a.shields.reduce((x,y)=>x+y,0)>t.budget || (a.ward&&r.linhThach<t.price) || (a.face&&r.spirit<10))return null;
  const hits=a.marks.filter((x,i)=>x===t.order[i]).length;
  const corrected=Math.min(t.order.length,hits+Number(r.flags.includes('dao_share')));
  const shield=a.shields.filter((n,i)=>n>=t.waves[i]).length;
  if(a.rhythm!==undefined&&(!Number.isInteger(a.rhythm)||a.rhythm<0||a.rhythm>3||a.flow!==t.pressure))return null;
  const flow=a.rhythm===undefined?Math.max(-2,2-Math.abs(t.pressure-a.flow)):[-1,0,2,3][a.rhythm];
  const heart=a.face?1:t.debt?-3:-1;
  const score=flow+heart+(a.ward?2:0)+Math.round(6*corrected/t.order.length)-4+2*shield-4-Math.floor(t.fear/25);
  return {score,hits,corrected,shield,cost:a.ward?t.price:0};
}
