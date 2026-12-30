import {clamp} from '../../tuTien/arcade/stage'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import type {Game} from '../../tuTien/nghe'
import type {PlayerRun} from '../../tuTien/types'
import {cards,order,titles,facts,gesture,prompts,type Act} from '../../tuTien/fair'
import {tuTienStore as store} from '../../tuTien/store'
import './fair.css'
export function Fair({r,g}:{r:PlayerRun,g:Game}){
 const t=g.table!,lot=t.lot,f=facts(lot),c=cards(lot),ids=order(g)
 const [selected,pick]=useState(''),[hint,say]=useState(''),[angle,rotate]=useState(t.angle),[light,shine]=useState(t.light)
 const canvas=useRef<HTMLCanvasElement>(null),drag=useRef(''),start=useRef(0)
 const [view,show]=useState<ReturnType<typeof import('../../tuTien/sword10').mount>>()
 const [fallback,flat]=useState(false)
 const lit=Math.abs(angle+light-f.angle)<16
 useEffect(()=>{
 let closed=false,app:typeof view
 if(g.id===13)void import('../../tuTien/sword10').then(m=>{
 if(!closed&&canvas.current){app=m.mount(canvas.current,f.v,f.spirit);show(app)}
 }).catch(()=>flat(true))
 return ()=>{closed=true;app?.dispose()}
 },[g.id])
 useEffect(()=>view?.draw(angle,light,lit),[angle,light,lit,view])
 const send=(a:Act)=>store.fairAction(g.key,t.turn,a)
 const memory=r.arts?.market?.memory??0
 const npc=gesture(t,memory)
 const connect=(a:string,b:string)=>{
 if(!c[a]||!c[b]||a===b)return
 if(c[a].slot!==c[b].slot||c[a].word===c[b].word){say('Hai thẻ này không phủ định nhau.');return}
 send({op:'link',id:a,other:b});say('Đã đối chiếu. Chọn thẻ vừa nối để đưa vào án.');pick('')
 }
 const pos=(id:string)=>{const i=ids.indexOf(id);return [(i%3+.5)*100/3,(Math.floor(i/3)+.5)*100/3]}
 return createPortal(<div className="fair10"><article>
 <header><small>{g.free?'Luyện thử · không lưu kết quả':'Thực hành · 3 khí và 1 mùa'} · Lô {lot.key}</small>
 <h2>{titles[g.id-12]} · Chợ đêm</h2></header>
 <p>{['“Sáng ra ai cũng chối đã mở kho. Ông xem giúp, tôi sắp phải đền cả thanh kiếm.”','“Kiếm trăm năm của Lò Tà Lang! Ngài cứ soi, nhưng chỉ bốn lần thôi.”','“Bốn linh thạch khởi giá. Sau tám tiếng mõ, ta đóng cửa.”'][g.id-12]}</p>
 {!t.done&&<p className="hint10">{prompts[g.id-12]}</p>}
 {g.id===12&&<>
 <div className="desk10">
 {ids.map(id=><button key={id} data-card={id} disabled={id===t.note||!!t.done} aria-pressed={selected===id}
 onPointerDown={e=>{drag.current=id;e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerUp={e=>{const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('button')?.dataset.card
 if(hit&&hit!==drag.current){connect(drag.current,hit);drag.current='dragged'}}}
 onClick={()=>{
 if(drag.current==='dragged'){drag.current='';return}
 if(selected&&id!==selected)connect(selected,id)
 else{pick(id);say('')}
 }}>{id===t.note?'Đã cháy':c[id].title}</button>)}
 <svg viewBox="0 0 100 100" preserveAspectRatio="none">{t.links.map(l=>{
 const [a,b]=l.split(':'),[x,y]=pos(a),[u,v]=pos(b)
 return <line key={l} x1={x} y1={y} x2={u} y2={v} stroke="#ba2a1c" strokeWidth=".85"/>})}</svg>
 </div>
 <p>{hint||c[selected]?.body||'Chạm thẻ để xem. Sau ba đường chỉ, một vật chưa nối sẽ cháy.'}</p>
 {selected&&t.links.some(l=>l.split(':').includes(selected))&&<button onClick={()=>{send({op:'pick',id:selected});pick('')}}>Ghi vào án · {c[selected].word}</button>}
 <p>{t.slots.map(id=>c[id]?.word??'…').join(' · ')}</p>
 {!t.done&&<button disabled={t.slots.includes('')} onClick={()=>send({op:'judge'})}>Đóng ấn kết án</button>}
 </>}
 {g.id===13&&<>
 <canvas hidden={fallback} ref={canvas} aria-label="Kiếm trên bàn soi" onPointerDown={e=>{start.current=e.clientX-angle;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))rotate(clamp(e.clientX-start.current,-60,60))}}/>
 {fallback&&<svg viewBox="0 0 340 120"><g transform={'rotate('+angle/5+' 170 60)'}><path fill="#aec3cd" d="M85 46H290L326 60 290 74H85Z"/><path stroke="#b17f3b" strokeWidth="13" d="M12 60H85M85 20V100"/><path transform={'translate('+[40,210,85][f.v]+' 0)'} stroke={lit?'cyan':'#354859'} strokeWidth="3" d="M0 48l5 7-6 6 4 10"/></g></svg>}
 <label>Xoay kiếm <input type="range" min="-60" max="60" value={angle} onChange={e=>rotate(+e.target.value)}/></label>
 <label>Ánh xiên <input type="range" min="-60" max="60" value={light} onChange={e=>shine(+e.target.value)}/></label>
 <p>{lit?'Một đường rạn bắt sáng.':'Lớp gỉ phủ kín nét khắc.'} · Còn {4-t.clues.length} lần</p>
 {!t.done&&<div>{['chuôi','chắn tay','lưỡi'].map(id=><button key={id} disabled={t.clues.length>=4} onClick={()=>send({op:'scan',id,angle,light})}>Soi {id}</button>)}</div>}
 {t.clues.map((v,i)=><small key={i}>{v}</small>)}
 {!t.done&&<div><button disabled={!t.seen&&t.clues.length<4} onClick={()=>send({op:'fake'})}>Lõi rỗng</button><button disabled={!t.seen&&t.clues.length<4} onClick={()=>send({op:'soul'})}>Có kiếm hồn</button></div>}
 </>}
 {g.id===14&&<>
 <svg viewBox="0 0 340 132" aria-label="Lan và Tề tại nhà đấu giá">{[80,260].map((x,i)=><g key={x} transform={'translate('+x+' 72)'}><path fill={i?'#6a3542':'#21675f'} d="M-57 53Q-40 -33 0 -14Q43 -25 57 53Z"/><circle cy="-28" r="21" fill="#dcb390"/><path d="M-31 -27Q0 -86 31 -27L-28 -35Z" fill="#16202a"/><path d={'M-30 34L0 '+(npc.signal?'0':'25')+'L28 32'} stroke="#ddb998" strokeWidth="8" fill="none"/><text y="49" fill="white" textAnchor="middle">{i?'Tề':'Lan'}</text></g>)}<text x="170" y="61" textAnchor="middle" fill="#ffe6a4" fontSize="30">{t.price}</text></svg>
 <small>Hô mồi có thể bị chặn đánh sau phiên. Hai nhịp gõ là ám hiệu.</small>
 <small>Vốn {g.free?'luyện thử':r.linhThach} · Vòng {Math.min(8,t.turn+1)}/8 · {t.lead?'Bạn giữ giá':'Nhà khác giữ giá'}</small>
 <p>{lot.known?(f.spirit?'Đã soi thấy kiếm hồn.':'Đã biết lõi rỗng.'):'Chưa rõ lõi.'} {memory>0?'Lan đã nhớ mặt bạn.':''}</p>
 <p>{t.note} {npc.tell}</p>
 {!t.done&&<div>{['bid','jump','bait','wait','expose','leave'].map((op,i)=><button key={op} disabled={i<3&&!g.free&&t.price+[2,6,1][i]>r.linhThach||i===2&&t.bluff||i===4&&(!npc.signal||t.collude||!lot.report||lot.report.truth!==lot.report.public)} onClick={()=>send({op})}>{['Nâng 2','Ép +6','Mồi +1','Quan sát','Tố thông đồng','Bỏ giá'][i]}</button>)}</div>}
 </>}
 {t.done?<><h3>{t.done}</h3><button onClick={()=>send({op:'claim'})}>{g.free?'Về nhật ký':'Ghi kết quả'}</button></>:<button onClick={()=>send({op:'exit'})}>{!g.free&&t.turn?'Bỏ dở · mất một mùa':'Rời bàn'}</button>}
 </article></div>,document.body)
}
