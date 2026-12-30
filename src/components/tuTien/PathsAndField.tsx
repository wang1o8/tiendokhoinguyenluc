import './pathsAndField.css'
import {useState} from 'react'
import {catalog,order,local,label,count,post,byId} from '../../tuTien/frontier'
import {chapter,bookOf,volumes,now,due} from '../../tuTien/pathSaga'
import {getAllEvents,getEventById,canOpenStory} from '../../tuTien/engine'
import {tuTienStore as store} from '../../tuTien/store'
import {place,tick} from '../../tuTien/world'
import {CULTIVATION_PATHS,type PlayerRun} from '../../tuTien/types'

const groups:Record<string,string>={resources:'Sản vật',recipes:'Công thức',battlefields:'Dấu tích chiến trường',ancient_sites:'Di tích',creatures:'Dấu thú',factions:'Thế lực'}
export function PathsAndField({r}:{r:PlayerRun}){
 const [group,choose]=useState('resources')
 const [id,select]=useState('')
 const [all,toggle]=useState(false)
 const candidates=catalog.filter(x=>x.kind===group&&(all||local(r,x)))
 const x=candidates.find(v=>v.id===id)??candidates[0]
 const stamp=tick(r)
 const bag=Object.entries(r.supply?.bag??{}).filter(([,n])=>n>0)
 const path=r.pathId
 const books=new Set([...Object.keys(r.sagas??{}),...Object.keys(volumes).filter(k=>path&&k==='pham_'+path+'_ex1')])
 if(path)books.add(path)
 const events=getAllEvents().filter(e=>e.packId)
 return <>
 <details><summary>Đạo lộ và lời hẹn · {r.queuedEvents?.length??0} việc</summary>
 {!books.size&&<small>Chọn đạo lộ để theo dõi các chương.</small>}
 {[...books].map(k=>{
 const b=r.sagas?.[k]
 const list=events.filter(e=>bookOf(e)===k)
 const missed=list.filter(e=>!r.doneEvents.includes(e.id)&&(b?.missed.includes(e.id)||e.exactAge&&e.exactAge<r.age||e.maxStage&&e.maxStage<r.stage))
 return <details key={k}><summary>{volumes[k]?.[0]??CULTIVATION_PATHS.find(p=>p.id===k)?.name??k} · {b?.marks.length??0} cảnh</summary>
 <p>{['Nhập môn','Hành đạo','Truyền thừa'].map((t,i)=>t+' '+(b?.marks.filter(m=>m.startsWith(i+1+'/')).length??0)).join(' · ')}</p>
 <small>{r.sagaLegacy?.includes(k)?'Có di cảo mở chương sau. ':''}Mỗi chương trải hai bậc cảnh giới. Hoàn thành một cảnh chương trước để mở mốc tiếp. Cảnh có cờ riêng theo lựa chọn của bạn.</small>
 {[1,2,3].map(n=>{
 const scenes=b?.marks.filter(m=>m.startsWith(n+'/')).map(m=>getEventById(m.slice(2))).filter(Boolean)??[]
 const milestone=list.find(e=>chapter(e)===n&&e.eventType==='milestone'&&!e.needFlags?.length)
 return <details key={n}><summary>Hồi {n} · {milestone?.title??['Nhập môn','Hành đạo','Truyền thừa'][n-1]}</summary>
 {scenes.map(e=><p key={e!.id}>{e!.title} · {r.travelLog?.find(v=>v.id===e!.id)?.choice||'Đã trải qua'}</p>)}
 {!scenes.length&&<small>Chưa ghi nhận sự kiện.</small>}</details>
 })}
 {volumes[k]&&<p>{b?.end??'Để mở hồi kết, trải qua cả Hành đạo và Truyền thừa trong ngoại truyện.'}</p>}
 <details><summary>Đã lỡ · {missed.length}</summary>{missed.map(e=><p key={e.id}>{e.title} · {b?.missed.includes(e.id)?'nhánh đã khép':e.exactAge?'quá tuổi':'qua cảnh giới'}</p>)}</details>
 </details>})}
 {r.queuedEvents?.map(q=>{
 const e=getEventById(q.id)
 if(!e)return null
 return <div key={q.id}>{e.title} · {e.locations?.map(l=>place(l).name).join(' / ')} {due(r,q)?canOpenStory(r,e)?'Đã tới hẹn':'Chờ đủ điều kiện':q.at==null?q.turnsLeft+' lượt lịch luyện':'còn '+(q.at-now(r))+' mùa'}
 {due(r,q)&&canOpenStory(r,e)&&<button disabled={r.fieldStamp===stamp} onClick={()=>store.followLead(e.id,stamp)}>Theo hẹn</button>}
 {q.source&&due(r,q)&&<details><summary>Từ chối lời hẹn</summary>
 <button onClick={()=>store.declineLead(e.id,stamp)}>Khép nhánh này trong đời hiện tại</button></details>}</div>})}
 </details>
 <details className="field-notes caravan"><summary>Trạm thương đoàn · {bag.length} loại hàng</summary>
 <svg viewBox="0 0 320 42" width="100%" aria-hidden="true"><path fill="#609181" opacity=".6" d="M0 39 46 9 58 21 84 4 140 39M121 39 164 18 174 22 210 5 281 39"/><circle cx="247" cy="13" r="9" fill="#d88b60"/><path stroke="currentColor" fill="none" d="M0 40Q111 31 320 41M108 38V22H130V37M99 23Q113 18 119 12Q124 18 140 23Z"/></svg>
 <small>Mỗi việc tốn một mùa. Thăm dò thú để tăng sản lượng, kết giao thế lực để giảm phí.</small>
 <select aria-label="Loại công việc" value={group} onChange={e=>choose(e.target.value)}>{Object.entries(groups).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>
 <label><input type="checkbox" checked={all} onChange={()=>toggle(!all)}/> Xem cả trạm khác</label>
 {x?<><select aria-label="Công việc thương đoàn" value={x.id} onChange={e=>select(e.target.value)}>{candidates.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select>
 <p>{x.name} · {place(post(x)).name}</p>
 {x.inputs.map(v=><div key={v.id}>{label(v.id)} · {count(r,v.id)}/{v.qty} · {place(post(byId.get(v.id)!)).name}</div>)}
 {x.custom&&<small>Phương cải biên của thương đoàn</small>}
 {(r.supply?.marks[x.id]==='scout'?[false,true]:[false]).map(alt=>{
 const a=order(r,x,alt)
 return <button key={String(alt)} disabled={!!a.blocked} onClick={()=>store.fieldOrder(x.id,alt?'alt':'main',stamp)}>{a.action} · {a.spirit} thần thức · {a.fee} linh thạch {a.blocked&&' · '+a.blocked}</button>})}</>:<p>Chưa có tin tại trạm này.</p>}
 <p role="status">{r.supply?.message}</p>
 {bag.map(([i,n])=><button key={i} onClick={()=>store.fieldOrder(i,'sell',stamp)}>Bán 1 · {label(i)} ×{n}</button>)}
 </details></>
}
