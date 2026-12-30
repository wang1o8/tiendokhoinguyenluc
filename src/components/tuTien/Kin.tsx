import {FamilyNotes} from './Leads'
import {FamilyTree} from './Illustration';
import {useState} from 'react';
import {companion,epilogues,friends,heir,meeting,offer,sectRank,trust,type Deed} from '../../tuTien/kin';
import {place} from '../../tuTien/world';
import {ENDINGS} from '../../tuTien/data';
import type {PlayerRun,MetaProgress} from '../../tuTien/types';
import w from '../../../public/story/text/Kin.json';
import './kin.css';

export function LegacyChoice({meta,value,choose}:{meta:MetaProgress;value:boolean;choose:(v:boolean)=>void}){
  const last=meta.chronicle?.lives.at(-1);
  if(!last)return null;
  const child=heir(meta);
  return <section className="kin"><h3>{w.choose} · {last.name}</h3>
    <button aria-pressed={!value} onClick={()=>choose(false)}>{w.stranger}</button>
    {child&&<button data-testid="heir" aria-pressed={value} onClick={()=>choose(true)}>{w.heir} · {child.name}</button>}
    <p>{value?w.kinHint:w.outHint}</p></section>
}
export function Afterlife({r}:{r:PlayerRun}){
  const notes=epilogues(r);
  return notes.length?<div className="kin-after"><b>{w.after}</b>{notes.map(n=><p className="story-prose" key={n}>{w.epilogues[n]}</p>)}</div>:null;
}
export function KinPanel({r,dispatch,retire}:{r:PlayerRun;dispatch:(d:Deed)=>void;retire:()=>void}){
  const [tab,select]=useState(0);
  const [who,pick]=useState<0|1|2>(0);
  const k=r.kin,h=k?.history,points=trust(r,who);
  const button=(d:Deed)=>{
    const a=offer(r,d);
    return <button data-testid={'kin-'+d.kind} disabled={!a.enabled} onClick={()=>dispatch(d)}>
      {a.label} · {a.time} {w.season}{a.cost>0&&' · '+a.cost+' ◆'}{a.credit>0&&' · '+a.credit+' '+w.credit}</button>
  };
  return <section className="kin" data-testid="kin">
    <div className="kin-tabs">{[w.title,w.line,w.home].map((title,i)=><button data-testid={'kin-tab-'+i} key={i} onClick={()=>select(i)} aria-pressed={tab===i}>{title}</button>)}</div>
    {tab===0&&<>
      <div className="kin-people">{friends.map(i=><button key={i} aria-pressed={i===who} onClick={()=>pick(i)}><b>{w.names[i]}</b><small>{trust(r,i)}/3</small></button>)}</div>
      <h3>{companion(r,who)} · {w.roles[who]}</h3>
      <small>{who===2?(r.sectId?w.roles[2]:w.sectOnly+' '+w.names[who]):w.meet+' '+place(meeting(who)).name} · {w.trust} {points}/3</small>
      <p className="story-prose">{w.people[who][Math.min(2,points)]}</p>
      {points<3?button({kind:'visit',i:who}):<>
        <b>{w.ready} · {w.benefits[who]}</b>
        {k?.partner===undefined&&<div>{button({kind:'marry',i:who})}<small>{w.locked}</small></div>}
      </>}
    </>}
    {tab===1&&<>
      <FamilyNotes r={r}/>
          <FamilyTree r={r}/>
      {h?.lives.map((l,i)=><div className="kin-row" key={i}><small>{w.year} {l.year} · {ENDINGS.find(e=>e.id===l.ending)?.title}</small>
        <h3>{l.name} · {l.age} {w.age}{l.partner&&' × '+l.partner}</h3>
        {l.parent!==undefined&&<small>{w.successor} {h.lives[l.parent]?.name}</small>}
        {l.child&&<p>↳ {l.child.name} · {w.born} {l.child.birth}</p>}
      </div>)}
      {!h?.lives.length&&<p>{w.empty}</p>}
      <div className="kin-row"><small>{w.year} {r.year} · {k?.parent!==undefined?w.successor+' '+h?.lives[k.parent].name:w.stranger}</small>
      <h3>{r.name} · {r.age} {w.age}</h3>
      {k?.partner!==undefined&&<p>{w.vow} · {companion(r,k.partner)}</p>}
      {k?.child?<p>↳ {w.child} · {k.child.name} · {r.year-k.child.birth>=70?w.dead:r.year-k.child.birth+' '+w.age}</p>:<><p>{w.family}</p>{button({kind:'adopt'})}</>}</div>
      <button data-testid="kin-retire" onClick={()=>window.confirm(w.confirm)&&retire()}>{w.rest}</button>
    </>}
    {tab===2&&<>
      <h3>{w.home} · {place(k?.house??r.locationId).name}</h3>
      {!k?.house&&<><p>{w.cave}</p>{button({kind:'build'})}</>}
      {h?.lives.map((l,i)=>l.house&&<div key={i} className="kin-row"><b>{l.name} · {w.return} {place(l.house).name}</b>
        {h.used.includes(i)?<p>{w.paid}</p>:<><p>{k?.parent===i?w.closeReward:w.farReward}</p>{button({kind:'claim',i})}<p>{w.schoolReward}</p>{button({kind:'donate',i})}</>}
      </div>)}
    </>}
    {r.sectId&&<details><summary>{w.rank} · {w.sect[sectRank(r)]} · {r.contribution} {w.credit}</summary>
      <small>{w.elders}</small>{sectRank(r)<3&&button({kind:'promote'})}<p>{w.leave}</p></details>}
  </section>
}
