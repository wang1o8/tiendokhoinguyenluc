import {type Cue,type Round,line} from './wood'
import {type P,tau,clamp} from './stage'
import {randomStream} from './procedural'
export function surface(canvas:HTMLCanvasElement,seed:number){
 const c=canvas.getContext('2d')!
 const dpr=Math.min(2,devicePixelRatio||1)
 const w=canvas.clientWidth,h=canvas.clientHeight
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
 const scale=Math.min(w/358,h/640),x0=w/2-180*scale,y0=h*.515-180*scale
 const width=w/scale,height=h/scale
 const X=180-width/2,Y=180-height*.515
 c.setTransform(scale*dpr,0,0,scale*dpr,x0*dpr,y0*dpr)
 const rng=randomStream(seed)
 function draw(i:number,x:number,y:number,W:number,H:number,angle=0,alpha=1){
  c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(angle)
  if(W<0)c.scale(-1,1)
  c.scale(Math.abs(W)/100,H/100)
  const gold='#e9b877',red='#bc302b',black='#152739'
  if(i===0||i===1){
   const x=i===0?6:-38,y=i===0?-40:-42,w=i===0?44:83,h=i===0?83:29
   const fill=c.createLinearGradient(x,y,x+(i===0?w:0),y+(i===0?0:h))
   ;[black,'#855132','#c9874c','#5e3529',black].forEach((v,j)=>fill.addColorStop(j/4,v))
   c.fillStyle=fill;c.fillRect(x,y,w,h)
   for(let j=1;j<13;j++){
    const k=j/14
    path(i===0?[[x+w*k,y],[x+w*k+2,0],[x+w*k,y+h]]:[[x,y+h*k],[0,y+h*k+1],[x+w,y+h*k]],'#23171877',.6)
   }
   for(const f of [.06,.15,.83,.93]){
    const band:P[]=i===0?[[x,y+h*f],[x+w,y+h*f]]:[[x+w*f,y],[x+w*f,y+h]]
    path(band,black,5);path(band,gold,1)
   }
   if(i===1)path([[-24,-22],[-29,11],[-20,38]],red,4)
  }else if(i===2){
   path([[-46,34],[46,34]],black,16)
   path([[-39,29],[0,-34],[39,29]],'#703f26',13)
   path([[-37,29],[0,-31],[37,29]],gold,2)
  }else if(i===7||i===10){
   circle(0,0,48,black);circle(0,0,44,gold,3)
   if(i===7){
    c.beginPath();c.arc(0,0,36,0,Math.PI);c.fillStyle=gold;c.fill()
    for(const f of [-1,1]){circle(f*18,0,18,f===1?gold:black);circle(f*18,0,5,f===1?black:gold)}
   }
  }else if(i===4||i===5){
   path([[-38,48],[-22,-13],[19,-49]],black,3)
   for(let j=0;j<16;j++){
    const y=j*6-45,x=-20-y*.46+Math.max(0,-y-8)*.45
    const dx=(j%2?1:-1)*(13+9*Math.sin(j*5))
    path([[x,y],[x+dx,y-7],[x+dx*1.35,y+9],[x+dx,y-3]],'#214052')
    if(i===4)for(let k=0;k<5;k++)circle(x+dx+3*Math.sin(k*1.26),y+3*Math.cos(k*1.26),2.4,red)
   }
  }else{
   const points:P[]=Array.from({length:41},(_,j)=>[j*2.5-50,Math.sin(j*.2)*12])
   path(points,red,6);path(points,'#f8956b',1)
   if(i===6)for(const x of [-25,3,27]){
    path([[x,0],[x,31]],red,3);circle(x,30,8,gold);circle(x,30,3,black)
   }
  }
  c.restore()
 }
 function path(a:P[],color:string,stroke=0){
  c.beginPath();for(const q of a)c.lineTo(...q)
  if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 function circle(x:number,y:number,r:number,color:string,size=0,arc=tau){
  c.beginPath();c.arc(x,y,r,-Math.PI/2,arc-Math.PI/2)
  if(size){c.strokeStyle=color;c.lineWidth=size;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 c.lineCap=c.lineJoin='round'
 const bg=c.createLinearGradient(0,Y,0,Y+height)
 ;['#354459','#c3d7da','#fff7e9','#cee2e0','#7092a0','#16283c'].forEach((color,i)=>bg.addColorStop(i/5,color))
 c.fillStyle=bg;c.fillRect(X,Y,width,height)
 circle(225,78,105,'#fff9eabe');circle(225,78,110,'#bd965c99',1)
 for(let i=0;i<4;i++){
  const pts:P[]=[[X,Y+height]]
  for(let j=X;j<=X+width+4;j+=3){
   const f=j/54+i*17
   const y=110+65*i+Math.sin(f)*38+Math.cos(f*2)*15+Math.sin(f*5)*5+rng()*9
   pts.push([j,y])
   if(rng()<.15)path([[j,y],[j+5,y-15-rng()*35],[j+7,y+7]],'#334a5f26')
  }
  path([...pts,[X+width,Y+height]],['#829baa50','#53748b55','#31547266','#12283c73'][i])
 }
 for(let i=0;i<85;i++){
  const x=X+rng()*width,y=110+rng()*195
  path([[x,y],[x+120*rng(),y-2],[x+130,y]],'#f9faf425')
 }
 for(const s of [-1,1]){
  const x=180+s*width/2
  for(let j=0;j<4;j++)draw(5,x-s*(j*24),175-j*30,-s*185,440+j*63,-s*(.12+rng()*.32),.62-j*.13)
  draw(4,x-s*69,Y+106,-s*155,220,s*.13,.93)
 }
 for(let i=0;i<11000;i++)circle(X+rng()*width,Y+rng()*height,rng()*.9,'#15304710')
 const base=document.createElement('canvas')
 base.width=canvas.width;base.height=canvas.height
 base.getContext('2d')!.drawImage(canvas,0,0)
 const motes=Array.from({length:38},()=>[rng()*width,rng()*height,rng()*4+1])
 return {
 point(x:number,y:number):P{
  const rect=canvas.getBoundingClientRect()
  return [(x-rect.left-x0)/scale,(y-rect.top-y0)/scale]
 },
 paint(z:Round,cue:Cue,trace:P[],t:number,held:number,impact:number,reduce:boolean,debug:boolean){
 const sway=reduce?0:Math.sin(t*1.7),kick=reduce?0:impact*Math.sin(impact*8)
 c.drawImage(base,X,Y,width,height)
 c.save();c.translate(180,332);c.scale(1,.12);circle(0,0,114,'#101b2c80');c.restore()
 draw(11,180,103,315,91,sway*.09,.86)
 draw(2,180,298,215,116)
 c.save();c.translate(180,285);c.rotate(kick*.075);c.translate(-180,-285)
 draw(0,132,176,178,269)
 for(const s of [-1,1]){
  c.save();c.translate(180+s*26,149)
  const guarding=cue.kind===9&&s===(cue.dir?1:-1)
  c.rotate(s*(.04+kick*.32+(guarding?-.33+.23*Math.sin(z.v*6):.04*sway)))
  draw(1,s*57,26,s*138,89)
  c.restore()
 }
 draw(7,180,172,69,69,kick*.8)
 // Lacquered cap above the striking surface.
 path([[137,70],[180,49],[223,70],[203,119],[180,141],[154,117]],'#152a42')
 path([[139,72],[177,116],[219,77],[179,131]],'#aa2928')
 draw(10,180,69,60,24,kick*.04)
 draw(6,133,224,77,96,sway*.11+kick*.25)
 c.restore()
 for(const [a,b,r] of motes){
  const y=Y+(b+t*r*6)%height,x=X+a+8*Math.sin(t+b)
  c.save();c.translate(x,y);c.rotate(t+r)
  path([[-r,0],[0,-r*.55],[r,0],[1,r*.6]],r>3?'#b62d37cc':'#fffaeacc');c.restore()
 }
 for(const s of [-1,1]){
  c.save();c.filter='blur(2px)'
  draw(5,180+s*(width/2+17),Y+height-127,-s*210,371,-s*.25+sway*.02,.9)
  c.restore()
 }
 if(impact>0)for(let i=0;i<22;i++){
  const a=i*2.4,r=(1-impact)*(36+i*4),x=cue.x+Math.cos(a)*r,y=cue.y+Math.sin(a)*r+14*(1-impact)
  path([[x,y],[x+Math.cos(a)*impact*14,y+Math.sin(a)*impact*14]],i%2?'#f6df94':'#fffcde',2)
 }
 if(z.done)return
 const col=cue.kind===9?'#58fff9':cue.kind===8?'#ff5951':'#ffdc85'
 const {x,y}=cue
 c.save();c.shadowColor='#172031';c.shadowBlur=7
 if(cue.kind===8||cue.kind===10){
  circle(x,y,27,'#321e28dc');circle(x,y,24,col,3)
  circle(x,y,13,col);circle(x,y,5,'#fff')
  if(cue.kind===10)circle(x,y,32,'white',5,tau*clamp(held/.48,0,1))
 }else{
  const pts=line(cue,z.second),[a,b]=pts[0],[u,v]=pts[24]
  path(pts,'#131523cf',12);c.shadowColor=col;c.shadowBlur=14
  path(pts,col,7);path(pts,'#fffde9',2)
  circle(a,b,10,col);circle(a,b,5,'#16243a')
  const k=reduce?12:Math.floor(t*21)%25
  circle(...pts[k],5,'white')
  c.save();c.translate(u,v);c.rotate(Math.atan2(v-pts[22][1],u-pts[22][0]))
  path([[-10,-14],[12,0],[-10,14]],'#182334',11)
  path([[-10,-14],[12,0],[-10,14]],col,6);c.restore()
  if(debug)for(const j of [5,12,19])circle(...pts[j],31,'#ff1949',1)
 }
 c.restore()
 for(let i=1;i<trace.length;i++){
  const n=i/trace.length
  path([trace[i-1],trace[i]],'#1e778acc',10*n+1);path([trace[i-1],trace[i]],'#ebffff',5*n+1)
 }
 }
 }
}
