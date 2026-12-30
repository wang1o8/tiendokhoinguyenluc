import {useState} from 'react';
import type {PlayerRun} from '../../tuTien/types';
import {order,seal,technique,type Trade} from '../../tuTien/workshop';
import w from '../../../public/story/text/Workshop.json';
import {Crest} from './Crest';
import './workshop.css';

export function Workshop({r,job,spar}:{r:PlayerRun;job:(i:Trade,upgrade:boolean)=>void;spar:()=>void}){
  const [i,pick]=useState<Trade>(0);
  const a=order(r,i),art=technique(r);
  return <section className="craft-hall">
    <header><b>{w.title}</b><span>◆ {r.linhThach}</span></header>
    <div className="craft-tabs">{([0,1,2] as const).map(k=>
      <button key={k} aria-pressed={i===k} onClick={()=>pick(k)}>{w.jobs[k]}</button>)}</div>
    <div className="craft-rank">{w.ranks[a.grade]} · {w.level} {r.workshop?.xp[i]??0}/6
      <div>{Array.from({length:6},(_,n)=><i key={n} data-lit={n<(r.workshop?.xp[i]??0)}/>)}</div>
    </div>
    <p>{w.effects[i]}</p>
    {i!==2&&<div className="craft-target">
      {a.target&&<b>{a.target.name} · {w.tier} {a.tier}/3</b>}
      {a.reason?<div>{a.reason}</div>:<button data-testid="upgrade" disabled={!a.canImprove} onClick={()=>job(i,true)}>{w.upgrade[i]} · −{a.cost} ◆ · {w.season}</button>}
    </div>}
    {(r.workshop?.xp[i]??0)<6&&<>
      <p>{w.orders[i][r.workshop?.xp[i]??0]}</p>
      <button data-testid="job" disabled={!a.available} onClick={()=>job(i,false)}>{w.work} · +{a.pay} ◆ · {w.season}</button>
    </>}
    {a.grade===3&&<p>{w.orders[i][6]}</p>}
    <details><summary>{w.arena} · {art?.name??w.skill}</summary>
      {r.pathId&&art?<><p>{art.desc}</p><small>{w.duelHint}</small>
      <button data-testid="spar" disabled={!a.available} onClick={spar}>{w.duel} · {r.flags.includes(seal(r))?w.won:'+'+r.stage*15+' ◆'}</button></>:<p>{w.unlock}</p>}
    </details>
  </section>
}

export function CombatArt({r,attack}:{r:PlayerRun;attack:()=>void}){
  const a=technique(r),c=r.activeCombat;
  if(!a||!c||!r.pathId)return null;
  return <button className="combat-art" data-testid="technique" disabled={!!a.reason} onClick={attack}>
    <Crest path={r.pathId}/><span><b>{a.name} · ×{Number(a.power.toFixed(2))}</b>
    <small>{a.desc}</small><small>{a.reason||w.once}
    {!!c.ward&&' · '+w.seal+' '+c.ward}
    {!!c.venom&&' · '+w.venom+' '+c.venom}</small></span>
  </button>
}
