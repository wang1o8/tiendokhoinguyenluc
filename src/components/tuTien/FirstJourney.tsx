import {useRef,useState} from 'react';
import w from '../../../public/story/text/FirstJourney.json';
import {rootMatches} from '../../tuTien/engine';
import {CULTIVATION_PATHS} from '../../tuTien/types';
import type {PlayerRun} from '../../tuTien/types';
import {BACKGROUNDS,TALENTS} from '../../tuTien/data';
import {flowResult,flowStart} from '../../tuTien/flow';
import {retreat} from '../../tuTien/balance';

const positions=w.elements.map((_,i)=>{
  const a=i*2*Math.PI/5-Math.PI/2;
  return [50+38*Math.cos(a),50+38*Math.sin(a)];
});
export function Compass({root,picks,choose}:{root?:string;picks?:number[];choose?:(i:number)=>void}){
  const lines=(seq:number[])=>seq.map(i=>positions[i].join(',')).join(' ');
  return <div className="qi-ring">
    <svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#e6c482" strokeWidth=".45">
      <circle cx="50" cy="50" r="47" strokeDasharray=".45 1.25" strokeWidth="2"/>
      <circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="24"/>
      <polygon points={lines([0,2,4,1,3])} opacity=".55"/>
      {picks && <polyline points={lines(picks)} stroke="#a5eed2" strokeWidth="1.4"/>}
    </svg>
    <b>{picks?picks.length+'/5':w.sigil}</b>
    {w.elements.map((name,i)=>{
      const selected=picks?picks.includes(i):root?.includes(name);
      const style={left:positions[i][0]+'%',top:positions[i][1]+'%'};
      return choose?<button type="button" key={name} disabled={selected} style={style} onClick={()=>choose(i)}>{name}</button>:
        <span key={name} className={selected?'lit':''} style={style}>{name}</span>;
    })}
  </div>
}
export function Flow({run,submit}:{run:PlayerRun;submit:(p:number[])=>void}){
  const [picks,set]=useState<number[]>([]);
  const result=flowResult(run,picks);
  const rest=retreat(run,1);
  const expired=Math.floor((run.seasonIdx+1)/4)>=run.maxAge-run.age;
  return <details className="qi-box"><summary>{w.flow} · {w.cost}</summary>
    <div className="qi-body"><Compass picks={picks} choose={i=>set([...picks,i])}/>
      <div><strong>{w.start} {w.elements[flowStart(run)]}</strong>
        <p>{w.flowIntro}</p><p>{w.calm} · {run.gauges?.tam_ma??0}/100</p><small>{w.cycle}<br/>{w.opposite}<br/>{w.warning}</small>
        <p aria-live="polite">{picks.map(i=>w.elements[i]).join(' → ')||'—'}</p>
        <p>{result && <>{result.calming?w.calm+' −'+result.relief:result.hits===5?w.correct:result.hits<2?w.wrong:w.plain} · +{result.gain} {w.units}</>}</p>
        <button className="tm-btn" disabled={!picks.length} onClick={()=>set(picks.slice(0,-1))}>{w.undo}</button>{' '}
        <button className="tm-btn tm-btn-gold" disabled={!result||expired||!rest.gain} onClick={()=>submit(picks)}>{w.confirm}</button>
      </div></div>
  </details>
}
export function Resonance({name}:{name:string}){
  const paths=CULTIVATION_PATHS.filter(p=>rootMatches(name,p.id));
  return <div className="resonance"><strong>{w.affinity} · </strong>{paths.map(p=>p.name).join(', ')||w.none}
    {paths.length>0 && <small>{w.affinityDesc}</small>}</div>
}

export function Profile({run}:{run:PlayerRun}){
  const ref=useRef<HTMLDialogElement>(null);
  const bg=BACKGROUNDS.find(b=>b.id===run.backgroundId);
  const ts=TALENTS.filter(t=>run.talentIds.includes(t.id));
  const rest=retreat(run,1);
  return <><button className="qi-profile" onClick={()=>ref.current?.showModal()} aria-label={w.title}>
    <span>{run.age} / {run.maxAge} {w.age}</span><span>{w.details} ›</span></button>
    <dialog className="qi-dialog" ref={ref} aria-label={w.title}>
      <form method="dialog"><button aria-label={w.close}>×</button></form>
      <h2>{run.name}</h2><div className="qi-body"><Compass root={run.root?.name}/>
      <div><strong>{run.root?.name}</strong><p>{w.life} · {run.age}/{run.maxAge}</p>
      <p>{w.per} · +{rest.gain}</p><p>{rest.needed?w.remaining+' · '+rest.needed:w.ready}</p></div></div>
      <Resonance name={run.root?.name??''}/>
      <h3>{w.birth} · {bg?.name}</h3><p>{bg?.desc}</p>
      <h3>{w.talents}</h3>{ts.length?ts.map(t=><p key={t.id}><strong>{t.name}</strong> · {t.desc}</p>):w.noTalent}
    </dialog></>
}
