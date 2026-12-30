import {type P,type State,dist,fresh} from './stage'
import {generate,type Plan} from './procedural'

export type Round=State & {combo?:number;best?:number;second?:boolean;last?:string;cool?:number}
export const labels=['Chém','Chém','Bổ','Hất','Chém','Chém','Chém','Chém','Đâm','Gạt','Nén','Hồi kiếm','Liên trảm']
export const directions=['→','←','↓','↑','↘','↙','↗','↖']
export const lesson=[
 'Vuốt theo mũi tên qua thân gỗ','Vuốt theo mũi tên qua thân gỗ','Bổ dọc từ trên xuống','Hất từ dưới lên',
 'Chém chéo theo mũi tên','Chém chéo theo mũi tên','Chém chéo theo mũi tên','Chém chéo theo mũi tên',
 'Chạm nhanh vào bia đỏ','Gạt tay gỗ theo mũi tên xanh','Giữ bia đến khi vòng đầy rồi nhả','Vuốt theo đường cong từ chấm đến mũi tên','Hai nhát riêng · vuốt đi rồi vuốt ngược lại'
]
export type Cue={kind:number;dir:number;x:number;y:number;duration:number}
export function goal(p:Plan){return 6+p.level*2}
export const begin=(p:Plan):Round=>({...fresh(p.seed%3),combo:0,best:0,second:false,cool:0,last:''})
export function sequence(p:Plan,insight=0){
 const pools=[[0,1,2,3,8,9],[0,1,2,3,4,5,6,7,8,9],[0,1,2,3,4,5,6,7,8,9,10,11],[0,1,2,3,4,5,6,7,8,9,10,11,12]]
 const pool=pools[Math.min(3,p.level)]
 return generate<Cue>(p.seed,goal(p)+2,(rand,i)=>{
  const kind=pool[Math.floor(rand()*pool.length)]
  const dir=kind<8?kind:rand()<.5?0:1
  const y=kind===8||kind===10?172:kind===9?150:143+Math.floor(rand()*55)
  const duration=Math.max(.84,2.45-p.level*.29-i*.046)+rand()*.29+Math.min(.18,insight*.012)+(kind>=10?.48:0)
  return {kind,dir,x:180,y,duration}
 },(a,done)=>{
  if(done.at(-1)?.kind===a.kind)return false
  const recent=done.slice(-3)
  return !recent.some(c=>c.kind===a.kind)&&!(a.kind>=10&&(done.at(-1)?.kind??0)>=10)
 })
}
export function line(c:Cue,second=false):P[]{
 const d=second?1-c.dir:c.dir
 const [dx,dy]=[[1,0],[-1,0],[0,1],[0,-1],[.8,.75],[-.8,.75],[.8,-.75],[-.8,-.75]][d]
 return Array.from({length:25},(_,i)=>{
  const f=i/12-1
  return [c.x+dx*83*f,c.y+dy*78*f+(c.kind===11?67*(f*f-.5):0)] as P
 })
}
export function check(c:Cue,pts:P[],held:number,second=false){
 if(!pts.length)return 'Chưa ra chiêu'
 const start=pts[0],end=pts.at(-1)!,center:P=[c.x,c.y]
 if(c.kind===8||c.kind===10){
  if(pts.some(p=>dist(p,center)>34))return 'Chạm giữa bia'
  return c.kind===8?(held>.4?'Đâm nhanh hơn':''):(held<.48?'Giữ lâu hơn':'')
 }
 const path=line(c,second),a=path[0],b=path[24]
 const dx=end[0]-start[0],dy=end[1]-start[1]
 const len=Math.hypot(dx,dy)
 if(len<78)return 'Vuốt dài hơn'
 if((dx*(b[0]-a[0])+dy*(b[1]-a[1]))<len*dist(a,b)*.86)return 'Sai hướng'
 // Ordered checkpoints prevent a loop or a straight swipe passing a curved cue.
 let index=0
 for(const j of [5,12,19]){
  while(index<pts.length&&dist(pts[index],path[j])>31)index++
  if(index===pts.length)return c.kind===11?'Bám sát nét cong':'Vuốt qua vạch sáng'
 }
 return ''
}
export function judge(z:Round,p:Plan,c:Cue,error:string){
 if(z.done||z.cool)return
 if(!error&&c.kind===12&&!z.second){z.second=true;z.v=0;z.last='Đổi hướng';return}
 z.n++;z.second=false;z.v=0;z.cool=.38
 if(error){z.miss++;z.combo=0;z.last=error}
 else {z.score++;z.combo=(z.combo??0)+1;z.best=Math.max(z.best??0,z.combo);z.last=z.combo>1?'Liên kích ×'+z.combo:'Trúng'}
 if(z.miss>=3||z.score>=goal(p)){
  z.done=z.miss>=3?-1:1+(p.level-p.base>0?(p.level-p.base)*.25:0)
  z.msg='Trúng '+z.score+' · hụt '+z.miss+' · liên kích '+(z.best??0)
 }
}
