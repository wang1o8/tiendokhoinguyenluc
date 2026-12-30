import type {PlayerRun} from './types';
import {enoughTime,occupied} from './world';

export type River={oath?:boolean;voyages:number;saved:number;shards:number;forged:number;gift?:'blade'|'lotus'|'both';best:number;last:string};
export const progress=(r:PlayerRun):River=>r.river??{voyages:0,saved:0,shards:0,forged:0,best:0,last:''};
export const ticket=(r:PlayerRun)=>[r.stage,r.subLayer,progress(r).voyages,progress(r).forged,r.year,r.seasonIdx].join('-');
export function chart(r:PlayerRun,oath=false){
 if(oath)return {people:[5,8,21],relics:[12,13],rocks:[9,16],
   currents:{1:1,2:5,10:1,11:-5,14:-1,15:5,24:-5} as Record<number,number>,
   offset:0,step:2,limit:11,oath:true};
 const p=progress(r);
 let s=(Math.imul(p.voyages+1,2654435761)^Math.imul(r.stage,374761393)^(r.name.charCodeAt(0)||17))>>>0;
 const rand=(n:number)=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return Math.floor(s/4294967296*n)};
 const spots=Array.from({length:25},(_,i)=>i).filter(i=>i!==20&&i!==4);
 const draw=(pool:number[])=>{
  const available=spots.filter(x=>pool.includes(x));
  const i=available[rand(available.length)];spots.splice(spots.indexOf(i),1);return i;
 };
 const people=[draw([10,15,16,21]),draw([2,3,8,9]),draw([0,1,5,19,23,24])];
 const relics=[draw([6,7,11,12]),draw([13,17,18,22])];
 const rocks=[draw([6,8,12,16,18]),draw([1,3,5,9,15,19,21,23])];
 const currents:Record<number,number>={};
 for(let i=0;i<7;i++){
  const n=draw(spots);
  const ds=[1,-1,5,-5].filter(d=>adjacent(n,n+d)&&!rocks.includes(n+d));
  if(ds.length)currents[n]=ds[rand(ds.length)];
 }
 return {people,relics,rocks,currents,oath:false,offset:rand(5),step:rand(2)?2:3,limit:14-Math.min(2,Math.floor(p.voyages/3))};
}
const adjacent=(a:number,b:number)=>b>=0&&b<25&&Math.abs(a%5-b%5)+Math.abs(Math.floor(a/5)-Math.floor(b/5))===1;
export type Chart=ReturnType<typeof chart>;
export type Stroke={to:number;anchor:boolean};
export type Boat={at:number;turn:number;hull:number;anchors:number;rescued:number[];cargo:number[];trail:number[]};
export const launch=():Boat=>({at:20,turn:0,hull:3,anchors:2,rescued:[],cargo:[],trail:[20]});
export function storm(m:Chart,t:number,n:number){
 return (t%2===0?n%5:Math.floor(n/5))===(m.offset+m.step*t)%5;
}
export const docked=(b:Boat)=>b.at===4&&b.rescued.length+b.cargo.length>0&&b.hull>0;
export function row(m:Chart,b:Boat,a:Stroke):Boat|null{
 if(!a||typeof a.anchor!=='boolean'||!Number.isInteger(a.to)||(!adjacent(b.at,a.to)&&a.to!==b.at)||m.rocks.includes(a.to)||b.turn>=m.limit||!b.hull||(a.anchor&&!b.anchors))return null;
 const at=a.to+(a.anchor?0:m.currents[a.to]??0);
 const hull=b.hull-Number(!a.anchor&&storm(m,b.turn,at));
 return {at,hull,turn:b.turn+1,anchors:b.anchors-Number(a.anchor),
  rescued:m.people.includes(at)&&!b.rescued.includes(at)?[...b.rescued,at]:b.rescued,
  cargo:m.relics.includes(at)&&!b.cargo.includes(at)?[...b.cargo,at]:b.cargo,
  trail:[...b.trail,at]};
}
export function replay(m:Chart,steps:Stroke[]){
 let b=m.oath?{...launch(),anchors:1,hull:1}:launch();
 for(const a of steps){const next=row(m,b,a);if(!next)return null;b=next}
 return b;
}
export function loot(b:Boat){
 const rescued=b.rescued.length,shards=b.cargo.length;
 return {rescued,shards,rep:rescued*2,relief:rescued*3,score:rescued+shards?rescued*100+shards*70+b.hull*10+Math.max(0,14-b.turn):0};
}
export function sail(r:PlayerRun,id:string,steps:Stroke[],oath=false){
 if(occupied(r)||!enoughTime(r,1)||id!==ticket(r)||steps.length>14)return;
 if(oath&&progress(r).oath)return;
 const b=replay(chart(r,oath),steps);
 if(oath&&b?.rescued.length!==3)return;
 if(!b||!docked(b))return;
 const a=loot(b),p=progress(r);
 r.rep.giang_ho=Math.min(100,r.rep.giang_ho+a.rep);
 r.gauges={...r.gauges,tam_ma:Math.max(0,(r.gauges?.tam_ma??0)-a.relief)};
 if(oath)r.rerollTokens++;
 r.river={...p,oath:oath||p.oath,voyages:p.voyages+1,shards:p.shards+a.shards,saved:p.saved+a.rescued,best:Math.max(p.best,a.score)};
 if(a.rescued>=2&&!r.flags.includes('ferry_'+r.stage))r.flags.push('ferry_'+r.stage);
 return a;
}

// Six symbols on three concentric rings. Each gear drives its neighbour.
const mod=(x:number)=>(x%6+6)%6;
export function rotate(v:number[],a:number){
 const i=Math.abs(a)-1,d=Math.sign(a);
 return v.map((x,j)=>mod(x+d*(j===i?1:j===(i+1)%3?(i===2?2:-1):0)));
}
export function gears(r:PlayerRun){
 const p=progress(r),seed=p.forged*11+r.stage*7+r.name.length;
 const target=[seed%6,(seed*3+1)%6,(seed*5+3)%6];
 const start=[1,2,3].reduce((v,n)=>rotate(v,(seed&(1<<n))?n:-n),target);
 const axis=1+(seed%3);
 const sign=(seed&(1<<axis))?1:-1;
 // Extend the three-turn lotus solution by one step rather than
 // allowing two different move sequences to produce an identical key.
 return {start,lotus:target,blade:rotate(target,axis*sign)};
}
export function tune(r:PlayerRun,moves:number[]){
 const g=gears(r),v=moves.reduce(rotate,g.start);
 const distance=(t:number[])=>t.filter((n,i)=>n===v[i]).length;
 const gift=distance(g.blade)===3?'blade':distance(g.lotus)===3?'lotus':undefined;
 return {...g,v,gift} as const;
}
export function forgeSeal(r:PlayerRun,id:string,moves:number[]){
 const p=progress(r);
 if(ticket(r)!==id||occupied(r)||p.gift||p.shards<2||!moves.length||moves.length>4||moves.some(n=>![1,-1,2,-2,3,-3].includes(n)))return;
 const gift=tune(r,moves).gift;
 if(!gift)return;
 r.river={...p,shards:p.shards-2,forged:p.forged+1,gift};
 return gift;
}
