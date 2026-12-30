import {useRef,useState} from 'react';
import type {PlayerRun} from '../../tuTien/types';
import {chart,docked,loot,progress,replay,row,storm,ticket,tune,type Stroke} from '../../tuTien/river';
import {enoughTime} from '../../tuTien/world';
import {soundEngine} from '../../audio/soundEngine';
import w from '../../../public/story/text/River.json';
import './river.css';

type Props={r:PlayerRun;land:(id:string,steps:Stroke[],oath:boolean)=>void;seal:(id:string,steps:number[])=>void};
function Icon({name}:{name:string}){
 return <svg viewBox="0 0 64 64" aria-hidden="true" className={'river-icon '+name} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
 {name==='boat'?<g stroke="#f8da91">
 <path fill="#714d35" d="M4 36Q30 46 60 34L48 48Q33 54 15 48Z"/>
 <path fill="#f4e8c6" d="M19 39L29 21H36L44 39Z"/>
 <path fill="#182d30" d="M24 22L32 12 44 21Z"/><path d="M40 24L10 53M19 55H45" fill="none"/></g>:
 name==='dock'?<g stroke="#fde5ab" fill="#743d29">
 <path d="M7 54H57L51 49H12ZM17 49V28H47V49Z"/><path d="M25 49V29H39V49" fill="#ffc865"/>
 <path d="M4 22Q18 27 32 6Q46 27 60 22L50 30H14Z"/><path d="M32 1V9M10 34V40M54 34V40"/></g>:
 name==='lamp'?<g stroke="#ffdc7b" fill="#ee7d38">
 <path d="M25 15Q32 0 39 15M32 46V58M29 54V60M35 54V60" fill="none"/>
 <rect x="17" y="16" width="30" height="30" rx="12"/><ellipse cx="32" cy="31" rx="7" ry="15" fill="#ffe096"/>
 <path d="M22 16H42M22 46H42" strokeWidth="4"/></g>:
 name==='ore'?<g stroke="#b4fff5" fill="#269997"><path d="M32 9L51 26 32 54 13 26Z"/><path d="M13 26H51L32 9 25 26 32 54 40 26 32 9" fill="#80eddc"/></g>:
 <g stroke="#839a93" fill="#203437"><path d="M4 49L13 32 23 31 35 10 48 20 56 45 41 50Z"/><path d="M22 32L35 10 30 33 18 43M48 20L40 39 56 45" fill="#708984"/><path d="M10 53Q30 48 51 54" fill="none"/></g>}
 </svg>
}
const marks=['☾','✦','△','◇','◎','✧'];
const pos=(n:number)=>[10+n%5*20,10+Math.floor(n/5)*20];
function Rings({r,seal}:Props){
 const [moves,set]=useState<number[]>([]);
 const drag=useRef<{angle:number;ring:number}|null>(null);
 function pointer(e:React.PointerEvent<SVGSVGElement>){
   const rect=e.currentTarget.getBoundingClientRect();
   const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
   const radius=Math.hypot(x,y)*300/rect.width;
   return {angle:Math.atan2(y,x),ring:radius>138||radius<20?0:radius>=98?1:radius>=60?2:3};
 }
 const g=tune(r,moves),p=progress(r);
 const spin=(a:number)=>{if(moves.length<4){set([...moves,a]);soundEngine.playSfx('UI_TagSwitch_clk')}};
 return <div className="river-layout">
  <div className="astrolabe">
  <div className="seal-targets">{(['blade','lotus'] as const).map(k=><span key={k}>{w[k]}<b>{g[k].map((x,i)=><i key={i} className={x===g.v[i]?'hit':''}>{marks[x]}</i>)}</b></span>)}</div>
  <svg viewBox="-150 -150 300 300" aria-label={w.now}
    onPointerDown={e=>{drag.current=pointer(e);e.currentTarget.setPointerCapture(e.pointerId)}}
    onPointerCancel={()=>{drag.current=null}}
    onPointerUp={e=>{
      const start=drag.current;drag.current=null;
      if(!start?.ring)return;
      const delta=pointer(e).angle-start.angle;
      const diff=Math.atan2(Math.sin(delta),Math.cos(delta));
      if(Math.abs(diff)>.24)spin(diff>0?-start.ring:start.ring);
    }}>
    {g.v.map((v,i)=><g key={i}>
      <circle r={117-i*38} fill="none" stroke={['#245458','#533e37','#284749'][i]} strokeWidth="35"/>
      <circle r={135-i*38} fill="none" stroke="#c69a62" strokeWidth="1"/>
      <g className="ring-spin" style={{transform:'rotate('+(-60*(g.start[i]+moves.reduce((acc,a)=>{const index=Math.abs(a)-1;return acc+Math.sign(a)*(index===i?1:(index+1)%3===i?(index===2?2:-1):0)},0)))+'deg)'}}>
      {marks.map((symbol,j)=><g key={j} transform={'rotate('+j*60+')'}><text y={-110+i*38} textAnchor="middle" fontSize="22" fill={j!==v?'#d1c5a9':'#ffe4a2'}>{symbol}</text><path d={'M-15 '+(-130+i*38)+'h30'} stroke={j!==v?'#957d55':'#ffe398'}/></g>)}</g>
    </g>)}
    <path d="M-17 -137H17L13 -23H-13Z" stroke="#ffdf83" fill="#ffdc7019"/><path d="M-8 -149H8L0 -137Z" fill="#ffd980"/>
    <circle r="19" fill="#9d492f" stroke="#ffd889"/><text y="6" textAnchor="middle" fill="#ffe3b1" fontSize="16">{4-moves.length}</text>
  </svg>
  <small>{w.drag}</small>
  {w.rings.map((s,i)=><div key={s} className="dial">
   <button disabled={moves.length>=4} aria-label={s+' '+w.left} onClick={()=>spin(-i-1)}>↶</button>
   <span>{s}<small>{w.link[i]}</small></span>
   <button disabled={moves.length>=4} aria-label={s+' '+w.right} onClick={()=>spin(i+1)}>↷</button>
  </div>)}</div>
  <div><p>{w.ring}</p>
    {(['blade','lotus'] as const).map(k=><div key={k} className={'seal-card '+(g.gift===k?'match':'')}>
      <b>{w[k]}</b><div>{g[k].map((x,i)=><i className={x===g.v[i]?'hit':''} key={i}>{marks[x]}</i>)}</div>
      <small>{w[k+'Hint' as 'bladeHint'|'lotusHint']}</small>
    </div>)}
    <div className="river-tools"><button disabled={!moves.length} onClick={()=>set(moves.slice(0,-1))}>{w.undo}</button><button onClick={()=>set([])}>{w.reset}</button></div>
    <p aria-live="polite">{p.gift?w.locked:p.shards<2?w.need:g.gift?w.match+' · '+w[g.gift]:moves.length===4?w.limit:w.steps+' · '+(4-moves.length)}</p>
    <button className="river-gold" data-testid="cast-seal" disabled={!g.gift||!!p.gift||p.shards<2} onClick={()=>{seal(ticket(r),moves);document.querySelector('dialog.river')?.scrollTo(0,0)}}>{w.use}</button>
  </div>
 </div>
}
function Crossing({r,land}:Props){
 const [steps,set]=useState<Stroke[]>([]),[anchor,toggle]=useState(false);
 const [hover,preview]=useState(-1);
 const [oath,vow]=useState(false);
 const m=chart(r,oath),b=replay(m,steps)!,p=progress(r),a=loot(b);
 const go=(n:number)=>{
  const action={to:n,anchor};
  if(!row(m,b,action))return;
  set([...steps,action]);toggle(false);preview(-1);soundEngine.playSfx('UI_TagSwitch_clk');
 };
 const prediction=row(m,b,{to:hover,anchor});
 const name=(i:number)=>i===4?'dock':m.rocks.includes(i)?'rock':m.people.includes(i)&&!b.rescued.includes(i)?'lamp':m.relics.includes(i)&&!b.cargo.includes(i)?'ore':'';
 const goal=docked(b)&&(!oath||a.rescued===3);
 return <div className="river-layout">
  <div>
   {!p.oath?<button className="oath" aria-pressed={oath} disabled={!!steps.length} onClick={()=>{vow(!oath);toggle(false);preview(-1)}}>{oath?w.regular:w.oath}</button>:<small>{w.oathWon}</small>}
   {oath&&<small>{w.oathRule}</small>}
   <div className="boat-stats"><span>{w.hull} <b>{'◆'.repeat(b.hull)}{'◇'.repeat((oath?1:3)-b.hull)}</b></span><span>{w.turns} <b>{m.limit-b.turn}</b></span><span>{w.score} <b>{a.score}</b></span></div>
   <div className="river-grid" role="group" aria-label={w.harbor} onKeyDown={e=>{
     const d=({ArrowLeft:-1,ArrowRight:1,ArrowDown:5,ArrowUp:-5} as Record<string,number>)[e.key];
     if(d){e.preventDefault();go(b.at+d)}
   }} onMouseLeave={()=>preview(-1)}>
    <svg className="wake" viewBox="0 0 100 100"><polyline points={b.trail.map(n=>pos(n).join(',')).join(' ')} stroke="#ffe79a" strokeWidth="1" fill="none" strokeDasharray="1.4 1.4"/></svg>
    {Array.from({length:25},(_,i)=>{
     const k=name(i),unsafe=storm(m,b.turn,i),upcoming=storm(m,b.turn+1,i);
     const target=row(m,b,{to:i,anchor});
     const arrow=({1:'→','-1':'←',5:'↓','-5':'↑'} as Record<number,string>)[m.currents[i]];
     const label=k==='lamp'?w.passenger:k==='ore'?w.shard:k==='rock'?w.rock:k==='dock'?w.dock:w.water;
     return <button key={i} data-water={i} aria-label={[label,i+1,arrow,unsafe?w.danger:'',upcoming?w.next:'',target&&target.hull<b.hull?w.loss:''].join(' ')}
       className={[unsafe?'storm':'',upcoming?'soon':'',prediction?.at===i?'landing':'',target?'allowed':''].join(' ')}
       aria-disabled={!target} onPointerEnter={()=>preview(i)} onFocus={()=>preview(i)} onClick={()=>go(i)}>
       {k&&<Icon name={k}/>} {arrow&&<span className="flow-arrow">{arrow}</span>}
       {target&&target.hull<b.hull&&<em>−1</em>}
     </button>
    })}
    <div className="skiff" style={{left:pos(b.at)[0]+'%',top:pos(b.at)[1]+'%'}}><Icon name="boat"/></div>
   </div>
   <div className="river-tools"><button aria-pressed={anchor} disabled={!b.anchors} onClick={()=>toggle(!anchor)}>{anchor?w.anchored:w.anchor} ×{b.anchors}</button>
    <button disabled={!steps.length} onClick={()=>{set(steps.slice(0,-1));toggle(false)}}>{w.undo}</button>
    <button onClick={()=>{set([]);toggle(false)}}>{w.reset}</button></div>
   <small aria-live="polite">{!b.hull?w.dead:goal?w.ready:b.turn===m.limit?w.late:prediction?w.tip+' · '+(prediction.at+1)+' · '+(prediction.hull<b.hull?w.loss:w.safe):b.at===4?w.empty:w.hint}</small>
  </div>
  <div className="river-story">
   <p className="story-prose">{oath?w.story:w.intro[Math.min(3,Math.ceil(p.saved/2))]}</p>
   <div className="river-key"><span><Icon name="lamp"/>{w.passenger} {a.rescued}/3</span><span><Icon name="ore"/>{w.shard} {a.shards}/2</span><span><Icon name="dock"/>{w.dock}</span><span><i/>{w.danger} · {w.next}</span></div>
   <p>{oath?w.oathRule:w.goal}</p>
   <details open={p.voyages===0}><summary>{w.help}</summary>{w.rules.map(s=><small key={s}>{s}</small>)}</details>
   <p>{w.rep} +{a.rep} · {w.fear} −{a.relief}</p>
   <button className="river-gold" data-testid="land" disabled={!goal||!enoughTime(r,1)} onClick={()=>{land(ticket(r),steps,oath);document.querySelector('dialog.river')?.scrollTo(0,0)}}>{w.bank}</button>
   {!enoughTime(r,1)&&<small>{w.unavailable}</small>}
  </div>
 </div>
}
export function River(props:Props){
 const dialog=useRef<HTMLDialogElement>(null);
 const [forge,tab]=useState(false);
 const r=props.r,p=progress(r);
 return <>
 <button className="river-open" data-testid="river" onClick={()=>dialog.current?.showModal()}><Icon name="lamp"/><span>{w.title}<small>{p.gift?w.held+' · '+(p.gift==='both'?'Kiếm Sen':w[p.gift]):w.subtitle}</small></span><i>›</i></button>
 <dialog ref={dialog} className="river" aria-label={w.title}>
  <header><h2>{w.title}</h2><button onClick={()=>dialog.current?.close()} aria-label={w.close}>×</button></header>
  <div className="river-tabs"><button aria-pressed={!forge} onClick={()=>tab(false)}>{w.harbor}</button><button aria-pressed={forge} onClick={()=>tab(true)}>{w.forge} · {p.shards}/2</button></div>
  <small>{w.sail} {p.voyages+1}　{w.saved} {p.saved}　{w.best} {p.best}</small>
  {p.last&&<div className="river-note" role="status">{p.last}</div>}
  {p.saved>=6&&<small>{w.finish}</small>}
  <div key={ticket(r)}><div hidden={forge}><Crossing {...props}/></div><div hidden={!forge}><Rings {...props}/></div></div>
 </dialog></>
}
