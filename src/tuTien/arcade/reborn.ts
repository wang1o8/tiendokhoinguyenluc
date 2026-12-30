import {randomStream,type Plan} from './procedural'
import {type Scene,type P,dist,finish,clamp,white,ink,gold,red,jade,polar,tau,center as o} from './stage'
import {waterLight} from './paint'

export function board(p:Plan){
 const rnd=randomStream(p.seed),n=6+p.level,end=n*n-1
 let best:number[]=[],length=0
 for(let tries=0;tries<120;tries++){
 const walls=Array.from({length:end-1},(_,i)=>i+1).filter(i=>i!==n-1&&i!==end-n+1&&rnd()<.21)
 function slide(k:number,d:number,mask:number){
 while(true){
 const i=k+d
 if(i<0||i>end||walls.includes(i)||Math.abs(i%n-k%n)>1)break
 k=i;if(i===n-1)mask|=1;if(i===end-n+1)mask|=2
 }
 return [k,mask]
 }
 const queue=[[0,0,0]],seen=new Set<number>([0])
 for(const [k,m,l] of queue){
 if(k===end&&m===3){if(l>length){length=l;best=walls}break}
 for(const d of [1,-1,n,-n]){
 const [i,a]=slide(k,d,m),key=i*4+a
 if(!seen.has(key)){seen.add(key);queue.push([i,a,l+1])}
 }
 }
 if(length>=7+p.level*4)break
 }
 if(!length)return board({...p,seed:(p.seed+1)>>>0})
 return {n,walls:best,length}
}
export function puzzle(p:Plan):Scene{
 const {n,walls,length}=board(p),size=348/n,end=n*n-1,pearls=[n-1,end-n+1]
 const pos=(i:number):P=>[6+(i%n+.5)*size,6+(Math.floor(i/n)+.5)*size]
 return (b,z,u)=>{
 for(let i=0;i<=end;i++){
 const [x,y]=pos(i),wall=walls.includes(i)
 b.c.fillStyle=wall?'#081a27':'#33565d'
 b.c.fillRect(x-size/2+1,y-size/2+1,size-2,size-2)
 if(wall)b.path([[x-13,y],[x,y-13],[x+13,y],[x,y+13],[x-13,y]],gold,2)
 if(pearls.includes(i)&&!z.a.includes(i)){b.glow([x,y],21,gold);b.dot([x,y],7,gold);b.sprite(7,[x,y],size*.82)}
 }
 if(u.arrow>=0||u.end&&dist(u.origin,u.p)>14){
 const dx=u.p[0]-u.origin[0],dy=u.p[1]-u.origin[1]
 const d=u.arrow>=0?[1,n,-1,-n][u.arrow]:Math.abs(dx)>Math.abs(dy)?Math.sign(dx):n*Math.sign(dy)
 z.pts=[pos(z.k)]
 while(d){
 const i=z.k+d
 if(i<0||i>end||walls.includes(i)||Math.abs(i%n-z.k%n)>1)break
 z.k=i;z.pts.push(pos(i));if(pearls.includes(i)&&!z.a.includes(i))z.a.push(i)
 }
 if(z.pts.length>1)z.n++
 b.fx(pos(z.k),jade)
 }
 b.text(pos(end),'Cửa',gold,12);b.path(z.pts,jade,4);b.dot(pos(z.k),11,white)
 const limit=length*3+9
 b.c.fillStyle='#fa593c60';b.c.fillRect(0,360-360*z.t/limit,360,360*z.t/limit)
 z.msg='Châu '+z.a.length+'/2 · '+z.n+' lượt · '+Math.ceil(limit-z.t)+' s'
 if(z.k===end&&z.a.length===2)finish(z,true,'Phá trận · tối ưu '+length+' lượt',z.n<=length+2?2:1)
 else if(z.t>=limit)finish(z,false,'Trận đã ngập lửa')
 }
}
export function waves(p:Plan):Scene{
 const rnd=randomStream(p.seed),eddy:P=[140+rnd()*80,148]
 return (b,z,u,d)=>{
 if(!z.echo.length&&!z.a.length)for(let i=0;i<9;i++)z.echo.push([53+i%3*118+rnd()*27,53+Math.floor(i/3)*74+rnd()*25,0,0,i])
 if(u.start)z.h=z.t
 if(u.down)b.dot(u.origin,12+Math.min(1,z.t-z.h)*35,gold,2)
 if(u.end){z.pts=[u.origin];z.v=0;z.l=120+Math.min(1,z.t-z.h)*360;b.fx(u.origin,jade)}
 const old=z.v;z.v+=d*245
 if(z.pts.length)for(let i=0;i<3;i++)b.dot(z.pts[0],Math.max(0,z.v-i*8),'#a9ffff96',1.7)
 b.path([[62,307],[298,307]],gold,5);b.text([180,333],'BẾN HOA ĐĂNG')
 b.sprite(4,eddy,86,86,z.t)
 for(let i=0;i<5;i++)b.dot(eddy,6+i*6,'#6197ac',3,z.t+i,z.t+i+4)
 for(const a of z.echo){
 const q:P=[a[0],a[1]],r=dist(q,eddy)
 if(z.pts.length){
 const s=z.pts[0],l=dist(q,s)
 if(l>=old&&l<z.v){a[2]+=(q[0]-s[0])*z.l/(l+1);a[3]+=(q[1]-s[1])*z.l/(l+1)}
 }
 for(const other of z.echo)if(other!==a){
 const x=a[0]-other[0],y=a[1]-other[1],l=Math.hypot(x,y)
 if(l<27&&l){const v=((a[2]-other[2])*x+(a[3]-other[3])*y)/(l*l)
 if(v<0){a[2]-=v*x;a[3]-=v*y;other[2]+=v*x;other[3]+=v*y}}
 }
 for(const j of [0,1]){
 a[j+2]=(a[j+2]+(eddy[j]-q[j])*d*1500/(r*r+90))*Math.exp(-1.65*d)
 a[j]+=a[j+2]*d
 if(a[j]<15||a[j]>345){a[j]=clamp(a[j],15,345);a[j+2]*=-.75}
 }
 waterLight(b,q,z.t);b.sprite(0,q,33,38,Math.sin(z.t+a[4])*.12)
 if(r<14||a[1]>306&&a[0]>60&&a[0]<300){z.a.push(a[4]);if(r>=14)z.score++;b.fx(q,r<14?red:gold)}
 }
 z.echo=z.echo.filter(a=>!z.a.includes(a[4]))
 z.msg='Về bến '+z.score+'/3 · '+Math.ceil(32-z.t)+' s'
 if(z.t>=32||!z.echo.length)finish(z,z.score>=3,z.msg,Math.max(1,Math.floor(z.score/3)))
 }
}
export function furnace(p:Plan):Scene{
 const rnd=randomStream(p.seed),phase=rnd()*tau
 return (b,z,u,d)=>{
 if(!z.echo.length){z.h=35;z.echo=Array.from({length:8},(_,i)=>[10+rnd()*25,i])}
 b.sprite(6,o,345);b.dot(o,144,'#41252b');b.dot(o,141,gold,3)
 const hot=Math.floor(z.t*1.5+phase)%8
 for(const a of z.echo){
 const i=a[1],angle=i*tau/8,q=polar(angle,100)
 a[0]+=d*(i===hot?44:3+p.level*.45)
 b.path([polar(angle-.33,55),polar(angle,130),polar(angle+.33,55),o],a[0]>82?red:'#78a0ac',1,true)
 if(a[0]>100&&!z.a.includes(i)){z.a.push(i);b.fx(q,red)}
 if(z.a.includes(i)){b.dot(q,22,ink);continue}
 b.glow(q,14+a[0]*.33,'#fe5619');b.dot(q,a[0]/6,gold)
 if(u.down&&dist(u.p,q)<35&&dist(u.origin,o)>146){a[0]=Math.max(0,a[0]-d*210);z.h-=d*16;b.glow(u.p,31,jade)}
 if(u.end&&dist(u.origin,q)<38&&dist(u.p,o)<58&&a[0]>15){z.h+=12;z.n++;a[0]-=15;b.fx(o,gold)}
 }
 z.h=clamp(z.h-d*2,0,130)
 b.dot(o,47,ink);b.sprite(5,[178,177],112,156);b.path([[151,180],[209,180]],ink,27);b.text(o,Math.round(z.h)+'°',gold,21)
 b.text([180,15],'NƯỚC · KÉO TỪ RÌA',jade,13)
 z.msg='Cánh '+(8-z.a.length)+'/8 · '+Math.ceil(18-z.t)+' s'
 if(z.h>114||z.a.length>=5)finish(z,false,'Vỡ phôi')
 else if(z.h>=90||z.t>=18){
 const blade=z.h>=90,lotus=z.a.length===0&&z.h>=40
 finish(z,blade||lotus,blade&&lotus?'Kiếm Sen':blade?'Kiếm':lotus?'Sen':'Phôi nguội',blade&&lotus?2:1)
 }
 }
}
export function course(p:Plan){
 const rnd=randomStream(p.seed),gap=1.85-p.level*.15
 return Array.from({length:Math.floor(32/gap)},(_,i)=>[3+i*gap,Math.floor(rnd()*3),Math.floor(rnd()*3),rnd()<.5?1:2])
}
export function rapids(p:Plan):Scene{
 const rows=course(p)
 return (b,z,u,d)=>{
 if(!z.l){z.k=1;z.l=1}
 const dx=u.p[0]-u.origin[0],dy=u.p[1]-u.origin[1]
 const key=u.arrow>=0?u.arrow:u.end&&dist(u.p,u.origin)>14?Math.abs(dx)>Math.abs(dy)?dx>0?0:2:dy>0?1:3:-1
 if(key===0||key===2)z.k=clamp(z.k+(key===0?1:-1),0,2)
 if(key===3&&z.v<=0)z.v=.75
 if(key===1)z.v=-.63
 z.v-=Math.sign(z.v)*Math.min(d,Math.abs(z.v))
 for(const x of [120,240])b.path([[x,0],[x,360]],'#a6fbff66',2)
 for(let i=0;i<46;i++){const x=i*73%360,y=(z.t*145+i*53)%360;b.path([[x,y],[x+3,y+20]],'#afebff45',2)}
 rows.forEach(([t,lane,kind,offset],i)=>{
 const y=282+(z.t-t)*152,x=60+lane*120,f=60+(lane+offset)%3*120
 if(y< -40||y>380)return
 b.sprite([2,3,4][kind],[x,y],105,kind===2?83:62)
 b.path([[x-33,y],[x+33,y]],'#0d1e2ccc',20)
 b.text([x,y],['↑ Nhảy','↓ Cúi','Lách'][kind])
 b.dot([f,y],15,gold);b.text([f,y],'+',ink,23)
 if(z.t>=t&&!z.a.includes(i)){
 z.a.push(i)
 if(z.k===lane&&!(kind===0&&z.v>0||kind===1&&z.v<0)){z.miss++;b.fx([x,y],red)}
 if(z.k===(lane+offset)%3){z.score++;b.fx([f,y],gold)}
 }
 })
 const x=60+120*z.k,y=280-Math.max(0,z.v)*80
 b.sprite(1,[x,298],85,80,-.38)
 b.sprite(11,[x,y-6],51,z.v<0?26:62)
 b.dot([x,y-10],z.v<0?13:23,jade,2)
 if(z.t>33)b.path([[0,(z.t-33)*135],[360,(z.t-33)*135]],gold,14)
 b.path([[0,351],[360*z.t/35,351]],gold,5)
 z.msg='Cứu '+z.score+'/3 · va '+z.miss+'/3 · '+Math.ceil(35-z.t)+' s'
 if(z.miss>=3||z.t>=35)finish(z,z.miss<3&&z.score>=3,z.miss>=3?'Bè vỡ':z.msg,Math.min(3,z.score))
 }
}
