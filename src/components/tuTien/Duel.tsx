import {useState} from 'react';
import type {PlayerRun} from '../../tuTien/types';

import {circuit,field} from '../../tuTien/duel';
import {efficiency} from '../../tuTien/duel';
import {enoughTime} from '../../tuTien/world';
import {soundEngine} from '../../audio/soundEngine';
import w from '../../../public/story/text/Duel.json';
import './duel.css';

export function Warrior({rival=false,robe}:{rival?:boolean;robe:string}){
  return <svg className="fighter" viewBox="0 0 160 160" fill={robe} stroke="#141c25" strokeWidth="2.2" strokeLinejoin="round">
    <ellipse cx="68" cy="147" rx="54" ry="7" fill="#0c18238a" stroke="none"/>
    <path d="M57 85L70 98 39 140 43 147H17L26 133ZM71 86L99 97 95 133 109 144 106 147H82L80 115 55 107" fill="#222731"/>
    <g className="torso">
    <path d="M54 43Q28 64 5 59L32 74 12 99Q40 98 60 75" fill="#14202c"/>
    <path d="M64 26Q41 32 47 53L34 88 57 80 76 42" fill="#14202c"/>
    <path d="M64 36L84 31 85 42 90 46 86 49 84 56 74 54 69 63 58 55Z" fill="#f6d5ad"/>
    <path d="M56 53Q32 28 59 25Q50 7 67 9L74 23Q94 23 92 39L81 34 65 45 64 54" fill="#152131"/>
    <path d="M54 25L74 21M77 41L84 42" stroke="#dab573" strokeWidth="3"/>
    {rival?<path d="M66 44L88 47 84 56 69 54" fill="#332936"/>:<path d="M63 35Q32 44 9 20Q29 57 62 45" fill="#a33625"/>}
    <path d="M54 52L68 61 75 56 86 72 74 88Q72 110 103 127L63 119 53 104 33 130 6 126 43 86 34 65Z"/>
    <path d="M55 54L70 78 76 60M44 91Q29 119 14 125M61 97L84 121" stroke="#f4d897" strokeWidth="3" fill="none"/>
    <path d="M42 81L76 86 75 94 38 89Z" fill="#242b30"/><circle cx="63" cy="88" r="5" fill="#edc36e"/>
    <path d="M48 55Q30 50 29 73L11 93 32 106 53 69" />
    <g className="blade">
      <path d="M67 59L89 70 107 64 109 75 88 88 68 78"/>
      <path d="M76 64L99 64 92 102 69 85Z"/>
      <path d="M101 77L115 58" stroke="#35211b" strokeWidth="6"/>
      <path d={rival?'M110 58L143 10Q151 33 119 63Z':'M110 57L151 4 119 63Z'} fill="#e3fbf5"/>
      <path d="M103 52L126 68" stroke="#ebbf68" strokeWidth="5"/>
      <circle cx="106" cy="69" r="5" fill="#f2c194"/>
    </g></g></svg>
}
export function ArrayTrial({r,submit}:{r:PlayerRun;submit:(steps:number[])=>void}){
 const [moves,set]=useState<number[]>([]);
 const t=circuit(r,moves),f=field(r);
 const next=Array.from({length:16},(_,i)=>circuit(r,[...moves,i]).valid);
 return <section className="array">
   <strong>{w.field} · {f.done}/{f.needed}</strong>
   <p>{w.hint}</p>
   {w.tasks.map((s,i)=><div key={i} className={f.marks[i]?'met':''}>{f.marks[i]?'✓ ':'◇ '}{s}{!i&&' · '+f.count+'/2'}</div>)}
   <p>{w.focus} · {Math.round(efficiency(r)*100)}% · {w.fatigue}</p>
   {f.marks[3]?<b>{w.cleared}</b>:<details><summary>{w.board} · {w.complete}</summary>
   <p>{w.rule}</p><div>{w.steps} {t.left} · {w.pearl} {t.pearls}/2</div>
   <div className="matrix">{next.map((on,i)=>{
     const pearl=i===t.a||i===t.b,fire=t.fire.includes(i),exit=i===t.end;
     return <button key={i} data-cell={i} className={(t.path.includes(i)?'trail ':'')+(exit?'exit':fire?'fire':'')} disabled={!on} onClick={()=>{set([...moves,i]);soundEngine.playSfx('UI_TagSwitch_clk')}} aria-label={(exit?w.exit:pearl?w.pearl:fire?w.fire:w.stone)+' '+(i+1)}>{i===t.last?'◉':t.path.includes(i)?t.path.indexOf(i)+1:exit?'✧':pearl?'◆':fire?'▲':'·'}</button>
   })}</div>
   {!next.some(Boolean)&&!t.won&&<p>{w.warning}</p>}
   <button disabled={!moves.length} onClick={()=>set(moves.slice(0,-1))}>{w.back}</button>
   <button onClick={()=>set([])}>{w.reset}</button>
   <button data-testid="solve" disabled={!t.won||!enoughTime(r,1)} onClick={()=>submit(moves)}>{w.complete}</button>
   <p>{w.reward}</p></details>}
 </section>
}
