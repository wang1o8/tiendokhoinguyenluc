import {Fair} from './Fair'
import {titles as fairTitles,prompts} from '../../tuTien/fair'
import {Wood} from './Wood'
import {tiers,recommended} from '../../tuTien/arcade/procedural'
import {guides} from '../../tuTien/arcade/paint'
import {paths} from '../../tuTien/arcade/paths'
import {Arc} from './Arc'
import {useEffect,useRef,useState} from 'react'
import {names,view} from '../../tuTien/nghe'
import type {PlayerRun} from '../../tuTien/types'
import {tuTienStore as store} from '../../tuTien/store'
import './arts.css'
export function Arts({r}:{r:PlayerRun}){
 const [replay,again]=useState(0)
 const [id,pick]=useState(0),[paused,pause]=useState(false)
 const clock=useRef<SVGCircleElement>(null),finger=useRef(-1)
 const t=r.arts,g=t?.game,n=g?.a.length??0
 const base=recommended(r,id)
 const [risk,level]=useState(0)
 const rank=Math.max(base,risk)
 const reason=!t?.market?.lot?.closed&&((id===12&&t?.market?.lot?.report)||(id===13&&t?.market?.lot?.known))?"Đã xét lô này. Hãy sang Đấu giá.":id===8&&((r.river?.shards??0)<2||r.river?.gift)?'Cần hai mảnh đèn và ô di vật trống':id===6&&!r.pathId?'Cần nhập đạo':r.spirit<3?'Thiếu khí':''
 useEffect(()=>{
 if(g&&n===0)document.querySelector('.arts9')?.scrollIntoView({block:'center'})

 const stop=()=>{finger.current=-1;pause(true)}
 window.addEventListener('blur',stop)
 return ()=>window.removeEventListener('blur',stop)
 },[n,g?.key,paused])
 if(g?.table)return <Fair key={g.key} g={g} r={r}/>
 if(g?.id===10&&g.plan)return <Wood key={g.key} r={r} g={g} plan={g.plan}/>
 if(g&&!g.a.length)return <Arc key={g.id+"-"+g.key} r={r} g={g}/>
 if(!g)return <details className="arts9"><summary>Bách nghệ · Thực hành</summary>
 <div className="chooser9">
 <button aria-label="Môn trước" onClick={()=>pick((id+14)%15)}>‹</button>
 <select aria-label="Chọn môn"  value={id} onChange={e=>pick(+e.target.value)}>{[...names,...fairTitles].map((x,i)=><option value={i} key={i}>{x} · {t?.rank[i]??0}</option>)}</select>
 <button aria-label="Môn sau" onClick={()=>pick((id+1)%15)}>›</button>
 </div>
 {<label>Độ khó · {tiers[base]} phù hợp với bạn
 <select aria-label="Độ khó Bách nghệ" value={rank} onChange={e=>level(+e.target.value)}>
 {tiers.map((n,i)=>i>=base&&<option key={i} value={i}>{n} · +{(i-base)*25}% tu vi khi thắng</option>)}
 </select></label>}
 <div className="guide9"><b>{id>=12?fairTitles[id-12]:id===10?'Mộc nhân':guides[id][0]}</b> · {id>=12?prompts[id-12]:id===10?'Vuốt từ chấm sáng theo mũi tên. Đâm vào bia đỏ. Hụt ba lần sẽ thua.':id===6?paths[r.pathId??'phap_tu'][0]:guides[id][1]}</div>
 <button data-testid="free9" onClick={()=>store.beginArt(id,true,undefined,rank)}>Luyện thử · không thưởng</button>
 <button data-testid="real9" disabled={!!reason} onClick={()=>store.beginArt(id,false,undefined,rank)}>Thực hành · 3 khí, một mùa</button>
 {id>=12&&t?.market&&<p>Lô {t.market.lot?.key} · {t.market.lot?.closed?'đã đóng':'đang mở'} · Đã mua {t.market.owned.length} · Hồ sơ {t.market.cases.length}</p>}
 <small>{reason}</small><p>{t?.note}</p></details>
 const v=view(r,g),period=1800-130*((g.s+n)%3)
 const act=(x:number)=>store.traceArt(g.key,n,x,clock.current?Math.min(1,clock.current.getBoundingClientRect().width/(clock.current.ownerSVGElement!.getBoundingClientRect().width*.24)):0)
 return <section className="arts9" data-testid="game9">
 <b>{names[g.id]} · {g.free?'Tập':'Thật'} · {g.s+1}</b>
 <p>{v.hint}</p>
 <svg viewBox="0 0 300 80" width="100%" key={n}>
 <path d="M0 70L43 19 70 53 102 26 145 66 219 13 300 69Z" fill="#58817544"/>
 <path d="M0 63Q70 3 149 49T300 35" stroke="#43877f" fill="none" strokeWidth="3"/>
 <polyline stroke="#b54628" strokeWidth="3" fill="none" points={(v.graph.length?v.graph:g.a).map((x,i)=>[12+i*260/Math.max(n,1),68-x*4].join(',')).join(' ')}/>
 {g.id===3?<circle ref={clock} cx="150" cy="40" r="36" fill="#c68a27" style={{transformOrigin:'center',animation:'lung '+period+'ms linear infinite'}}/>:g.a.map((_,i)=><circle key={i} cx={14+i*270/n} cy={43-16*Math.sin(i)} r="5" fill="#b34429"/>)}
 </svg>
 {g.id===4&&<svg viewBox="0 0 120 120" width="100%" height="105">{v.keys.map((_,i)=><circle key={i} cx={20+i%3*40} cy={20+Math.floor(i/3)*40} r="5" fill="#276059"/>)}<polyline points={g.a.map(i=>[20+i%3*40,20+Math.floor(i/3)*40].join(',')).join(' ')} stroke={v.fail?'#be3222':'#245751'} fill="none" strokeWidth="4"/></svg>}
 {g.id===7&&<svg viewBox="0 0 180 50" width="100%"><path d="M60 0v50M120 0v50" stroke="#619699"/><rect x={22+(g.s+n)%3*60} y="2" rx="4" width="16" height="18" fill="#bc4829"/><path d="M5 30h50L43 44H16Z" transform={'translate('+60*(v.graph.at(-1)??1)+' 0)'} fill="#215450"/></svg>}
 {g.id===10&&n>0&&<div key={replay}>{g.a.map((x,i)=><span key={i} className="echo9" style={{animationDelay:i*.45+'s'}}>{v.keys[x]} </span>)}<button onClick={()=>again(replay+1)}>Phát lại điểm nối</button></div>}
 {!t?.rank[g.id]&&!n&&<small>Thử một bước · {['Chọn hành tiếp theo trong vòng.','Bắt đầu đi sang phải.','Tăng van nạp rồi xem đà.','Chờ vòng tròn gần chạm viền.','Nhìn kỹ điểm đầu và hai khúc ngoặt.','Che hướng mây yếu trước.','Đọc yêu cầu của đạo đang theo.','Đưa thuyền về phía đèn.','Khởi lò bằng võ hỏa.','Cứu người bên phải bến.','Ra đòn mở đầu rồi nối thế.','Chọn đòn thắng bóng.'][g.id]}</small>}
 <strong role="status">{v.state}</strong>
 {paused?<button onClick={()=>pause(false)}>Tiếp tục</button>:v.fail||v.win?<button data-testid="finish9" onPointerDown={e=>{if(e.button===0)store.endArt(g.key)}} onClick={e=>{if(!e.detail)store.endArt(g.key)}}>{v.win?'Thành công':'Hỏng thế'} · Ghi kết quả</button>:<>
 <div className="board9" style={{gridTemplateColumns:'repeat('+(v.grid||2)+',1fr)'}} onPointerMove={e=>{
 if(finger.current<0||!e.buttons||![0,1,4,9].includes(g.id))return
 const x=document.elementFromPoint(e.clientX,e.clientY)?.closest('button')?.dataset.cell
 if(x!=null&&+x!==finger.current){finger.current=+x;act(+x)}
 }} onPointerUp={()=>finger.current=-1} onPointerCancel={()=>finger.current=-1}>
 {v.keys.map((k,i)=><button data-cell={i} disabled={k==='▩'} key={i} onPointerDown={e=>{if(e.button===0){e.currentTarget.setPointerCapture(e.pointerId);finger.current=i;act(i)}}} onClick={e=>{if(!e.detail)act(i)}}>{k}</button>)}</div>
 {!n&&!g.free&&(t?.rank[g.id]??0)>=3&&[0,7,10].includes(g.id)&&<button onClick={()=>act(-2)}>Làm theo thói quen · kết quả cơ bản</button>}
 <button onClick={()=>act(-1)}>Rời bài</button></>}
 </section>
}
