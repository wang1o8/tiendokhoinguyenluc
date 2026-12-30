import {target} from './paint'
import {type Scene,polar,dist,center as o,tau,gold,jade,red,ink,white,finish,clamp} from './stage'
export const paths:Record<string,[string,Scene]>={
 phap_tu:['Xoay theo khe ngọc để qua bốn vòng.',(b,z,u)=>{
 const a=z.n*1.9+z.s+Math.sin((z.seed??0)+z.n*22)*2,r=180-(z.t%2)*80
 b.dot(o,68,gold,1);b.dot(o,r,red,11,a+.66,a+tau-.66)
 const angle=Math.atan2(u.p[1]-180,u.p[0]-180)
 b.dot(polar(angle,68),11,jade)
 if(z.t>z.n*2+1.4){z.score+=+(Math.cos(angle-a)>.79);z.n++}
 }],
 the_tu:['Chạm khi đá tới vạch vai. Đỡ bốn lần.',(b,z,u)=>{
 b.body();const y=(z.t%2)*(118+30*Math.sin(z.s*29+Math.floor(z.t/2)*7))+z.s*6
 b.sprite(9,[180,y],80);b.path([[155,y-18],[184,y-8],[174,y+3],[188,y+24]],ink,3);;b.path([[80,143],[280,143]],gold)
 if(u.start&&Math.abs(y-109)<22&&z.l<=Math.floor(z.t/2)){z.l=Math.floor(z.t/2)+1;z.score++;b.fx(o,gold,90)}
 }],
 kiem_tu:['Đợi chớp trắng rồi chạm trong 0,25 giây.',(b,z,u)=>{
 for(let i=0;i<18;i++){const x=(i*17+z.t*17)%360,y=(i*97+z.t*40)%360;b.path([[x,y],[x+8,y-12],[x+16,y-14]],'#a7b664',1,true)}
 b.sprite(9,o,145)
 b.path([[145,128],[175,171],[158,198],[201,230]],ink,3);const t=z.t-3-((z.seed??z.s)%421)/100
 if(t>0)b.path([[95,20],[160,180],[220,140],[275,321]],white,14)
 if(u.start||t>.25)finish(z,t>0&&t<=.25,t<0?'Quá sớm':t>.25?'Chậm một nhịp':'Nhất kiếm')
 }],
 co_tu:['Thả trùng. Hai con cùng cấp chạm nhau sẽ hợp nhất. Ghép bốn lần.',(b,z,u,d)=>{
 b.path([[45,65],[64,320],[296,320],[315,65]],'#ab724a',16)
 b.path([[45,65],[315,65]],gold,3)
 b.text([180,25],'Tiếp theo · '+(1+(z.n+Math.floor(z.s))%2))
 if(u.start)z.echo.push([clamp(u.p[0],85,275),40,1+(z.n++ +Math.floor(z.s))%2])
 for(const q of z.echo){
 q[1]=Math.min(297,q[1]+d*230)
 for(const p of z.echo)if(q[2]&&p[2]&&q!==p&&p[1]>=q[1]&&Math.hypot(p[0]-q[0],p[1]-q[1])<28){
 if(p[2]===q[2]&&p[2]){p[2]++;q[2]=0;z.score++;break}
 q[1]=p[1]-28;if(q[1]<50)finish(z,false,'Vỡ vò')
 }
 b.dot([q[0],q[1]],11+q[2]*2,[ink,jade,gold,red,white][q[2]%5]);if(q[2])b.text([q[0],q[1]],String(q[2]),ink,13)
 }
 z.echo=z.echo.filter(q=>q[2])
 }],
 dan_phu_tu:['Quẹt bỏ lá đốm nâu. Để lá xanh rơi vào cối.',(b,z,u)=>{
 b.path([[130,305],[230,305]],'#899288',45)
 const y=z.t%1*300,bad=(Math.floor(z.t)%2)===Number(Math.sin(z.s*35+Math.floor(z.t/2)*71)>0)
 const x=180+75*Math.sin(y/95+z.s+Math.floor(z.t)*2.17)
 if(z.l<=Math.floor(z.t)){
 b.path([[x-22,y+18],[x-19,y-10],[x+23,y-23],[x+16,y+9]],bad?'#aa6633':jade,1,true)
 b.path([[x-26,y+23],[x+17,y-17]],ink,2);if(bad)b.dot([x,y],9,ink)
 }
 if(u.down&&dist(u.p,[x,y])<32&&dist(u.p,u.origin)>15&&z.l<=Math.floor(z.t)){z.score+=bad?1:-1;z.l=Math.floor(z.t)+1;b.fx(u.p,gold)}
 }],
 ngu_thu_tu:['Giữ để đưa mồi. Nhả ngay khi mắt thú sáng.',(b,z,u,d)=>{
 const cycle=2.25+z.s*.14,elapsed=z.t+z.s*.4
 const awake=elapsed%cycle>1.53+.24*Math.sin(z.s*53+Math.floor(elapsed/cycle)*7)
 b.sprite(8,[180,108],168)
 if(awake){b.glow([154,111],28,red);b.dot([154,111],5,red)}
 
 
 if(u.down)z.h=clamp(z.h+d*(awake?-2:1),0,5)
 b.dot([180,312-34*z.h],17,gold);z.score=Math.floor(z.h)
 }]
}
for(const k of ['ma_tu','quy_tu'])paths[k]=[k==='ma_tu'?'Nuốt bốn oán linh, tránh chính khí.':'Soi đèn gom bốn hồn, tránh nắng.',(b,z,u,d)=>{
 const ghost=k==='quy_tu',p=polar(z.score*2+z.s,110),x=180+155*Math.sin(z.t*2)
 b.path([[x-60,0],[x+60,360]],ghost?gold:white,18)
 b.glow(u.p,ghost?82:30,ghost?gold:red);b.sprite(11,p,55);target(b,p,z.t);b.dot(u.p,11,ghost?gold:red);b.dot(u.p,21,red,3,0,tau*z.h/2)
 if(Math.abs(u.p[0]-x-(u.p[1]-180)/3)<14)z.h+=d
 if(dist(u.p,p)<29){z.score++;b.fx(p,jade)}
 if(z.h>2)finish(z,false,'Tán hồn')
}]
export function pathGame(path:string):Scene{return (b,z,u,d)=>{
 const seed=z.seed??0
 if(z.seed!==undefined)z.s=(seed%997)/333
 paths[path][1](b,z,u,d)
 if(z.done)return
 z.msg=path==='kiem_tu'?'Chờ chớp trắng':path==='ngu_thu_tu'?'Đưa mồi '+Math.floor(z.h*25)+'%':'Điểm '+z.score+'/4'
 if(z.score>=4||z.t>=10)finish(z,z.score>=4,z.msg)
}}
