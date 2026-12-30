import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {type PlayerRun} from '../../tuTien/types'
import {tuTienStore as store} from '../../tuTien/store'
import {names,type Game} from '../../tuTien/nghe'
import {Brush,fresh,type Input,type P,clamp,gold} from '../../tuTien/arcade/stage'
import {flow,maze,spine,breath} from '../../tuTien/arcade/qi'
import {seal,storm,dummy} from '../../tuTien/arcade/ritual'
import {lamps,forge,flood,mirror} from '../../tuTien/arcade/world'
import {pathGame,paths} from '../../tuTien/arcade/paths'
import {puzzle,waves,furnace,rapids} from '../../tuTien/arcade/reborn'
import {randomStream} from '../../tuTien/arcade/procedural'
import {landscape,guides,gauge} from '../../tuTien/arcade/paint'
import {CULTIVATION_PATHS} from '../../tuTien/types'
export function Arc({r,g}:{r:PlayerRun,g:Game}){
 const [renderer,loaded]=useState<typeof import('../../tuTien/arcade/floodView')>()
 const pads=useRef<(side:number)=>void>(()=>{})
 const ref=useRef<HTMLCanvasElement>(null),status=useRef<HTMLDivElement>(null)
 const [z,restart]=useState(()=>structuredClone(g.arc??fresh(g.s)))
 const meter=useRef<HTMLDivElement>(null),clock=useRef<HTMLSpanElement>(null)
 const pointer=useRef<P>([180,180])
 const [pause,set]=useState(true),[mute,sound]=useState(store.getSnapshot().save.muted),[end,finish]=useState(!!z.done)
 const audio=useRef<AudioContext|null>(null)
 const path=r.pathId??'phap_tu',id=g.id
 useEffect(()=>{if(id===9&&g.plan)void import('../../tuTien/arcade/floodView').then(loaded).catch(()=>{})},[id])
 useEffect(()=>()=>{void audio.current?.close()},[])
 useEffect(()=>{
 const canvas=ref.current!,c=canvas.getContext('2d')!
 c.setTransform(2,0,0,2,0,0);c.lineCap='round';c.lineJoin='round'
 const plan=g.plan
 const classic=[flow,maze,spine,breath,seal,storm,pathGame(path),lamps,forge,flood,dummy,mirror][id]
 const scene=plan?(id===1?puzzle(plan):id===7?waves(plan):id===8?furnace(plan):id===9?rapids(plan):classic):classic
 const rnd=randomStream(plan?.seed??g.s)
 if(plan){
 z.seed=plan.seed;z.level=plan.level
 if(id===0&&!z.order){
 const pool=Array.from({length:18},(_,i)=>i%5)
 for(let i=17;i>0;i--){const j=Math.floor(rnd()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 z.order=pool
 }
 }
 const layer=document.createElement('canvas')
 layer.width=layer.height=720
 const ctx=layer.getContext('2d')!
 ctx.scale(2,2)
 landscape(new Brush(ctx,()=>{}),id,path)
 const u:Input={p:pointer.current,down:false,start:false,end:false,origin:[180,180],arrow:-1}
 let frame=0,prev=performance.now(),freeze=0,save=z.t
 let particles:number[][]=[]
 const b=new Brush(c,([x,y],color,hz=330)=>{
 if(pause||end)return
 freeze=[5,10].includes(id)?50:0
 for(let i=0;i<16;i++)particles.push([x,y,Math.sin(i*7)*3,Math.cos(i*7)*3,18])
 const a=audio.current
 if(a&&!mute){
 const osc=a.createOscillator(),gain=a.createGain()
 osc.type=hz<200?'triangle':'sine';osc.frequency.value=hz;gain.gain.value=.12;gain.gain.exponentialRampToValueAtTime(.001,a.currentTime+.32)
 osc.connect(gain).connect(a.destination);osc.start();osc.stop(a.currentTime+.33)
 }
 b.glow([x,y],35,color)
 })
 let river:ReturnType<NonNullable<typeof renderer>['floodView']>|undefined
 if(renderer&&plan&&id===9){try{river=renderer.floodView(plan)}catch{/* Canvas fallback */}}
 pads.current=side=>{
 if(pause||end||u.start)return
 u.start=true;u.origin=u.p=[side?300:60,345]
 }
 function loop(time:number){
 const dt=Math.min(.045,(time-prev)/1000);prev=time
 if(freeze>0){freeze-=dt*1000;frame=requestAnimationFrame(loop);return}
 const W=canvas.clientWidth,H=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2)
 const side=Math.min(W,H*.59)
 const offsetX=(W-side)/2,top=(H-side)/2
 if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)
 }
 c.setTransform(dpr,0,0,dpr,0,0)
 c.drawImage(layer,0,0,W,H)
 c.save()
 c.translate(offsetX,top);c.scale(side/360,side/360)
 c.lineCap='round';c.lineJoin='round'
 c.beginPath();c.rect(0,0,360,360);c.clip()
 if(id===1||id===4)c.drawImage(layer,0,0,360,360)
 const delta=dt*(plan&&[2,3,5,6,11].includes(id)?1+(id===5?.4:id===6?.14:0)+plan.level*.085:1)
 if(!pause&&!end)z.t+=delta
 scene(b,pause||end?structuredClone(z):z,u,pause||end?0:delta)
 particles=particles.filter(a=>{a[0]+=a[2];a[1]+=a[3];a[3]+=.13;b.dot([a[0],a[1]],a[4]/9,gold);return --a[4]>0})
 c.restore()
 if(river)c.drawImage(river.render(z,canvas.width,canvas.height),0,0,W,H)
 u.start=u.end=false;u.arrow=-1
 const {ratio,left}=gauge(id,z,path)
 const caption=z.msg||['Nối từ '+(3+Math.floor(z.level/2))+' viên','Linh châu 0/2','Ổn định 0/3 giây','Sen 0/6','Quan sát mẫu','Đỡ 4 trong 6 tia',route,'Đèn 0/3','Lò còn nguội','Cứu ít nhất 3 người','Trúng 0/6','Ảo ảnh 0/6'][id]||guides[id][0]
 if(status.current&&status.current.textContent!==caption)status.current.textContent=caption
 if(meter.current)meter.current.style.transform='scaleX('+ratio+')'
 if(clock.current)clock.current.textContent=left===null?'':left+' s'
 if(pause||end)return
 if(z.done){store.archiveArt(g.key,z,false,true);finish(true);return}
 if(z.t-save>1){save=z.t;store.archiveArt(g.key,z)}
 frame=requestAnimationFrame(loop)
 }
 const pos=(e:PointerEvent):P=>{const rect=canvas.getBoundingClientRect();const side=Math.min(rect.width,rect.height*.59);return [clamp((e.clientX-rect.left-rect.width/2)*360/side+180),clamp((e.clientY-rect.top-rect.height/2)*360/side+180)]}
 let active=-1
 canvas.onpointerdown=e=>{
 if(pause||end||active!==-1)return
 active=e.pointerId
 canvas.setPointerCapture(e.pointerId);u.origin=u.p=pos(e);u.start=u.down=true}
 canvas.onpointermove=e=>{
 if(pause||end)return
 if(e.pointerId!==active&&(active!==-1||e.pointerType!=='mouse'||[7,9,11].includes(id)))return
 const p=pos(e)
 if(u.down&&[4,10,11].includes(id)){
  const n=Math.min(64,Math.ceil(Math.hypot(p[0]-u.p[0],p[1]-u.p[1])/5))
  for(let j=0;j<n;j++){
   const q:P=[u.p[0]+(p[0]-u.p[0])*j/n,u.p[1]+(p[1]-u.p[1])*j/n]
   if(id===4&&z.t<2)continue
   z.pts.push(q)
   if(id===4){if(!z.h)z.h=z.t;z.v=z.t}
   if(id===11)z.echo.push([z.t,...q])
  }
 }
 u.p=p
 }
 canvas.onpointerup=e=>{if(active!==e.pointerId)return;active=-1;u.p=pos(e);u.down=false;u.end=true}
 const stop=()=>{if(!end&&!pause){store.archiveArt(g.key,z);set(true)}}
 canvas.onpointercancel=stop
 const key=(e:KeyboardEvent)=>{
 if(pause||end||document.querySelector('.lab3[open]'))return
 if(e.key==='Escape')stop()
 if(id===9&&plan&&['KeyA','KeyD','KeyW','KeyS','Space'].includes(e.code)){
 e.preventDefault();if(e.type==='keydown'&&!e.repeat)u.arrow=['KeyD','KeyS','KeyA','KeyW','Space'].indexOf(e.code)%4
 if(e.code==='Space'&&e.type==='keydown')u.arrow=3
 return
 }
 if(id===3&&plan&&e.type==='keydown'&&!e.repeat&&['ArrowLeft','ArrowRight'].includes(e.code)){
 u.start=true;u.origin=u.p=[e.code==='ArrowLeft'?60:300,345];e.preventDefault();return
 }
 if(e.code==='Space'){e.preventDefault();if(!e.repeat){u.start=u.down=e.type==='keydown';u.end=!u.down;u.origin=u.p}}
 const i=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].indexOf(e.key)
 if(i>=0&&e.type==='keydown'){e.preventDefault();u.arrow=i;u.p=[clamp(u.p[0]+[24,0,-24,0][i]),clamp(u.p[1]+[0,24,0,-24][i])]}
 }
 const redraw=()=>{if(pause||end){cancelAnimationFrame(frame);frame=requestAnimationFrame(loop)}}
 window.addEventListener('resize',redraw)
 window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',stop);window.addEventListener('pagehide',stop)
 frame=requestAnimationFrame(loop)
 return ()=>{river?.dispose();pointer.current=u.p;cancelAnimationFrame(frame);window.removeEventListener('resize',redraw);window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',stop);window.removeEventListener('pagehide',stop)}
 },[pause,mute,end,g.key,id,path,z,renderer])
 function replay(){
 if(!g.free||!end)return
 const next=fresh(g.s)
 pointer.current=[180,180]
 restart(next);finish(false);set(true)
 store.archiveArt(g.key,next,false,true)
 }
 const route=CULTIVATION_PATHS.find(x=>x.id===path)?.name
 const hint=id===6?paths[path][0]:id===0?guides[0][1].replace('từ 3','từ '+(3+Math.floor((g.plan?.level??0)/2))):guides[id][1]
 return createPortal(<div className="arc9" data-game={id} data-ended={end} data-rest={pause}><article>
 <header>
 <button aria-label="Tạm dừng" disabled={pause||end} onClick={()=>{store.archiveArt(g.key,z);set(true)}}>Ⅱ</button>
 <div><small>{g.free?'Luyện thử':'Thực hành'} · {g.plan?'Seed '+g.plan.seed:'Mẫu '+(g.s+1)}</small>
 <h2>{id===6?route:names[id]}</h2></div>
 <button onClick={()=>sound(!mute)}>{mute?'Bật âm':'Tắt âm'}</button>
 </header>
 <div className="play9">
 <div className="read9"><div ref={status}/><span ref={clock}/></div>
 <div className="rail9"><div ref={meter}/></div>
 <canvas aria-label={hint} ref={ref} width="720" height="720"/>
 </div>
 <footer>
 <strong>{end?(z.done>0?'Thành công':'Chưa thành'):(pause&&z.t?'Đã tạm dừng':guides[id][0])}</strong>
 <p>{end?(g.free?'Luyện thử không tiêu khí hay nhận thưởng.':'Ghi kết quả sẽ dùng 3 khí và một mùa.'):hint}</p>
 {id===3&&!pause&&!end&&<div className="pads9">{['● Âm','○ Dương'].map((name,i)=><button key={i} onPointerDown={e=>{e.preventDefault();pads.current(i)}} onClick={e=>{if(e.detail===0)pads.current(i)}}>{name}</button>)}</div>}
 <div className="act9">
 {(pause||end)&&<button onClick={()=>store.archiveArt(g.key,z,!end)}>{end?(g.free?'Trở về':'Ghi kết quả'):'Rời bài'}</button>}
 {end&&g.free&&<button key="replay" className="go9" onPointerUp={e=>{
 if(e.pointerType==='touch'&&e.isPrimary){
 const box=e.currentTarget.getBoundingClientRect()
 if(e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom){e.preventDefault();replay()}
 }
 }} onClick={replay}>Luyện lại</button>}
 {pause&&!end&&<button key="start" className="go9" data-testid="start9" onClick={()=>{if(!mute&&window.AudioContext){audio.current??=new AudioContext();void audio.current.resume()}set(false)}}>{z.t?'Tiếp tục':'Bắt đầu'}</button>}
 </div>
 </footer>
 </article></div>,document.body)
}
