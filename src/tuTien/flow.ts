import type {PlayerRun} from './types';
import {retreat} from './balance';

export function flowStart(r:PlayerRun) {
  return ((r.year*4+r.seasonIdx+r.stage) % 5 + 5) % 5;
}

export function flowResult(r:PlayerRun, picks: number[]) {
  if (picks.length!==5 || new Set(picks).size!==5 ||
      picks.some(i=>!Number.isInteger(i)||i<0||i>4)) return null;
  const start=flowStart(r);
  const hits=picks.filter((n,i)=>n===(start+i)%5).length;
  const calming=picks.every((n,i)=>n===(start+2*i)%5);
  const relief=calming?Math.min(6,Math.max(0,r.gauges?.tam_ma??0)):0;
  const base=retreat(r,1).gain;
  const rate=calming ? 0.9 : hits===5 ? 1.2 : hits>=2 ? 1 : 0.85;
  const cap=Math.max(0,Math.round(r.tuViMax*1.1)-r.tuVi);
  return {hits,calming,relief,gain:Math.min(cap,Math.round(base*rate))};
}
