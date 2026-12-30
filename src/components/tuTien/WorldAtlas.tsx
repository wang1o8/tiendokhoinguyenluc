import {FieldNotes} from './Leads'
import {LocalStories} from './Chronicles'
import {dateOf,daysLeft,absolute} from '../../tuTien/heaven'
import {tuTienStore} from '../../tuTien/store'
import {Expedition} from './Expedition'
import {Compendium} from './Compendium';
import {useLayoutEffect,useRef,useState} from 'react';
import {LOCATIONS,REALM_NAMES} from '../../tuTien/data';
import {getSuccessPct} from '../../tuTien/engine';
import {SIX_STAT_LABELS,type PlayerRun} from '../../tuTien/types';
import {challenge,dateLabel,employment,enoughTime,itinerary,marketPct,occupied,occurrence,place,prosperity,realmOf,tick,type Passage,type WorldId} from '../../tuTien/world';
import w from '../../../public/story/text/WorldAtlas.json';
import {renderWords} from '../../words';
import './atlas.css';

interface Props {
  run:PlayerRun;
  store:{travelTo:(id:string,mode:Passage)=>void;atlasChoice:(id:string,side:0|1,round:number)=>void;localWork:()=>void};
}
function Landscape({high}:{high:boolean}){
  return <svg className="atlas-ink" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="ridge" x2="0" y2="1"><stop stopColor="#304b46"/><stop offset="1" stopColor="#708577" stopOpacity=".04"/></linearGradient>
      <g id="summit"><path fill="url(#ridge)" d="M0 86 33 50 39 32 49 23 58 0 69 34 77 42 83 63 111 85Z"/>
        <path fill="none" stroke="#344d4b" d="m3 83 29-33 9-20 8-6 8-23-2 28-12 20-5 17M58 6l5 37 15 23m-24-27-9 29"/></g>
      <pattern id="water" width="65" height="22" patternUnits="userSpaceOnUse"><path d="M0 14q16-12 32 0t33 0M12 19q9-8 20 0" stroke="#537d78" strokeWidth="1" opacity=".36" fill="none"/></pattern>
    </defs>
    <circle cx={high?680:813} cy="94" r="60" fill="#b24c35" opacity=".46"/>
    <path fill="#709590" opacity=".55" d={high?'M0 530Q180 380 340 460T600 400T1000 264V620H0Z':'M1000 212Q835 275 866 351Q840 392 780 371T701 454Q731 503 631 605L604 620H1000Z'}/>
    <path fill="url(#water)" d="M1000 288Q862 379 809 401T710 506L620 620H1000Z"/>
    {Array.from({length:42},(_,i)=>{
      const x=(i*137+35)%950,y=60+Math.sin(i*3.3)*44+Math.floor(i/14)*194;
      return <use key={i} href="#summit" opacity={.24+i%4*.12} transform={'translate('+x+' '+y+') scale('+(.38+i%7*.14)+')'}/>;
    })}
    <path d="M-10 184Q93 273 186 248T362 310Q412 433 544 407T758 466" fill="none" stroke="#639794" opacity=".7" strokeWidth="8"/>
    <path d="M0 183Q93 273 186 248T362 310Q412 433 544 407T758 466" fill="none" stroke="#ffedcc" strokeWidth="2"/>
    <g fill="none" stroke="#885e36" transform="translate(941 63)"><circle r="26"/><circle r="20"/><path d="M0-33 6 0 0 33-6 0Z M-32 0H32" fill="#9a4638"/></g>
  </svg>
}

export function WorldNotice({run,open}:{run:PlayerRun;open:()=>void}){
  const e=occurrence(run);
  const last=run.atlas?.reports[0];
  return <button className="world-notice" onClick={open}>
    <b>{w.notice}</b><span>{e.story.title} · {place(e.location).name}
    <small>{e.progress?.finished?w.done:renderWords(w.remain,e.left)}{last?' · '+w.history+' '+run.atlas?.reports.length:''}</small></span>›</button>
}

export function WorldTab({run:r,store}:Props){
  const [id,select]=useState(r.locationId);
  const [zoom,setZoom]=useState(1);
  const viewport=useRef<HTMLDivElement>(null);
  const drag=useRef<{x:number;y:number;l:number;t:number} | null>(null);
  const loc=place(id),world=realmOf(id),high=world==='linh_gioi';
  const current=id===r.locationId,locked=loc.minStage>r.stage,busy=occupied(r);
  const nodes=LOCATIONS.filter(n=>realmOf(n.id)===world);
  const path=itinerary(r,id)?.ids??[];
  const now=tick(r),slot=Math.floor(now/8);
  const ev=occurrence(r,world);
  const job=employment(r);
  const h=r.heaven,clues=h?.clues??0
  const routeDays=3+clues*2
  function center(){
    const v=viewport.current;
    if(v)v.scrollTo(v.scrollWidth*loc.x/100-v.clientWidth/2,v.scrollHeight*loc.y/100-v.clientHeight/2);
  }
  useLayoutEffect(center,[id,zoom]);
  const focus=(target:string)=>target===id?center():select(target);
  const goRealm=(wId:WorldId)=>focus(realmOf(r.locationId)===wId?r.locationId:wId==='linh_gioi'?'linh_gioi':'gia_nguyen');
  return <section className="atlas" data-testid="tab-world">
    <header><div><small>{dateOf(r)} · {place(r.locationId).name}</small><h2>{w.name}</h2><Compendium/><Expedition r={r}/></div>
      <div>{w.realm.map((s,i)=><button key={s} aria-pressed={high===!!i} onClick={()=>goRealm(i?'linh_gioi':'pham_gioi')}>{s}</button>)}</div></header>
    <div className="atlas-tools">
      <select value={id} aria-label={w.pick} onChange={e=>focus(e.target.value)}>
        {nodes.map(n=><option key={n.id} value={n.id}>{n.name}{n.minStage>r.stage?' · '+REALM_NAMES[n.minStage]:''}</option>)}
      </select>
      <button title={w.find} aria-label={w.find} onClick={()=>focus(r.locationId)}>◎</button>
      <button aria-label={w.zoomOut} disabled={zoom===1} onClick={()=>setZoom(zoom-.5)}>−</button>
      <button aria-label={w.zoomIn} disabled={zoom===2} onClick={()=>setZoom(zoom+.5)}>+</button>
    </div>
    <div className="atlas-view" ref={viewport} onPointerDown={e=>{
      if(e.pointerType!=='mouse'||e.button!==0||(e.target as Element).closest('button'))return;
      const v=e.currentTarget;v.setPointerCapture(e.pointerId);
      drag.current={x:e.clientX,y:e.clientY,l:v.scrollLeft,t:v.scrollTop};
    }} onPointerMove={e=>{
      const a=drag.current;
      if(a)e.currentTarget.scrollTo(a.l+a.x-e.clientX,a.t+a.y-e.clientY);
    }} onLostPointerCapture={()=>drag.current=null}>
      <div className="atlas-sheet" style={{width:zoom*100+'%',minWidth:zoom*760,height:zoom*455}}>
        <Landscape high={high}/>
        <svg className="atlas-ink" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
          {nodes.flatMap(n=>n.connections.filter(k=>realmOf(k)===world&&k>n.id).map(k=>{
            const dest=place(k);
            const active=path.includes(k)&&path.includes(n.id)&&Math.abs(path.indexOf(k)-path.indexOf(n.id))===1;
            return <line key={n.id+k} x1={n.x*10} y1={n.y*6.2} x2={dest.x*10} y2={dest.y*6.2} stroke={active?'#a63826':'#564927'} strokeWidth={active?4:1.6} strokeDasharray={active?'':'5 5'}/>;
          }))}
        </svg>
        {nodes.map(n=><button key={n.id} className="atlas-pin" data-here={r.locationId===n.id} data-locked={r.stage<n.minStage}
          aria-pressed={n.id===id} style={{left:n.x+'%',top:n.y+'%'}} onClick={()=>focus(n.id)}>
          <i>{ev.location===n.id&&!ev.progress?.finished?'◆':r.visitedLocations.includes(n.id)?'●':'◇'}</i>{n.name}
        </button>)}
      </div>
    </div>
    <small>{w.mapHelp}</small>
    <article className="atlas-place">
      <small>{loc.region} · {current?w.current:r.visitedLocations.includes(id)?w.seen:w.unseen} · {w.status[2+prosperity(r,id)]} · {w.market} {marketPct(r,id)}%</small>
      <h3>{loc.name}</h3><p>{loc.desc}</p>
      {locked&&<strong>{w.locked} {REALM_NAMES[loc.minStage]}</strong>}
      {busy&&<p>{w.busy}</p>}
      {current&&ev.location===id&&!ev.progress?.finished&&<button onClick={()=>viewport.current?.closest('.atlas')?.querySelector('.atlas-festival')?.scrollIntoView({block:'center'})}>{w.join} · {ev.story.title} ↓</button>}
      {current&&id==='gia_nguyen'&&!busy&&<>
        {clues<3&&<button disabled={daysLeft(r)<=routeDays} onClick={()=>tuTienStore.calendar('trace')}>{['Xem dấu chân trên bến','Tìm vận đơn trong kho','Đối chiếu với chủ thuyền'][clues]} · {routeDays} ngày</button>}
        {h?.warUntil&&!h.guarded&&<button disabled={daysLeft(r)<=15||absolute(r)+15>=(h.warUntil-1)*365} onClick={()=>tuTienStore.calendar('escort')}>Hộ tống lương · 15 ngày · trước năm {h.warUntil}</button>}

      </>}
      {!busy&&<LocalStories key={id} r={r} site={id}/>}
      {current&&!busy&&<FieldNotes r={r}/>}
          {current&&<button disabled={busy||!enoughTime(r,1)} onClick={()=>store.localWork()}>{job.job} · {renderWords(w.earn,job.pay)}</button>}
      {!current&&!locked&&<>
        {path.length>0&&<p className="atlas-route">{path.map(k=>place(k).name).join(' → ')}</p>}
        <div className="atlas-pair">{(['road','fly'] as const).map(mode=>{
          const trip=itinerary(r,id,mode);
          if(!trip)return null;
          const error=!enoughTime(r,trip.seasons)?w.expired:r.linhThach<trip.cost?w.poor:'';
          return <button key={mode} disabled={!!error||busy} data-testid={'travel-'+mode} onClick={()=>store.travelTo(id,mode)}>
            {w[mode]} · {trip.cost} {w.price}<small>{trip.seasons} {w.time} · {w.arrive} {dateLabel(now+trip.seasons)}</small>
            {error&&<small>{error}</small>}
            {ev.location===id&&!ev.progress?.finished&&trip.seasons+ev.required>ev.left&&<small>{w.late}</small>}
          </button>;
        })}</div>
      </>}
    </article>
    {h?.news[0]&&<p role="status">{h.news[0]}</p>}
    <h3>{w.calendar}</h3>
    {[0,1,2].map(offset=>{
      const e=occurrence(r,world,slot+offset);
      const second=!!e.progress,finished=e.progress?.finished;
      const here=r.locationId===e.location;
      return <article className="atlas-festival" key={e.id}>
        <small>{w.kind[e.type]} · {dateLabel(e.start)} — {dateLabel(e.start+7)}</small>
        <h3>{e.story.title} · {place(e.location).name}</h3>
        {!offset&&<><p>{second?e.progress?.message:e.story.open}</p>
          {!finished&&<><strong>{w.round} {second?2:1}/2 · {renderWords(w.remain,e.left)}</strong>
            {!second&&e.aided&&<p>{w.aided}</p>}
            {second&&<p>{e.story.final}</p>}
            {e.left<e.required?<p>{w.miss}</p>:here?<>
              <small>{second?w.abandon:w.attempt}</small>
              <div className="atlas-pair">{([0,1] as const).map(side=>{
                const c=challenge(r,side);
                return <button key={side} disabled={!c.enabled} data-testid={'world-choice-'+side} onClick={()=>store.atlasChoice(e.id,side,second?2:1)}>
                  {c.label}<small>{SIX_STAT_LABELS[c.stat]} · DC {c.dc} · {getSuccessPct(r,c.stat,c.dc)}%</small>
                  {second&&<small>{side?w.gain:w.favor}</small>}
                </button>;
              })}</div>{!enoughTime(r,e.required)&&<small>{w.expired}</small>}
            </>:null}
          </>}
        </>}
        {!here&&!finished&&<button onClick={()=>{focus(e.location);viewport.current?.scrollIntoView({block:'center'})}}>{w.go}</button>}
      </article>;
    })}
    <details className="atlas-history"><summary>{w.history} · {(r.atlas?.reports.length??0)+(h?.news.length??0)}</summary>
      {h?.news.map((m,i)=><article key={'heaven-'+i}>{m}</article>)}
      {!h?.news.length&&!r.atlas?.reports.length&&<p>{w.empty}</p>}
      {r.atlas?.reports.map((h,i)=><article key={i}><small>{dateLabel(h.at)} · {place(h.location).name} {h.delta>0?'+':''}{h.delta||''}</small>
        <h4>{h.title}</h4><p>{h.body}</p></article>)}
    </details>
  </section>
}
