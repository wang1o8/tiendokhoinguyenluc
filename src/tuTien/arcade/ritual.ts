import {randomStream} from './procedural'
export function rune(seed:number,level:number):P[]{
 const rand=randomStream(seed),count=4+Math.min(5,level+Math.floor(rand()*2))
 const nodes:P[]=Array.from({length:25},(_,i)=>[52+i%5*64,52+Math.floor(i/5)*64])
 const pts=[nodes.splice(Math.floor(rand()*25),1)[0]]
 while(pts.length<count){
 const a=pts.at(-1)!,prev=pts.at(-2)
 const choices=nodes.filter(q=>{
 const length=dist(a,q)
 return length>=88&&length<220&&(!prev||Math.abs((a[0]-prev[0])*(q[1]-a[1])-(a[1]-prev[1])*(q[0]-a[0]))>1000)
 })
 const q=choices[Math.floor(rand()*choices.length)]??nodes[0]
 pts.push(q);nodes.splice(nodes.indexOf(q),1)
 }
 return pts
}
import {type Scene,type P,center as o,polar,dist,tau,gold,jade,ink,red,white,finish} from './stage'
export const seal:Scene=(b,z,u)=>{
 b.c.fillStyle='#e8bc60';b.c.fillRect(0,0,360,360)
for(let i=0;i<90;i++){
 const x=i*137%360,y=i*i*23%360
 b.path([[x,y],[x+11,y+2],[x+31,y]],'#8e4e1826',1)
 }
 b.dot(o,118,'#a843242d',2);b.dot(o,109,'#a843242d',1)
 for(let j=0;j<8;j++)b.path([polar(j*tau/8,109),polar((j+3)*tau/8,109)],'#a8432425',1)
 b.c.strokeStyle='#9a3821';for(const i of [12,18])b.c.strokeRect(i,i,360-i*2,360-i*2)
 const shape=rune(z.seed??z.s,z.level)
 if(z.t<2){b.c.globalAlpha=Math.min(1,(2-z.t)*2);b.path(shape,'#9d2819',9);b.dot(shape[0],11,ink);b.dot(shape[0],6,white)
 const progress=Math.min(.999,z.t/1.65)*(shape.length-1),index=Math.floor(progress),a=shape[index],q=shape[index+1]
 b.dot([a[0]+(q[0]-a[0])*(progress-index),a[1]+(q[1]-a[1])*(progress-index)],8,gold);b.c.globalAlpha=1;z.msg='Ghi nhớ nét đỏ';return}
 z.msg='Vẽ một nét · bắt đầu ở chấm son'
 b.dot(shape[0],12,'#9d2819');b.dot(shape[0],5,white)
 if(u.start||u.down&&!z.h)z.h=z.t
 if((u.down||u.end&&z.pts.length)&&(!z.pts.length||dist(z.pts.at(-1)!,u.p)>3)){z.pts.push([...u.p]);z.v=z.t}
 b.stroke(z.pts)
 if(!z.pts.length)return
 if(z.t-z.v>.68||z.t-z.h>3+shape.length*.45)return finish(z,false,'Mực đọng · cháy góc bùa')
 if(u.end){
 const trace:P[]=[]
 shape.slice(1).forEach((q,i)=>{for(let j=0;j<20;j++)trace.push([shape[i][0]+(q[0]-shape[i][0])*j/20,shape[i][1]+(q[1]-shape[i][1])*j/20])})
 const match=(a:P[],c:P[])=>a.filter(p=>c.some(q=>dist(p,q)<32)).length/a.length
 z.score=Math.min(match(trace,z.pts),match(z.pts,trace))
 let cursor=0
 const ordered=shape.every(q=>{
 while(cursor<z.pts.length&&dist(q,z.pts[cursor])>35)cursor++
 return cursor<z.pts.length
 })
 const ok=ordered&&z.score>.8&&dist(shape[0],z.pts[0])<36
 if(!ok)b.path(shape,'#a62c27aa',3)
 b.fx(u.p,ok?gold:ink);finish(z,ok,ok?'Ấn đã thành':dist(shape[0],z.pts[0])>=36?'Hãy bắt đầu ở chấm son':!ordered?'Sai thứ tự hoặc thiếu nét':'Khớp '+Math.round(z.score*100)+'% · cần trên 80%',2)
 }
}
export const storm:Scene=(b,z,u,d)=>{
 const key=Math.abs(Math.sin((z.seed??z.s)+z.n*48.3)*7919)
 const i=Math.floor(key)%3,a=key%tau
 const arc=.73
 z.v+=d*.90*(1.85+.55*(key%1)+z.n*.07)
 if(u.arrow>=0){z.h=u.arrow*tau/4;z.k=1}
 else if((!z.k||u.down)&&dist(u.p,o)>15){z.k=0;z.h=Math.atan2(u.p[1]-180,u.p[0]-180)}
 z.l=u.down?z.l+d:0
 const dest=a+(i===1?Math.PI:0),color=[white,'#cf94ff',gold][i]
 for(let j=0;j<26;j++){
 const h=j*2.4+z.t*.22
 b.glow(polar(h,164+8*Math.sin(h*5)),42,j%2?'#423c69':'#253856')
 }
 for(let j=0;j<46;j++){
 const x=(j*59+z.t*41)%360,y=(j*131+z.t*480)%360
 b.path([[x,y],[x-5,y+14]],'#bddeff65',1)
 }
 b.sprite(10,[180,235],44);b.body();b.dot(o,82,'#ffffff55',1)
 const ready=i!==2||z.l>.21
 b.dot(o,82,ready?jade:gold,9,z.h-arc,z.h+arc)
 for(let j=0;j<8;j++)b.dot(polar(j*tau/8,82),3,white)

 if(i===2)b.dot(o,66,gold,4,0,tau*Math.min(1,z.l/.21))
 const p=polar(a+(dest-a)*Math.min(1,z.v/1.42),165-z.v*45)
 const rand=randomStream(Math.floor(z.t*25)+Math.floor(key))
 const heading=a+(dest-a)*Math.min(1,z.v/1.42)
 b.glow(p,38,color)
 const bolt:P[]=[p]
 for(let j=1;j<=17;j++){
 const q=polar(heading+(rand()-.5)*.13,165-z.v*45+j*6)
 bolt.push(q)
 if(j%3===0){
 const fork:P[]=[q],sign=rand()<.5?-1:1
 for(let k=1;k<=5;k++)fork.push(polar(heading+sign*(.045*k+rand()*.1),165-z.v*45+j*6+k*5))
 b.path(fork,color,1.4)
 }
 }
 b.path(bolt,color+'38',14);b.path(bolt,color,4);b.path(bolt,'#ffffff',1.6)
 b.dot(p,4,white)
 z.msg=['Trắng · đón thẳng','Tím · quay ra sau','Vàng · giữ khiên'][i]+' · '+z.score+'/4'
 if(z.v>1.85){
 const ok=Math.cos(z.h-dest)>Math.cos(arc)&&(i!==2||z.l>.21)
 b.fx(p,ok?jade:red,100);z.score+=+ok;z.n++;z.v=0
 if(z.n===6)finish(z,z.score>=4,'Đỡ '+z.score+'/6',z.score===6?2:1)
 }
}
export const dummy:Scene=(b,z,u,d)=>{
 const i=(z.n+z.s)%3
 z.v+=d
b.path([[92,323],[268,323]],ink,21)
 b.path([[138,315],[99,337],[261,337],[217,315]],'#724224',1,true)
 b.c.fillStyle='#895232';b.c.fillRect(141,39,78,277)
 for(let j=0;j<12;j++)b.path([[145+j*6,51],[150+j*6,124],[145+j*6,303]],'#bc8854',1)
 for(const y of [60,82,273,290]){b.path([[140,y],[220,y]],ink,12);b.path([[145,y-3],[212,y-3]],gold,1)}
 const rise=i===2?Math.min(1,z.v)*48:0
 b.path([[61,135],[180,135],[303,135-rise]],'#bd8553',19)
 b.dot([180,135],13,ink);b.dot([180,135],6,gold)
 b.path([[74,25],[286,25]],ink,6)
 b.path([[74,25],[74+212*Math.max(0,1-z.v/(2.3-z.n*.1)),25]],gold,5)
 if(i===0)b.path([[105,180],[255,180]],jade,6)
 if(i===1){b.dot(o,28,white);b.dot(o,23,red);b.dot(o,8,white)}
 if(i===2)b.path([[260,170],[100,170],[135,140]],gold,8)
 if(u.down&&(!z.pts.length||dist(u.p,z.pts.at(-1)!)>2))z.pts.push([...u.p]);b.stroke(z.pts)
 z.msg=['Chém ngang','Đâm chấm đỏ','Gạt từ phải sang trái'][i]+' · '+z.score+'/6 · hụt '+z.miss+'/3'
 if(u.end||z.v>2.3-z.n*.1){
 const dx=u.p[0]-u.origin[0]
 const cross=u.origin[1]+(180-u.origin[0])*(u.p[1]-u.origin[1])/dx
 const through=(u.origin[0]-180)*(u.p[0]-180)<0&&Math.abs(cross-(i===2?170:180))<38&&Math.abs(u.p[1]-u.origin[1])<75
 const ok=u.end&&(i===1?dist(u.p,o)<32&&dist(u.origin,o)<32:through&&(i===0?Math.abs(dx)>88:dx< -82))
 if(ok){z.score++;b.fx(o,'#de9956',160)}else z.miss++
 z.pts=[];z.v=0;z.n++
 if(z.score>=6||z.miss>=3)finish(z,z.score>=6,'Trúng '+z.score+' · hụt '+z.miss)
 }
}
