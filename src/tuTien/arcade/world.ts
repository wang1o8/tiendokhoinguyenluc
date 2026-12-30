import {balance,waterLight,target} from './paint'
import {type Scene,type P,center as o,polar,dist,tau,gold,jade,ink,red,white,clamp,finish} from './stage'
function river(rescue:boolean):Scene{return (b,z,u,d)=>{
 if(rescue&&z.k&&u.start){
 z.h+=(u.p[0]<180?-1:1)*z.k;z.k=0;z.score++;z.l=z.t;b.fx([z.x,z.y],gold)
 }
 const whirl:P=[160+z.s*25,160]
 for(let i=0;i<40;i++){
 const x=(i*79+z.t*25)%410-30
 b.path([[x,i*9],[x+24,i*9+Math.sin(i)*3]],'#457178',1)
 }
 for(let i=1;i<6;i++)b.dot(whirl,10*i,'#598b98',2,z.t+i,z.t+i+4)
 const dx=z.x-whirl[0],dy=z.y-whirl[1],pull=70/(22+Math.hypot(dx,dy))
 z.x=clamp(z.x+(z.k?0:d)*((u.p[0]-z.x)*2-dy*pull),20,340)
 z.y=clamp(z.y+(z.k?0:d)*((u.p[1]-z.y)*2+dx*pull),20,340)
 const ship:P=[z.x,z.y]
 const rocks:P[]=[[97,130],[251,249],[200,94]]
 for(const [x,y] of rocks){
 b.dot([x,y],20,'#b5f7ff66',1,0,3)
 b.path([[x-17,y+8],[x-10,y-11],[x+4,y-16],[x+16,y+7],[x+6,y+13]],'#0a1922',1,true)
 b.path([[x-17,y+8],[x-10,y-11],[x+4,y-16],[x-4,y-4]],'#759395',1,true)
 }
 for(let i=0;i<9;i++){
 const p=polar(i*tau/9+z.s,128)
 if(z.a.includes(i))continue
 if(rescue){
 b.path([[p[0]-19,p[1]+12],[p[0],p[1]-3],[p[0]+19,p[1]+12]],'#c3744e',7)
 b.dot([p[0],p[1]-6],6,white);b.dot([p[0],p[1]-21],11,ink);b.text([p[0],p[1]-21],String(1+i%3),gold)
 b.path([[p[0]-14,p[1]+13],[p[0]+14,p[1]+13]],'#5b3725',7)
 b.path([[p[0]-17,p[1]+18],[p[0]-17,p[1]+18-z.t]],jade,3)
 }else{waterLight(b,p,z.t+i)}
 if(dist(p,ship)<28&&(!rescue||!z.k&&(!z.score||z.t-z.l>.55))){
 z.a.push(i);z.l=z.t;b.fx(p,gold)
 if(rescue){z.k=i%3+1}
 else z.pts.push([...ship])
 }
 }
 let lead=ship
 for(const p of z.pts){
 const l=dist(lead,p)
 if(l>23){p[0]+=(lead[0]-p[0])*(1-23/l);p[1]+=(lead[1]-p[1])*(1-23/l)}
 b.path([lead,p],gold,1);b.glow(p,17,gold);b.dot(p,6,gold);lead=p
 }
 if(z.t>z.v&&rocks.some(q=>[ship,...z.pts].some(p=>dist(q,p)<19))){z.pts.pop();z.miss++;z.v=z.t+1;b.fx(ship,red)}
 const tilt=z.h+1.4*Math.sin(z.t*2)
 b.c.save();b.c.translate(...ship);b.c.rotate(tilt*.13);b.path([[-29,-9],[29,-9],[16,9],[-18,9]],'#cb8550',1,true);b.path([[-21,-5],[21,-5]],gold,3)
 b.path([[-15,-13],[0,-26],[15,-13]],'#edd3a0',4)
 b.path([[0,-21],[0,-6]],'#754420',6)
 b.path([[-17,-17],[19,16]],'#ddbd87',3);b.c.restore()
 if(rescue){
 balance(b,tilt)
 if(z.k){
 for(const sign of [-1,1]){
 const x=180+sign*87
 b.path([[x-74,314],[x+74,314]],ink,40)
 b.text([x,314],(sign<0?'← Trái':'Phải →')+'  '+(z.h+sign*z.k),Math.abs(z.h+sign*z.k)>3?red:jade)
 }
 }
 }
 const count=rescue?z.score:z.pts.length
 z.msg=z.k?'Khách nặng '+z.k+' · chạm trái hoặc phải':rescue?'Đã cứu '+count+'/3 · lệch '+z.h:'Đèn '+count+'/3 · va '+z.miss+'/4'
 if(z.t>=20&&count<3)z.msg=rescue?'Chưa cứu đủ 3 người':'Chưa giữ đủ 3 đèn'
 if(Math.abs(tilt)>5||z.miss>=4)finish(z,false,z.miss>=4?'Va đá 4 lần':'Đò lật vì lệch tải')
 else if(z.t>=20||count>=7)finish(z,count>=3,z.msg,rescue?count:count>=5?2:1)
}}
export const lamps=river(false),flood=river(true)
export const forge:Scene=(b,z,u,d)=>{
 const side=u.p[0]<180?-1:1
 z.v+=((u.down?side:0)-z.v)*d*5
 z.h=clamp(z.h+d*(u.down?24+z.s:-14),0,110)
 z.x=clamp(z.x+z.v*d*90+(180-z.x)*d,80,280)
 b.glow([180,220],160,'#cd491a')
 b.dot(o,112,'#64381e');b.dot(o,107,'#da9553',6);b.dot(o,91,ink)
 for(let j=0;j<24;j++)b.path([polar(j*tau/24,95),polar(j*tau/24,103)],gold,2)
 b.dot(o,125,'#392826',9,Math.PI,tau)
 b.dot(o,125,jade,8,Math.PI*1.45,Math.PI*1.75)
 b.dot(o,125,red,8,Math.PI*1.75,tau)
 b.dot(polar(Math.PI*(1+z.h/100),125),7,white)
 b.text([180,24],Math.round(z.h)+'°',z.h>91?red:white,18)
 b.text([65,321],'Sen · 45–78°','#91dfff')
 b.text([288,321],'Kiếm · 75–100°','#ffab86')
 for(const i of [-1,1]){
 const x=180+i*145,y=u.down&&side===i?clamp(u.p[1],80,280):180
 b.path([[x,80],[x,280]],'#bc824c',14)
 b.path([[x-20,y],[x+20,y]],gold,13)
 const col=i===1?red:'#55ceff'
 b.glow([180+i*65,212],65+z.v*i*32,col)
 for(let j=0;j<7;j++){
 const X=180+i*(64-j*7),Y=220+Math.sin(j+z.t*6)*7
 b.path([[X+8,Y],[X,Y-18-18*i*z.v+Math.sin(z.t*12+j)*9],[X-9,Y],[X,Y+11]],col,1,true)
 }
 }
 b.path([[z.x,99],[z.x-9,214],[z.x,245],[z.x+9,214]],white,1,true)
 const blade=z.x>218&&z.h>=75,lotus=Math.abs(z.x-180)<21&&z.h>=45&&z.h<78
 z.k=blade?z.k+d:0;z.l=lotus?z.l+d:0
 if(lotus)for(let i=-2;i<=2;i++)b.path([[180,205],[162+i*16,184],[180+i*28,145+Math.abs(i)*16],[198+i*16,184]],jade,2)
 z.msg=z.h>94?'Quá nóng · thả tay!':blade?'Kiếm · giữ 0,7 giây':lotus?'Sen · giữ cân bằng 1,1 giây':z.h<45?'Giữ một bên để nhóm lửa':z.x<159?'Ép bên phải để cân phôi':'Thả nhẹ để hạ nhiệt'
 if(z.h>100){b.fx(o,red);finish(z,false,'Nứt lò')}
 else if(z.k>.7||z.l>1.1)finish(z,true,z.k?'Kiếm':'Sen')
}
export const mirror:Scene=(b,z,u)=>{
 for(let i=0;i<8;i++)b.path([polar(i*tau/8,143),polar(i*tau/8,163)],gold,4)
 b.dot(o,138,white,1)
 const p=polar(z.n*2+z.s+Math.sin((z.seed??0)+z.n*13),108)
 b.sprite(11,p,90);target(b,p,z.t,red);b.dot(p,19,ink);b.dot(p,18,red,2)
 for(const i of [-1,1]){b.dot(polar(i*tau/4,69),14,i<0?white:ink);b.path([[p[0]+i*4,p[1]],[p[0]+i*12,p[1]-5]],red,3)}
 for(const [t,x,y] of z.echo)if(z.t-t>1.35&&z.t-t<2)b.dot([x,y],3,'#ffbe65')
 if(u.down&&(!z.pts.length||dist(u.p,z.pts.at(-1)!)>2)){z.pts.push([...u.p]);z.echo.push([z.t,...u.p])}
 b.path(z.pts,jade,4)
 if(u.end){if(z.pts.length>2&&z.pts.some(q=>dist(q,z.pts[0])>36)&&z.pts.some(q=>dist(p,q)<23)){z.n++;b.fx(p,gold)}z.pts=[]}
 z.echo=z.echo.filter(q=>z.t-q[0]<2.4)
 for(const [t,x,y] of z.echo)if(z.t-t>=2){
 b.dot([x,y],9,red)
 if(dist(u.p,[x,y])<17&&z.t>z.v){z.miss++;z.v=z.t+.6}
 }
 b.dot(u.p,10,white);z.msg='Ảo ảnh '+z.n+'/6 · trúng '+z.miss+'/3'
 if(z.miss>=3||z.n>=6||z.t>18)finish(z,z.n>=6,z.msg)
}
