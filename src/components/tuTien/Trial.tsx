import words from '../../../public/story/text/Trial.json';
import {useState,useRef} from 'react';
import beatWords from '../../../public/story/text/Duel.json';
import {soundEngine} from '../../audio/soundEngine';
import type {PlayerRun} from '../../tuTien/types';
import {gates,manuals} from '../../tuTien/lineage';
import {forecast} from '../../tuTien/balance';
import {ordeal,judge,type Ritual} from '../../tuTien/ritual';
import {REALM_NAMES} from '../../tuTien/data';

export function Trial({run,finish}:{run:PlayerRun;finish:(a:Ritual)=>void}){
 const [hits,record]=useState<boolean[]|null>(null);
 const needle=useRef<HTMLSpanElement>(null);
 const [step,go]=useState(0);
 const [confirmed,confirm]=useState('');
 const [a,set]=useState<Ritual>({ward:false,flow:0,marks:[],face:false,shields:[0,0,0]});
 const t=ordeal(run);
 const result=step===4?judge(run,a):null;
 const plan=result?forecast(run,result.score,result.shield):null;
 const riskKey=JSON.stringify([a,run.rngState,plan?.death,plan?.regress,plan?.win]);
 const caution=plan && (plan.death>0 || (plan.regress>=35 && run.stage>=6)) && confirmed!==riskKey;
 const left=t.budget-a.shields.reduce((x,y)=>x+y,0);
 const target=run.stage===9?words.t001:Object.values(REALM_NAMES)[run.stage];
 const advance=(patch:Partial<Ritual>)=>{set({...a,...patch});go(step+1)};
 return <section className="lineage ritual">
   <small>{run.pathId?manuals[run.pathId][0]:words.t002} · {target}</small>
   <h3>{gates[run.stage]}</h3>
   <div className="steps">{[words.t003,words.t004,words.t005,words.t006,words.t007].map((s,i)=><span key={s} aria-current={i===step?'step':undefined}>{s}</span>)}</div>
   {step===0&&<>
     <p>{words.t008}{run.practiceBonus??0}{words.t009}</p>
     <p>{words.t010}{run.stage===9?words.t011:''}</p>
     <button disabled={run.linhThach<t.price} onClick={()=>advance({ward:true})}>{words.t012} {t.price} {words.t013}</button>
     <button onClick={()=>advance({ward:false})}>{words.t014}</button>
   </>}
   {step===1&&<>
     {!hits&&!a.flow&&!document.documentElement.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&<>
       <p>{beatWords.timingDesc}</p>
       <button data-testid="rhythm" onClick={()=>record([])}>{beatWords.timing}</button>
       <h4>{beatWords.manual}</h4>
     </>}
     {hits&&hits.length<3&&<div className="breath-test">
       <p>{beatWords.rhythm} {hits.length+1}/3 · {hits.map(v=>v?'◆':'×').join(' ')}</p>
       <div className="pulse-track"><i style={{left:(22+((t.pressure*7+hits.length*37)%56)-10)+'%'}}/>
         <span key={hits.length} ref={needle} style={{animationDuration:(1.35-.18*hits.length)+'s'}}/></div>
       <button data-testid="beat" onClick={()=>{
         const n=needle.current;if(!n)return;
         const box=n.getBoundingClientRect(),zone=n.previousElementSibling!.getBoundingClientRect();
         const x=box.left+box.width/2;
         const ok=x>=zone.left&&x<=zone.right;
         soundEngine.playSfx(ok?'UI_TagSwitch_clk':'UI_Cancel_clk');
         const next=[...hits,ok];record(next);
         if(next.length===3)set({...a,flow:t.pressure,rhythm:next.filter(Boolean).length});
       }}>{beatWords.beat}</button>
     </div>}
     {a.rhythm!==undefined&&<p>{hits?.map(v=>v?'◆':'×').join(' ')} · {a.rhythm===3?beatWords.pulseWin:a.rhythm===0?beatWords.pulseFail:beatWords.hit+' '+a.rhythm+'/3'}</p>}
     {!hits&&<>
     <p>{words.t015} {t.pressure}{words.t016}</p>
     <meter min={0} max={14} value={a.flow}/><strong> {a.flow} / {t.pressure}</strong>
     <div>{[2,3].map(n=><button key={n} disabled={a.flow>=t.pressure} onClick={()=>set({...a,flow:a.flow+n})}>+{n} {words.t017}</button>)}</div>
     </>}
     {(!hits||hits.length===3)&&<>
     <p>{words.t018}</p><strong>{t.order.map(i=>t.tiles[i]).join(' → ')}</strong>
     <div><button onClick={()=>advance({})}>{words.t019}</button></div></>}
   </>}
   {step===2&&<>
     <p>{words.t020} {a.marks.length+1}/{t.order.length} · {a.marks.map(i=>t.tiles[i]).join(' → ')}</p>
     <div className="tokens">{t.tiles.map((s,i)=><button key={s} onClick={()=>{
       const marks=[...a.marks,i];set({...a,marks});if(marks.length===t.order.length)go(3)
     }}>{s}</button>)}</div>
   </>}
   {step===3&&<>
     <p>{t.memory}</p><p>{words.t021} {t.fear}/100</p>
     <button disabled={run.spirit<10} onClick={()=>advance({face:true})}>{words.t022}</button>
     <button onClick={()=>advance({face:false})}>{words.t023}</button>
   </>}
   {step===4&&<>
     <p>{words.t024} {left} {words.t025}</p>
     {t.waves.map((n,i)=><div className="wave" key={i}>{words.t026} {n}
       <button aria-label={words.t027+(i+1)} disabled={!a.shields[i]} onClick={()=>set({...a,shields:a.shields.map((x,j)=>x-Number(i===j))})}>−</button>
       <strong>{a.shields[i]}</strong>
       <button aria-label={words.t028+(i+1)} disabled={!left||a.shields[i]>=3} onClick={()=>set({...a,shields:a.shields.map((x,j)=>x+Number(i===j))})}>+</button>
       {a.shields[i]>=n?words.t029:words.t030}</div>)}
     {plan&&result&&<div className="forecast" aria-live="polite">
       <strong>{words.t031} {plan.win}%</strong>
       <span>{words.t032} {result.corrected}/{t.order.length} {words.t033} {result.shield}{words.t034} {result.score>0?'+':''}{result.score}</span>
       <span>{words.t035} {plan.base} {words.t036} {run.practiceBonus??0} {words.t037} {plan.support} {words.t038} {plan.retry}</span>
       <span>{words.t039} {plan.mod>=0?'+':''}{plan.mod} {words.t040} {plan.dc}{words.t041}</span>
       {plan.regress>0&&<b>{words.t042} {plan.regress}%</b>}
       {run.stage===9&&<b>{words.t043} {plan.death}{words.t044}</b>}
     </div>}
     {!plan&&<p>{words.t045}</p>}
     {plan && !caution && (plan.death>0||plan.regress>=35) && <p role="alert">{words.t046} {plan.death?words.t047:words.t048}{words.t049}</p>}
     <button disabled={!plan} onClick={()=>caution?confirm(riskKey):finish(a)}>{caution?words.t050:confirmed===riskKey?words.t051:words.t052} · {a.ward?t.price:0} {words.t053}</button>
   </>}
 </section>
}
