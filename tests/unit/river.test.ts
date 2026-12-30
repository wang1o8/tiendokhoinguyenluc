import {it,expect} from 'vitest';
import {chart,row,launch,docked,tune,progress,forgeSeal,sail,ticket,type Stroke} from '../../src/tuTien/river';
import {createNewRun,rollInitialStats} from '../../src/tuTien/engine';
import type {PlayerRun} from '../../src/tuTien/types';
const born=()=>createNewRun({name:'Vân Du',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])});
function solve(r:PlayerRun,goal:number){
 const m=chart(r),seen=new Set<string>();
 function walk(b:ReturnType<typeof launch>,path:Stroke[]):Stroke[]|null{
   if(docked(b)&&b.rescued.length+b.cargo.length>=goal)return path;
   const key=[b.turn,b.at,b.hull,b.anchors,...b.rescued,...b.cargo].join(',');
   if(seen.has(key))return null;
   seen.add(key);
   for(const delta of [-5,1,-1,5,0])for(const anchor of [false,true]){
     const a={to:b.at+delta,anchor};
     const next=row(m,b,a);
     if(!next)continue;
     const answer=walk(next,[...path,a]);
     if(answer)return answer;
   }
   return null;
 }
 return walk(launch(),[]);
}
it('ensures a path with loot and rejects replays and teleportation',()=>{
 const r=born();
 for(let i=0;i<80;i++){
   const id=ticket(r),path=solve(r,1);
   expect(path,'voyage '+i).toBeTruthy();
   expect(sail(r,id,[{to:4,anchor:false}])).toBeUndefined();
   expect(sail(r,id,path!)).toBeTruthy();
   expect(sail(r,id,path!)).toBeUndefined();
 }
},20000);
it('both seals are distinct, require planning and cannot be farmed',()=>{
 const r=born();
 for(let n=0;n<24;n++){
   r.river={...progress(r),shards:2,forged:n,gift:undefined};
   const gifts=new Set<string>();let solution:number[]=[];
   for(const i of [-1,1,-2,2,-3,3]){
     expect(tune(r,[i]).gift,'pattern '+n).toBeUndefined();
     for(const j of [-1,1,-2,2,-3,3])for(const k of [-1,1,-2,2,-3,3]){
       for(const x of [0,1,-1,2,-2,3,-3]){
         const path=x?[i,j,k,x]:[i,j,k];
         const g=tune(r,path).gift;if(g){gifts.add(g);solution=path}
       }
     }
   }
   expect(gifts.size,'pattern '+n).toBe(2);
   expect(forgeSeal(r,ticket(r),solution)).toBeTruthy();
   expect(r.river.shards).toBe(0);
 }
});

it('saves all three castaways on one plank and grants the oath only once',()=>{
 const r=born(),tokens=r.rerollTokens;
 const path=[21,22,17,12,11,5,6,7,8,3,4].map(to=>({to,anchor:false}));
 expect(sail(r,ticket(r),path,true)?.rescued).toBe(3);
 expect(sail(r,ticket(r),path,true)).toBeUndefined();
 expect(r.rerollTokens).toBe(tokens+1);
});
