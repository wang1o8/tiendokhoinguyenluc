import type {PlayerRun} from '../types'
export const tiers=['Nhập môn','Thuần thục','Tinh thông','Đại thành','Hóa cảnh']
export type Plan={seed:number,level:number,base:number}
export function recommended(r:PlayerRun,id:number){
 return Math.min(4,Math.floor(Math.max(0,r.stage-1)/2)+Math.floor((r.arts?.rank[id]??0)/4))
}
export function plan(r:PlayerRun,id:number,seq:number,level?:number,seed?:number,lab=false):Plan{
 const base=recommended(r,id)
 const selected=typeof level==='number'&&Number.isInteger(level)&&level>=0&&level<5?level:base
 return {base,level:lab?selected:Math.max(base,selected),
 seed:lab&&Number.isInteger(seed)?seed!>>>0:(r.rngState^Math.imul(seq,0x9e3779b1)^Math.imul(id,0x85ebca6b))>>>0}
}
export function randomStream(seed:number){
 let state=seed|0
 return ()=>{
  state=(state+0x6d2b79f5)|0
  let x=state
  x=Math.imul(x^(x>>>15),x|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
 }
}
// Build one deterministic deck at a time. Invalid candidates never reach the player.
export function generate<T>(seed:number,count:number,propose:(rand:()=>number,index:number)=>T,accept:(next:T,done:T[])=>boolean){
 const rand=randomStream(seed),items:T[]=[]
 for(let i=0;i<count;i++){
  for(let tries=0;;tries++){
   if(tries>=128)throw new Error('Không tìm được chuỗi hợp lệ')
   const item=propose(rand,i)
   if(accept(item,items)){items.push(item);break}
  }
 }
 return items
}
