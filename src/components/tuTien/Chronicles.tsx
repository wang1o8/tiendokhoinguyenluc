const meanings:Record<string,string>={
 restored_debt_paid:'Trả họ và trả đủ nợ',hidden_reunited:'Đoàn tụ dưới tên mượn',exposed_false_hero:'Bia công bị đục tên vì án oan',praised_false_hero:'Được tôn làm ân nhân nhờ bản án oan',port_thriving_refuge_hamlet:'Xóm lưu dân hưng thịnh',port_pre_shift_unfinished:'Bến đò còn dang dở',port_silted_memorial:'Bến bồi thành nơi tưởng niệm',port_rogue_cultivator_outpost:'Cứ điểm tán tu',port_sealed_by_county:'Quan phủ niêm phong',
 anonymous_shelter_kept:'Giữ kín danh phận',surname_restored_with_tax_burden:'Lấy lại họ, gánh nợ thuế',celibate_silent_extinction:'Không người nối dõi',lineage_scattered_lost_contact:'Gia quyến lưu lạc',
 remembered_quiet_mason_guardian:'Người giữ bến thầm lặng',mythologized_hidden_immortal:'Lời đồn về ẩn tiên',slandered_corrupt_clerk:'Mang tiếng tham ô'}
import {useRef,useState} from 'react'
import {arcs,boat,river,era,spoken,localLabel,gates,move,needsProof,revisit,sceneAt,windowAt} from '../../tuTien/confluence'
import {epilogues,options,validate,type Life,type Route} from '../../tuTien/orchestra'
import {readContent} from '../../tuTien/contentSettings'
import {index,pathOf} from '../../tuTien/orchestraCatalog'
import {tuTienStore as store} from '../../tuTien/store'
import {place} from '../../tuTien/world'
import {socialNotes} from '../../tuTien/giangHo'
import {lastPage} from '../../tuTien/dossier'
import type {PlayerRun} from '../../tuTien/types'
import {Case,Papers} from './Dossier'
import './chronicles.css'

function LocalScene({r,id}:{r:PlayerRun,id:string}){
 const [q,set]=useState<Route>(),[error,warn]=useState(''),[busy,loading]=useState(false)
 const top=useRef<HTMLDivElement>(null)
 const w=windowAt(r,id),old=r.books?.[id],g=gates[id],tags=readContent()
 function focus(){requestAnimationFrame(()=>top.current?.scrollIntoView({block:'start'}))}
 async function enter(){
 if(busy)return
 loading(true);warn('')
 try{
 const manifest=await index()
 const res=await fetch(pathOf(manifest)+id+'.json')
 if(!res.ok)throw Error('Không tải được câu chuyện tại đây.')
 const route=validate(await res.json())
 if(route.arc_id!==id)throw Error('Sai địa điểm')
 const l=revisit(r,route,tags)
 if((!old||old.revision!==l.revision)&&!store.localScene(route,l,old))throw Error('Hành trình đã đổi. Hãy mở lại bản đồ.')
 set(route);focus()
 }catch(e){warn((e as Error).message)}finally{loading(false)}
 }
 function go(next:Life){
 if(!q||!old||!store.localScene(q,next,old)){warn('Lựa chọn đã được ghi hoặc đã thay đổi.');return}
 warn('')
 if(old.id!==next.id||next.verdict!==old.verdict||next.layers?.review!==old.layers?.review)focus()
 }
 let l:Life|undefined,err=''
 if(q&&old&&w.ready)try{l=sceneAt(r,q,tags)}catch(e){err=(e as Error).message}
 const n=q?.nodes.find(x=>x.id===l?.id),end=q?.endings.find(x=>x.ending_id===l?.id)
 const choices=q&&l&&n&&!needsProof(l)?options(q,l,tags):[]
 const parts=q&&l&&end?epilogues(q,l):[]
 const logs=l?.history.filter(h=>h.tags.every(k=>tags[k])&&(id===boat||h.year<=era(r)))??[]
 const pinned=r.pins?.includes(id)
 const line=old?.world?.done?'Xem lại · '+g.name:old?(id===boat?'Trở lại thuyền':'Tiếp tục · '+g.name):id===river&&r.year>=7?'Ghé hiên trạm sổ Lệ Thủy':id===river&&r.year>=4&&(['duoc_dong','bach_thao'].includes(r.backgroundId)||r.pathId==='dan_phu_tu')?'Hái thuốc bên bến Lệ Thủy':g.action
 if(!old&&w.late)return null
 return <div className="local-thread" ref={top}>
 {old&&!w.done&&id!==boat&&<button className="thread-pin" disabled={!pinned&&(r.pins?.length??0)>=3} onClick={()=>store.pinScene(id)}>{pinned?'Bỏ ghim':'Ghim'}</button>}
 {r.year<w.start?<p><b>{g.name}</b> · {old?'Đã hẹn':'Tin đồn'} năm {w.start} · còn {w.start-r.year} năm. Cứ tiếp tục hành trình.</p>
 :!q||!l?<button data-testid={id===boat?'dock-scene':id} disabled={busy} onClick={enter}>{busy?'Đang nghe…':w.late?'Lần theo dấu cũ · '+g.name:line}{id===boat?' · '+g.name:''}</button>
 :<div className="chron inline-story" role="region" aria-label={g.name}><main>
 <header><button onClick={()=>set(undefined)}>‹ Về bản đồ</button><small>{g.name} · Năm {r.year}</small></header>
 <small>{r.name} · {r.age} tuổi · {r.linhThach} linh thạch · {l.s.silver} lượng tại chỗ</small>
 {!l.s.pc_alive&&<blockquote>Thế hệ sau của dân địa phương đã tiếp quản. {r.name} {l.world?.first===r.incarnation?'vẫn ở đây làm chứng':'đang lần theo dấu người đi trước'}. Lời kể dưới đây thuộc về họ.</blockquote>}
 {id!==boat&&<small>Niên biểu địa phương · năm {era(r)} (năm 0 ứng với năm 13 của hành trình)</small>}
 {l.s.perspective_id==='yeu_thu'&&<small>Qua giác quan của linh thú bên bờ Sông Tầm</small>}
 {l.s.enterprise&&<small>{socialNotes(l.s).filter(Boolean).join(' · ')}</small>}
 {l.s.last_check&&<small>D20 {l.s.last_check.die} → {l.s.last_check.total} / {l.s.last_check.dc} · {l.s.last_check.grade}</small>}
 {logs.length>0&&<details><summary>Sử ký địa phương · {logs.length}</summary>{logs.map((h,i)=><p key={i}>{id===boat?'':'Năm '+(h.year+13)+' · '}{spoken(h.text)}</p>)}</details>}
 {logs.length>0&&<blockquote>{logs.at(-1)?.text.startsWith('Kẹp trong')&&logs.length>1&&<>{spoken(logs.at(-2)?.text??'')}<br/></>}{spoken(logs.at(-1)!.text)}</blockquote>}
 <Papers l={l} go={go}/>
 {end?<><h2>{end.title}</h2><p>{l.layers?.review||l.s.bequest?lastPage(l):end.text}</p>
 {id===river&&['port','family','legacy'].map((k,i)=><p key={k}>{['Bến sông','Gia tộc','Di sản'][i]} · {meanings[l.axes?.[k]??l.s['ending_'+k]]}</p>)}
 {id===boat?<button disabled={r.journey?.claims.includes(id)} onClick={()=>store.claimStory(l!.s.owner,id,end.title,parts.length,l!.session!,l!.id)}>{r.journey?.claims.includes(id)?'Đã nhận di sản':'Nhận '+(5+parts.length)+' linh thạch'}</button>:<small>Đã ghi kết cục và di sản trong hành trình.</small>}
 {parts.map(x=><details key={x.subending_id}><summary>{x.narrator||'Hậu truyện'}</summary>{x.text}</details>)}</>:l.id==='bskt_y0_mortal_03'&&l.verdict==null?<Case r={q} l={l} go={go}/>:n&&!needsProof(l)&&<>
 <h2>{n.title||g.name}</h2>
 {n.id==='bskt_y17_craft_05'&&<p>Ông lão giữ bến trải gia phả lên mặt bàn. “Nhờ ngươi làm chứng. Đừng để chúng nó cãi nhau về tờ giấy này.”</p>}
 {n.actors?.length?<small>{n.actors.map(k=>q.actors.find(a=>a.id===k)).filter(a=>a?.name).map(a=>a!.name+(a!.death_year_default!=null&&era(r)>=a!.death_year_default?' · qua lời kể':'')).join(' / ')}</small>:null}
 <p>{n.text}</p>
 {choices.map((c,i)=>{
 const next=c.outcomes.map(o=>q.nodes.find(a=>a.id===o.next)?.year_window[0]).filter((a):a is number=>a!=null)
 const later=next.length?Math.min(...next)+13:0
 const label=localLabel(n.id,c,i)
 return <button key={n.id+i} data-scene={n.id} onClick={()=>{try{go(move(r,q,l!,c,tags))}catch(e){warn((e as Error).message)}}}>{label}
 <small>{[c.d20_check?'D20 ≥ '+c.d20_check.dc:'',c.cost?.silver?-c.cost.silver+' lượng':'',c.action==='late_convoy'?'Chuyến cuối năm 54':id!==boat&&later>r.year?'Hẹn sớm nhất năm '+later:'',c.outcomes.some(o=>o.state_changes.set?.pc_alive===false)?'Chuyển đời dân địa phương · bạn vẫn sống':''].filter(Boolean).join(' · ')}</small></button>
 })}
 {!choices.length&&<p>Chưa đủ điều kiện. Kiểm tra vật chứng, tuổi và thiết lập nội dung.</p>}
 </>}
 </main></div>}
 {(error||err)&&<p role="alert">{error||err}</p>}
 </div>
}
export function LocalStories({r,site}:{r:PlayerRun,site:string}){
 return <>{arcs.map(id=>{
 const w=windowAt(r,id)
 if(w.site!==site){
  if(site===r.locationId&&r.books?.[id]&&!w.done)return <p key={id}>↗ {gates[id].name} · {place(w.site).name} · {r.year<w.start?'hẹn năm '+w.start:w.late?'đã qua hẹn':'đang chờ'}</p>
  return null
 }
 if(!r.books?.[id]&&w.late)return null
 if(site!==r.locationId)return <p key={id}>◇ {gates[id].name} · {r.year<w.start?'năm '+w.start:'tại '+place(site).name}</p>
 return <LocalScene key={id} id={id} r={r}/>
 })}</>
}

