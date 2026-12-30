import {PathsAndField} from './PathsAndField'
import {label} from '../../tuTien/frontier'
import {useState} from 'react'
import type {PlayerRun} from '../../tuTien/types'
import {fieldEvents} from '../../tuTien/engine'
import {actors,records,reports} from '../../tuTien/fieldwork'
import {gates,windowAt} from '../../tuTien/confluence'
import {tuTienStore as store,useTuTienStore} from '../../tuTien/store'
import {place,tick} from '../../tuTien/world'
import {gear} from '../../tuTien/expedition'
import {readContent} from '../../tuTien/contentSettings'
import './leads.css'

export function Leads({r}:{r:PlayerRun}){
 const {ui}=useTuTienStore()
 const [search,set]=useState('')
 const [page,show]=useState(0)
 const events=fieldEvents(r)
 const list=events.filter(e=>e.title.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
 const start=Math.min(page,Math.max(0,Math.ceil(list.length/6)-1))*6
 const links=Object.keys(r.books??{}).filter(k=>gates[k]&&!r.books![k].world?.done)
 const pinned=links.filter(k=>r.pins?.includes(k))
 const stamp=tick(r)
 return <div className="leads">
 {pinned.map(k=><div key={k}>◆ {gates[k].name} · {place(windowAt(r,k).site).name} · năm {windowAt(r,k).start}</div>)}
 <details><summary>Manh mối quanh đây · {ui.loadedPackEvents<0?'chưa tải được':ui.loadedPackEvents===0?'đang tải':events.length}</summary>
 <small>Chọn một việc mỗi mùa. Lịch luyện tốn một mùa và có thể gặp biến cố khác.</small>
 {events.length>5&&<input aria-label="Tìm manh mối" placeholder="Tìm theo tên…" value={search} onChange={e=>{set(e.target.value);show(0)}}/>}
 {list.slice(start,start+6).map(e=><button key={e.id} data-lead={e.id} disabled={r.fieldStamp===stamp} onClick={()=>store.followLead(e.id,stamp)}>
 {e.title} · {e.exactAge?'chỉ năm nay':e.needFlags?.length?'theo dấu cũ':e.eventType==='threshold'?'biến cố':e.locations?.length?'tại đây':'cơ duyên'}</button>)}
 {list.length>6&&<div><button disabled={!start} onClick={()=>show(start/6-1)}>‹ Trước</button>{start+1}–{Math.min(list.length,start+6)} / {list.length}<button disabled={start+6>=list.length} onClick={()=>show(start/6+1)}>Xem tiếp ›</button></div>}
 {!list.length&&<small>Chưa có đầu mối phù hợp tại đây.</small>}
 {r.fieldStamp===stamp&&<small>Đã theo một manh mối mùa này.</small>}</details>
 <PathsAndField r={r}/>
 {(links.length>0||!!r.travelLog?.length)&&<details><summary>Sổ hành trình · {links.length} việc đang theo</summary>
 {links.map(k=>{const w=windowAt(r,k);return <p key={k}>{gates[k].name} · {place(w.site).name} · {w.late?'đã lỡ hẹn':w.ready?'đến gặp ngay':'từ năm '+w.start}</p>})}
 {r.travelLog?.map((x,i)=><p key={i}>Năm {x.year} · {place(x.place).name} · {x.title}<br/>{x.choice}</p>)}</details>}
 </div>
}
export function FieldNotes({r}:{r:PlayerRun}){
 const [selected,pick]=useState('')
 const list=reports(r),x=list.find(v=>v.id===selected)??list[0]
 if(!x)return null
 const item=gear.find(g=>x.links.includes(g.id)&&!r.journey?.owned.includes(g.id))
 return <details className="field-notes"><summary>Hỏi thăm thương khách · {list.length} tin về sinh vật và thế lực</summary>
 <select aria-label="Tin thương khách" value={x.id} onChange={e=>pick(e.target.value)}>{list.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select>
 <p>{x.group==='creatures'?'Dấu vết sinh vật':'Đầu mối thế lực'} · {x.name}</p>
 <small>Mỗi 5 tin đã tìm hiểu cộng 1 điểm kiểm định, tối đa 2.</small>
 <button disabled={r.spirit<4} onClick={()=>store.research(x.id,'watch')}>Đối chiếu ghi chép · 1 mùa, 4 linh lực · {item?.name??'+'+r.stage*3+' tu vi'}</button>
 <button disabled={r.linhThach<8} onClick={()=>store.research(x.id,'sponsor')}>Tài trợ chuyến đi · 1 mùa, 8 linh thạch · +3 danh vọng</button>
 </details>
}
export function FamilyNotes({r}:{r:PlayerRun}){
 const contacts=Object.entries(r.contacts??{})
 const books=Object.entries(r.books??{}).filter(([id,l])=>gates[id]&&l.world&&l.world.due<=r.year&&l.s.player_relation!=='outsider')
 if(!contacts.length&&!books.length)return null
 const t=readContent()
 return <details><summary>Người từng gặp và di cảo · {contacts.length}</summary>
 {contacts.map(([id,n])=><p key={id}>{actors[id]??records.find(x=>x.id===id)?.name??label(id)} · {n} lần liên hệ</p>)}
 {books.map(([id,l])=><details key={id}><summary>{gates[id].name}</summary>
 {l.layers&&<><p>Sổ huyện · {l.layers.public}</p>{Object.entries(l.layers.memory).map(([a,m])=><p key={a}>{a} · {m}</p>)}</>}
 {l.history.filter(h=>h.tags.every(k=>t[k])).slice(-4).map((h,i)=><p key={i}>{h.text}</p>)}</details>)}</details>
}
