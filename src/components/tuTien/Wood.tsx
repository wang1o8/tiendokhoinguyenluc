import {useEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import type {Game} from '../../tuTien/nghe'
import type {PlayerRun} from '../../tuTien/types'
import {tuTienStore as store,inLab} from '../../tuTien/store'
import {type Plan,tiers} from '../../tuTien/arcade/procedural'
import {surface} from '../../tuTien/arcade/inkStage'
import {type P,dist} from '../../tuTien/arcade/stage'
import {type Round,begin,sequence,check,goal,judge,line,labels,lesson,directions} from '../../tuTien/arcade/wood'
import './wood.css'

export function Wood({r,g,plan:incoming}:{r:PlayerRun,g:Game,plan:Plan}){
 // Store snapshots are cloned each second. Keep the same deck and pointer capture across saves.
 const [p]=useState(()=>incoming)
 const canvas=useRef<HTMLCanvasElement>(null),bar=useRef<HTMLDivElement>(null)
 const [z,reset]=useState<Round>(()=>structuredClone(g.arc??begin(p)))
 const [mode,set]=useState<'ready'|'play'|'done'>(z.done?'done':'ready')
 const [muted,mute]=useState(store.getSnapshot().save.muted)
 const silent=useRef(muted)
 silent.current=muted
 const audio=useRef<AudioContext|null>(null)
 const [debug,mark]=useState(false)
 const [,update]=useState(0)
 const deck=useMemo(()=>sequence(p,r.stats.than_thuc),[p,r.stats.than_thuc])
 const current=()=>deck[Math.min(z.n,deck.length-1)]
 const cue=current()
 function toggle(){
  if(muted&&window.AudioContext){audio.current??=new AudioContext();void audio.current.resume().catch(()=>{})}
  mute(!muted)
 }
 const pause=()=>{if(!z.done){store.archiveArt(g.key,z,false,true);set('ready')}}
 useEffect(()=>()=>{void audio.current?.close()},[])
 useEffect(()=>{
  const el=canvas.current!
  let stage=surface(el,p.seed)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  const resize=()=>{stage=surface(el,p.seed)}
  window.addEventListener('resize',resize)
  let frame=0,prev=performance.now(),lastSave=z.t,held=0,pointer=-1,impact=0,still=0,live=mode==='play'
  let trace:P[]=[]
  const ready=()=>live&&!z.done&&!z.cool
  function commit(error:string){
   if(!ready())return
   const a=audio.current
   if(a&&!silent.current){
    for(const hz of (error?[112]:[310,510,1220])){
     const o=a.createOscillator(),gain=a.createGain()
     o.type='triangle';o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(hz*.52,a.currentTime+.085)
     gain.gain.value=.11;gain.gain.exponentialRampToValueAtTime(.001,a.currentTime+.16)
     o.connect(gain).connect(a.destination);o.start();o.stop(a.currentTime+.17)
    }
   }
   judge(z,p,current(),error)
   if(!error){impact=1;still=reduce?0:.05}
   trace=[];pointer=-1;held=0
   store.archiveArt(g.key,z,false,true)
   update(n=>n+1)
   if(z.done){live=false;set('done')}
  }
  function tick(now:number){
   const dt=Math.max(0,Math.min(.05,(now-prev)/1000));prev=now
   if(still>0)still-=dt
   else{
    impact=Math.max(0,impact-dt*3)
    if(live&&!z.done){
     z.t+=dt
     if(z.cool){
      z.cool=Math.max(0,z.cool-dt)
      if(!z.cool)update(n=>n+1)
     }else{
      z.v+=dt
      if(pointer!==-1)held+=dt
      if(z.v>=current().duration)commit('Chậm một nhịp')
     }
     if(z.t-lastSave>=1){store.archiveArt(g.key,z,false,true);lastSave=z.t}
    }
    if(bar.current)bar.current.style.transform='scaleX('+Math.max(0,1-z.v/current().duration)+')'
    stage.paint(z,current(),trace,reduce?0:now*.001,held,impact,reduce,debug)
   }
   frame=requestAnimationFrame(tick)
  }
  function add(e:PointerEvent){
   const q=stage.point(e.clientX,e.clientY),a=trace.at(-1)
   if(a){
    const n=Math.min(100,Math.ceil(dist(a,q)/5))
    for(let j=1;j<n;j++)trace.push([a[0]+(q[0]-a[0])*j/n,a[1]+(q[1]-a[1])*j/n])
   }
   trace.push(q)
  }
  el.onpointerdown=e=>{
   if(!ready()||pointer!==-1||!e.isPrimary)return
   el.setPointerCapture(e.pointerId);pointer=e.pointerId;trace=[];held=0;add(e)
  }
  el.onpointermove=e=>{if(pointer===e.pointerId)add(e)}
  el.onpointerup=e=>{
   if(pointer!==e.pointerId)return
   add(e);commit(check(current(),trace,held,z.second))
  }
  const stop=()=>{if(live){live=false;pause()}}
  el.onpointercancel=stop
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape')stop()
   if(!ready()||e.repeat||pointer!==-1||e.target instanceof HTMLInputElement)return
   const i=['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','KeyC','KeyZ','KeyE','KeyQ'].indexOf(e.code)
   const a=current()
   if(i>=0){
    e.preventDefault()
    commit(check(a,line({...a,dir:i,kind:0}),0,z.second))
   }
   if(e.code==='Space'){e.preventDefault();pointer=-2;held=0;trace=[[a.x,a.y]]}
   if(e.code==='KeyR')commit(a.kind===11?'':'Sai thế')
  }
  const up=(e:KeyboardEvent)=>{if(pointer===-2&&e.code==='Space')commit(check(current(),trace,held,z.second))}
  window.addEventListener('keydown',key);window.addEventListener('keyup',up)
  window.addEventListener('blur',stop);window.addEventListener('pagehide',stop)
  frame=requestAnimationFrame(tick)
  return ()=>{
   cancelAnimationFrame(frame);window.removeEventListener('resize',resize)
   window.removeEventListener('keydown',key);window.removeEventListener('keyup',up)
   window.removeEventListener('blur',stop);window.removeEventListener('pagehide',stop)
   el.onpointerdown=el.onpointermove=el.onpointerup=el.onpointercancel=null
  }
 },[p,mode,z,deck,g.key,debug])
 const done=mode==='done',playing=mode==='play'
 function start(){
  if(!muted&&window.AudioContext){audio.current??=new AudioContext();void audio.current.resume().catch(()=>{})}
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
  set('play')
 }
 function again(){
  const next=begin(p)
  store.archiveArt(g.key,next,false,true);reset(next);set('ready')
 }
 const dir=cue.kind===12&&z.second?1-cue.dir:cue.dir
 return createPortal(<div className="wood9">
 <canvas ref={canvas} aria-label="Sân tập Mộc nhân"/>
 <header>
 <button disabled={!playing} aria-label="Tạm dừng" onClick={pause}>Ⅱ</button>
 <div><small>{g.free?'Luyện thử':'Thực hành'} · {tiers[p.level]}</small><h2>Mộc nhân</h2></div>
 <button aria-label={muted?'Bật âm':'Tắt âm'} onClick={toggle}>{muted?'×':'♪'}</button>
 </header>
 <section>
 <div>Trúng {z.score}/{goal(p)} <span>Hụt {z.miss}/3</span></div>
 <div className="beats">{Array.from({length:goal(p)},(_,i)=><i key={i} className={i<z.score?'hit':''}/>)}</div>
 </section>
 {!done&&<aside>
 <b>{z.cool?z.last:labels[cue.kind]+([8,10].includes(cue.kind)?'':' '+directions[dir])}</b>
 <div className="clock"><div ref={bar}/></div>
 <div>{lesson[cue.kind]}</div>
 {playing&&<small>Liên kích {z.combo??0} · {tiers[p.level]}</small>}
 </aside>}
 {done&&<div className="seal9" role="status">
 <b>{z.done>0?'Đã thành':'Chưa thành'}</b>
 <p>{z.msg}</p>
 <small>{g.free?'Luyện thử không nhận thưởng':z.done>0?'Tu vi ×'+z.done:'Tâm ma +2'} · Seed {p.seed}</small>
 </div>}
 {!playing&&<footer>
 {!done&&<small>{inLab&&<label><input type="checkbox" checked={debug} onChange={()=>mark(!debug)}/> Vùng chém · </label>}Seed {p.seed}</small>}
 <div>
 <button onClick={()=>store.archiveArt(g.key,z,!done)}>{done?(g.free?'Trở về':'Ghi kết quả'):'Rời bài'}</button>
 {!done&&<button data-testid="start9" onClick={start}>{z.t?'Tiếp tục':'Bắt đầu'}</button>}
 {done&&g.free&&<button onClick={again}>Luyện lại</button>}
 </div></footer>}
 </div>,document.body)
}
