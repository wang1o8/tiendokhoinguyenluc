import words from '../../../public/story/text/LineageUI.json';
import {Crest} from './Crest';
import {arts,artBlock,tales,chapters,nextChapter,afterword} from '../../tuTien/dao';
import {initiation,reqMet} from '../../tuTien/engine';
import {exercise} from '../../tuTien/practice';
import { useState } from 'react';
import { CULTIVATION_PATHS, type PlayerRun, type CultivationPathId } from '../../tuTien/types';
import { manuals, lesson } from '../../tuTien/lineage';
import { REALM_NAMES } from '../../tuTien/data';

export function Lineage({run,choose,practice,pursue,perform}:{pursue:()=>void;perform:()=>void;run:PlayerRun;choose:(id:CultivationPathId,choice?:number)=>void;practice:(a:number[])=>void}) {
  const [id,select] = useState<CultivationPathId>();
  const [choice,pick]=useState<number>();
  const first=id?initiation(id):undefined;
  const memory=first&&!run.doneEvents.includes(first.id)?first:undefined;
  const [moves,set] = useState<number[]>([]);
  const [open,toggle] = useState(false);
  if (!run.pathId) return <section className="lineage">
    <h3>{words.t001}</h3>
    <p>{words.t002}</p>
    <div className="tm-grid-2">{CULTIVATION_PATHS.map(p=><button className="tm-btn" key={p.id} aria-pressed={id===p.id} onClick={()=>{select(p.id);pick(undefined)}}><Crest path={p.id}/>{p.name}</button>)}</div>
    {id && <><p>{manuals[id][1]} {CULTIVATION_PATHS.find(p=>p.id===id)?.desc}</p>
      {memory && <div className="recollection">
        <small>{words.t003}</small><h3>{memory.title}</h3><p>{memory.text}</p>
        {memory.choices.map((option,i)=><button key={i} className="tm-btn"
          disabled={option.req?.some(req=>!reqMet({...run,pathId:id},req))}
          aria-pressed={i===choice} onClick={()=>pick(i)}>{option.text} {option.subText}</button>)}
        <p>{words.t004}</p>
      </div>}
      <button disabled={!!memory && choice===undefined} className="tm-btn tm-btn-gold" onClick={()=>choose(id,choice)}>{words.t005} {manuals[id][0]}</button></>}
    <p>{words.t006}</p>
  </section>;
  const t=lesson(run),task=exercise(run,moves);
  const next=nextChapter(run),story=tales[run.pathId],art=arts[run.pathId];
  const ready=next>=0&&run.stage>=chapters[next];
  const block=artBlock(run);
  return <section className={'lineage '+run.pathId} style={{borderColor:t.color}}>
    <button className="lineage-open" style={{color:t.color}} aria-expanded={open} onClick={()=>toggle(!open)}><Crest path={run.pathId} progress={run.tuVi/run.tuViMax}/><span>{t.name} · {REALM_NAMES[run.stage]}</span><small>{words.t007} {run.insight??0}/4</small> {run.practiceBonus ? '✦ +3' : open ? '−' : '+'}</button>
    {ready && <button className="dao-call" onClick={pursue}>{words.t008} {next+1} · {story.name} <span>{words.t009}</span></button>}
    {open && <div className="dao-parts">
      <div className="dao-road">
        <b>{story.name}</b>
        <div>{chapters.map((stage,i)=><span key={stage} aria-current={i===next?'step':undefined}>{next<0||next>i?'✓ ':''}{REALM_NAMES[stage]}</span>)}</div>
        {next<0&&<p>{afterword(run)}</p>}
        {run.flags.includes('dao_guard')&&<small>{words.t010}</small>}
        {run.flags.includes('dao_solitude')&&<small>{words.t011}</small>}
        {run.flags.includes('dao_share')&&<small>{words.t012}</small>}
        {run.flags.includes('dao_bind')&&<small>{words.t013}</small>}
      </div>
      <div className="dao-art">
        <b>{art[0]} · {run.insight??0}{words.t014}</b>
        <p>{art[1]}</p>
        <button className="tm-btn" disabled={!!block} onClick={perform}>{block||words.t015}</button>
      </div>
    </div>}
    {open && (run.practiceBonus ? <p>{words.t016}</p> : <>
      <p className="lesson-help">{task.help} {words.t017}</p>
      <div className="practice-state" aria-live="polite">
        {run.pathId==='ngu_thu_tu'&&<img className="companion" src="/assets/pets/8144.webp" alt=""/>}
        {run.pathId==='quy_tu'?<div className="lamps">{task.state.split('　').map((s,i)=><span key={i} className={s==='◉'?'lit':''} aria-label={s==='◉'?words.t018:words.t019}><Crest path="quy_tu"/>{s}</span>)}</div>:task.state}
        {run.pathId==='dan_phu_tu'&&<div className="kiln"><i style={{width:Math.min(100,Number.parseInt(task.state))+'%'}}/><b style={{left:parseInt(task.state.split('/')[1])+'%'}}/></div>}
        {run.pathId==='kiem_tu'&&<div className="sword-steps">{t.order.map((n,i)=><span key={i} className={i<moves.length?(moves[i]===n?'good':'bad'):''}>{t.tiles[n]} {i<moves.length?(moves[i]===n?'✓':words.t020):''}</span>)}</div>}
      </div>
      <div className="tokens">{task.keys.map((key,i)=><button key={key} disabled={run.spirit<3} onClick={()=>{
        const next=[...moves,i];
        if(exercise(run,next).done){practice(next);set([])}else set(next);
      }}>{key}</button>)}</div>
      <p>{run.spirit<3?words.t021:moves.map(i=>task.keys[i]).join(' → ') || words.t022}</p>
      <button className="tm-btn" onClick={()=>set([])}>{words.t023}</button>
    </>)}
  </section>
}


