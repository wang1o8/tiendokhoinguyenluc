import words from '../../../public/story/text/Roadmap.json';
import {useRef} from 'react';
import {REALM_NAMES,REALM_LIFESPAN,REALM_MAX_SUB} from '../../tuTien/data';
import {gates,powers} from '../../tuTien/lineage';
import type {PlayerRun,RealmStageId,BottomTabId} from '../../tuTien/types';

const icons:Record<BottomTabId,string>={
 journal:'M5 3h14v15H5a2 2 0 0 0 0 4h14M3 20V5a2 2 0 0 1 2-2M8 7h8M8 11h5',
 bag:'M7 3h10l-2 5q10 13-3 13T9 8ZM7 8h10M9 14h6M12 11v6',
 skills:'M12 6Q6 2 2 4v15q5-2 10 1 5-3 10-1V4q-4-2-10 2v14M5 8h4M5 12h4M15 8h4M15 12h4',
 artifacts:'M12 2 9 6v10h6V6ZM6 16h12M12 16v6M10 22h4M12 7v6',
 sect:'M2 9q7-2 10-7 3 5 10 7H2ZM5 10v11M19 10v11M3 21h18M9 21v-7h6v7M12 3v-2',
 reputation:'M12 3v18M5 6h14M8 21h8M5 6l-4 9h8ZM19 6l-4 9h8ZM1 15q4 6 8 0M15 15q4 6 8 0',
 world:'M2 19l6-11 4 6 4-10 6 15ZM8 8l2 4M16 4l-2 5 2 2 2-2M4 4h3'
};
export function NavGlyph({id}:{id:BottomTabId}){
 return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"><path d={icons[id]}/></svg>
}
export function Roadmap({run}:{run:PlayerRun}){
 const ref=useRef<HTMLDialogElement>(null);
 return <>
 <button className="realm-trigger" onClick={()=>ref.current?.showModal()}>{words.t001} {run.subLayer}/{REALM_MAX_SUB[run.stage]} <span>›</span></button>
 <dialog ref={ref} className="realm-map" aria-label={words.t002}>
  <div><button className="tm-btn" onClick={()=>ref.current?.close()}>{words.t003}</button><h2>{words.t004}</h2></div>
  <p>{words.t005} {run.age} / {run.maxAge} {words.t006} {run.maxAge-run.age} {words.t007}</p>
  <p>{words.t008} {run.tuVi}/{run.tuViMax} · {run.subLayer===REALM_MAX_SUB[run.stage]?gates[run.stage]:words.t009}</p>
  {Object.keys(REALM_NAMES).map(k=>{
   const id=Number(k) as RealmStageId;
   return <section key={id} aria-current={id===run.stage?'step':undefined}>
     <b>{id<run.stage?'✓':id} · {REALM_NAMES[id]} {id===run.stage?words.t010:''}</b>
     <small>{REALM_MAX_SUB[id]} {words.t011} {REALM_LIFESPAN[id]} {words.t012}</small>
     <span>{powers[id]?.name??words.t013} {powers[id]?.effect}</span>
   </section>
  })}
 </dialog></>
}
