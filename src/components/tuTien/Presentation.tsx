import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {cues,scene,preferences,type Pulse} from '../../tuTien/presentation';
import type {UiState} from '../../tuTien/store';
import type {PlayerRun} from '../../tuTien/types';
import {soundEngine} from '../../audio/soundEngine';
import words from '../../../public/story/text/Presentation.json';
import './presentation.css';

function apply(v:ReturnType<typeof preferences>){
  document.documentElement.classList.toggle('still',v.motion);
  soundEngine.setVolumes(v.music/100,v.effects/100);
}
export function MediaOptions(){
  const [v,set]=useState(preferences);
  function change(next:typeof v){
    set(next);apply(next);
    try{localStorage.setItem('khoi.media.v1',JSON.stringify(next))}catch{/* session only */}
  }
  return <>
    {(['music','effects'] as const).map(k=><label className="volume" key={k}>
      <span>{words[k]} · {v[k]}%</span>
      <input type="range" min="0" max="100" value={v[k]} onChange={e=>change({...v,[k]:Number(e.target.value)})}/>
    </label>)}
    <label><span><strong>{words.motion}</strong><small>{words.desc}</small></span>
      <input type="checkbox" role="switch" checked={v.motion} onChange={e=>change({...v,motion:e.target.checked})}/></label>
  </>
}
export function Presentation({ui,run,muted}:{ui:UiState;run:PlayerRun|null;muted:boolean}){
  const [event,show]=useState<(Pulse&{seq:number})|null>(null);
  const [music,ambient]=scene(ui,run);
  useEffect(()=>{
    apply(preferences());
    let id=0,timer=0;
    function fire(e:Event){
      const p=(e as CustomEvent<Pulse>).detail;
      soundEngine.playSfx(cues[p.kind]);
      if(document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      show({...p,seq:++id});
      clearTimeout(timer);
      timer=window.setTimeout(()=>show(null),980);
    }
    window.addEventListener('khoi:pulse',fire);
    return ()=>{clearTimeout(timer);window.removeEventListener('khoi:pulse',fire)};
  },[]);
  useEffect(()=>{
    function sync(){
      if(document.hidden||muted){soundEngine.stopBgm();soundEngine.stopAmb();return}
      soundEngine.playBgm(music);soundEngine.playAmb(ambient);
    }
    sync();
    document.addEventListener('visibilitychange',sync);
    return ()=>document.removeEventListener('visibilitychange',sync);
  },[music,ambient,muted]);
  if(!event)return null;
  const combat=['strike','critical','miss','shield','win','loss'].includes(event.kind);
  if(combat&&document.querySelector('.duel'))return null;
  const anchor=combat?document.getElementById('combat-impact'):null;
  const art=<div key={event.seq} className={'ink-pulse '+event.kind+(combat?' impact':'')} aria-hidden="true">
    <svg viewBox="-120 -120 240 240" fill="none" stroke="currentColor">
      <circle r="87" strokeDasharray="34 5 2 5" strokeWidth="3"/>
      <circle r="81"/>
      {event.kind==='shield'&&<path d="M0 -76L62 -42Q60 34 0 78Q-60 34 -62 -42Z" fill="#174e48aa" strokeWidth="3"/>}
      {Array.from({length:12},(_,i)=><g key={i} transform={'rotate('+i*30+')'}>
        <path d="M0 -76L4 -64L0 -54L-4 -64Z" fill="currentColor" stroke="none"/>
        <path className="ray" d="M0 -88V-112" strokeWidth={i%2?1:3}/>
      </g>)}
      {combat&&<path className="sweep" d="M-106 66Q-45 3 104 -70Q-35 13 -106 66" fill="currentColor"/>}
    </svg>
    <strong>{words[event.kind]}{event.detail&&' · '+event.detail}</strong>
  </div>;
  return anchor?createPortal(art,anchor):art;
}
