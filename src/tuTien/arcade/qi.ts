
import {type Scene,type P,center as o,polar,dist,tau,gold,jade,ink,red,white,clamp,finish} from './stage'
export const flow:Scene=(b,z,u,d)=>{
 b.dot(o,166,ink);b.dot(o,161,gold,1)
 b.dot(o,150,'#29505a',0,0,Math.PI);b.dot([255,180],75,'#29505a');b.dot([105,180],75,ink)
 b.dot([105,180],12,jade);b.dot([255,180],12,ink)
 if(!z.pts.length)for(let i=0;i<(z.order?.length??10);i++){z.pts.push(polar(i*tau/(i<12?12:6)+z.s,i<12?132:66));z.echo.push([Math.sin(i)*14,Math.cos(i)*15])}
 const chain:P[]=[]
 z.pts.forEach((p,i)=>{
 const v=z.echo[i]
 for(const q of z.pts){const l=dist(p,q);if(l&&l<52){v[0]+=(p[0]-q[0])*d*3;v[1]+=(p[1]-q[1])*d*3}}
 const l=dist(p,o)
 for(const j of [0,1]){v[j]=clamp(v[j]+(p[j]-180)*((i<12?128:66)-l)*d*.01,-21,21);p[j]=clamp(p[j]+v[j]*d,21,339)}
 const col=[jade,red,'#ebb067',white,'#76baff'][(z.order?.[i]??i%5)]
 
 b.glow(p,32,col);b.dot(p,19,ink);b.dot(p,19,col,2);b.text(p,['Mộc','Hỏa','Thổ','Kim','Thủy'][(z.order?.[i]??i%5)],col,13)
 if(!z.done&&u.down&&dist(u.p,p)<25&&!z.a.includes(i)){
 if(z.a.length&&(z.order?.[i]??i%5)!==((z.order?.[z.a.at(-1)!]??z.a.at(-1)!)+1)%5){b.fx(p,ink);finish(z,false,'Đứt mạch · sai vòng tương sinh');return}
 z.a.push(i);b.fx(p,col,260*1.12**z.a.length)
 }
 })
 for(const i of z.a)chain.push(z.pts[i])
 if(chain.length){
 b.path(u.down?[...chain,u.p]:chain,gold,2+chain.length*.5)
 for(const i of z.a){b.dot(z.pts[i],19,gold);b.text(z.pts[i],['Mộc','Hỏa','Thổ','Kim','Thủy'][(z.order?.[i]??i%5)],ink,13)}
 }
 if(u.end&&!z.done){if(chain.length>=3+Math.floor(z.level/2)){for(const p of chain)b.fx(p,gold);finish(z,true,'Thu '+chain.length+' khí',chain.length>=6?2:1)}else z.a=[]}
 z.msg=z.done?z.msg:chain.length?'Đã nối '+chain.length+'/'+(3+Math.floor(z.level/2))+' · tiếp theo '+['Mộc','Hỏa','Thổ','Kim','Thủy'][((z.order?.[z.a.at(-1)!]??z.a.at(-1)!)+1)%5]:'Nối ít nhất '+(3+Math.floor(z.level/2))+' viên'
}
export const maze:Scene=(b,z,u)=>{
 const walls=[[8,15,25],[9,13,26],[7,20,28]][z.s]
 const pos=(i:number):P=>[35+i%6*58,35+Math.floor(i/6)*58]
 for(let i=0;i<36;i++){
 const p=pos(i)
 b.c.fillStyle=walls.includes(i)?'#0d1c23':[ '#355753','#385955','#405e56'][i%3];b.c.fillRect(p[0]-28,p[1]-28,56,56)
 b.path([[p[0]-23,p[1]+20],[p[0]-23,p[1]-24],[p[0]+24,p[1]-24]],'#aac29d',1)
 const [x,y]=p
 for(let j=0;j<4;j++){const sx=x-20+(i*7+j*13)%35,sy=y-19+(i*j*5)%31;b.path([[sx,sy],[sx+6,sy-2],[sx+9,sy+1]],'#acc29140',1)}
 if(walls.includes(i)){
 b.path([[x-20,y-10],[x,y-23],[x+20,y-10],[x+20,y+11],[x,y+23],[x-20,y+11]],'#697574',1,true)
 b.path([[x-20,y-10],[x,y+2],[x,y+23],[x-20,y+11]],'#364545',1,true)
 b.path([[x-20,y-10],[x,y-23],[x+20,y-10],[x,y+2],[x-20,y-10]],gold,2)
 }
 if([5,30].includes(i)&&!z.a.includes(i)){b.glow(p,28,gold);b.dot(p,9,gold)}
 }
 b.text(pos(35),z.a.length===2?'Vào':'Cửa',z.a.length===2?gold:white);b.path(z.pts,jade,5)
 const floor=360-Math.max(0,z.t-5)*15
 b.c.fillStyle='#fe4d2980';b.c.fillRect(0,floor,360,360)
 if(u.end&&dist(u.p,u.origin)>14||u.arrow>=0){
 const x=u.p[0]-u.origin[0],y=u.p[1]-u.origin[1]
 const step=u.arrow>=0?[1,6,-1,-6][u.arrow]:Math.abs(x)>Math.abs(y)?Math.sign(x):6*Math.sign(y)
 z.pts=[pos(z.k)]
 while(step){
 const i=z.k+step
 if(i<0||i>35||walls.includes(i)||dist(pos(i),pos(z.k))>60)break
 z.k=i;z.pts.push(pos(i));if([5,30].includes(i)&&!z.a.includes(i))z.a.push(i)
 }
 b.fx(pos(z.k),jade)
 }
 b.glow(pos(z.k),28,jade);b.dot(pos(z.k),12,white)
 z.msg=z.a.length===2?'Đủ châu · về cửa góc phải dưới':'Linh châu '+z.a.length+'/2'
 if(floor<360)for(let i=0;i<20;i++){const x=i*18;b.path([[x,floor+9],[x+10,floor-9-6*Math.sin(z.t*5+i)],[x+18,floor+11]],'#ffa051',1,true)}
 if(pos(z.k)[1]>=floor)finish(z,false,'Địa hỏa đã tràn tới chân')
 else if(z.k===35&&z.a.length===2)finish(z,true,'Phá trận',2)
}
export const spine:Scene=(b,z,u,d)=>{
 b.dot(o,134,'#ffeac14a',1);b.dot(o,125,'#ffeac14a',1)
 b.glow(o,124,jade);b.body()
 for(let i=0;i<18;i++)b.dot([180+Math.sin(i*7+z.t)*101,300-(z.t*29+i*27)%247],1.8,gold)
 const h=180+72*Math.sin(z.t*(1+z.s*.15+(z.seed??0)%97/270))+18*Math.sin(4*z.t)
 z.v=clamp(z.v+(u.down?-430:430)*d,-155,155);z.y=clamp(z.y+z.v*d,44,300)
 const ok=Math.abs(z.y-h)<32
 z.h=clamp(z.h+d*(ok?1:-.2),0,5)
 b.path([[180,60],[180,300]],ok?jade:red,3)
 for(let i=0;i<7;i++)b.dot([180,255-i*24],6,z.h*1.5>i?gold:ink)
 b.glow([180,h],27,white);b.dot([180,h],8,white);b.dot([180,z.y],32,ok?gold:red,4)
 if(!ok)b.path([[180,z.y],[202,z.y-13],[193,z.y-22],[232,z.y-37]],red)
 if(!ok)b.text([257,z.y],z.y>h?'Giữ ↑':'Thả ↓',white,16)
 z.msg='Ổn định '+z.h.toFixed(1)+' / 3 giây'
 if(z.h>=3||z.t>18)finish(z,z.h>=3,z.msg)
}
export const breath:Scene=(b,z,u,d)=>{
 z.v+=d*(z.n%2?-1:1)*(1.55+z.n*.14)
 const dark=z.seed!==undefined&&Boolean(((z.seed%61)+1)&(1<<z.n))
 const target=1+z.n*2.28+z.s+((z.seed??0)%19)*.21,w=.39-z.n*.034
 const angle=z.v+(dark?Math.PI:0)
 b.text([180,77],dark?'Âm · TRÁI':'Dương · PHẢI',white)
 b.dot(o,135,dark?white:ink,23,target-w,target+w)
 b.dot(o,135,gold,1);b.dot(o,135,dark?ink:white,16,target-w,target+w);b.dot(o,135,red,14,target+.65,target+1)
 for(let i=0;i<8;i++)b.path([polar(i*tau/8,152),polar(i*tau/8,165)],gold,6)
 for(let i=0;i<z.n*5;i++){const a=i*tau/5+Math.floor(i/5)*.55;b.path([o,polar(a-.35,46),polar(a,55+i*1.4),polar(a+.35,46)],i>=15?gold:jade,1,true)}
 b.dot(polar(z.v,135),12,white);b.dot(polar(z.v+Math.PI,135),13,white);b.dot(polar(z.v+Math.PI,135),11,ink)
 for(let i=0;i<8;i++)for(let j=0;j<3;j++){
 const a=tau*i/8
 b.dot(o,109+j*5,gold,2,a-.1,a+((i>>j)&1?-.02:.1))
 if((i>>j)&1)b.dot(o,109+j*5,gold,2,a+.02,a+.1)
 }
 b.dot(o,26,ink);b.text(o,z.n>=3?'Thu':Math.cos(angle-target)>Math.cos(w)?'Hít':'Đợi',gold)
 b.dot(o,135,'#ffffff66',5,z.v-(z.n%2?0:.32),z.v+(z.n%2?.32:0))
 if(u.start){
 if(z.n>=3&&dist(u.p,o)<52)return finish(z,true,'Thu sen')
 const tap=u.origin
 const right=dist(tap,polar(angle,135))<39||(tap[0]<180)===dark
 const timed=Math.cos(angle-target)>Math.cos(w+.055)
 z.l=z.t+.45
 if(right&&timed){z.n++;z.k=1;b.fx(o,gold)}
 else {z.k=right?2:3;z.miss+=Math.cos(angle-target-.8)>.98?2:1;b.fx(tap,red)}
 }
 if(z.t<z.l)b.text([180,258],['','Đúng nhịp','Lệch nhịp','Nhầm hạt'][z.k],z.k===1?jade:red)
 z.msg='Sen '+z.n+'/6 · lỗi '+z.miss+'/3'
 if(z.n>=6||z.miss>=3)finish(z,z.n>=6,z.msg,2)
}
