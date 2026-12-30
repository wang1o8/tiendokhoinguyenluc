import {useState} from 'react'
import {bequest,heirlooms,chains,emptyDraft,examine,exhibits,pending,review,trades,work} from '../../tuTien/dossier'
import {verdict,type Life,type Route} from '../../tuTien/orchestra'
import './dossier.css'
type Props={l:Life,go:(next:Life)=>void}
function knock(){
 try{
 const ctx=new AudioContext(),tone=ctx.createOscillator(),g=ctx.createGain()
 tone.frequency.value=245;g.gain.value=.055;g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.21)
 tone.connect(g).connect(ctx.destination);tone.onended=()=>void ctx.close();tone.start();tone.stop(ctx.currentTime+.23)
 }catch{/* silent browser */}
}
function Ink({id}:{id:string}){
 return <svg viewBox="0 0 300 85" role="img" aria-label={exhibits[id].title}>
 <path fill="#799188" opacity=".33" d="M0 64L37 28 53 39 84 10 138 60 192 33 207 43 232 23 300 65Z"/>
 <path fill="#264541" d="M0 68Q89 60 159 69T300 65Q236 78 97 70L29 75Z"/>
 <g stroke="#362d20" strokeWidth="1.4" fill="#f6eaca" transform="rotate(-5 150 42)">
 <path d="M74 12H228V68H74Z"/><path d="M83 18H217M83 60H217M91 12V68M198 12V68" opacity=".5"/>
 {id==='thread'||id==='bell'?<path fill="none" stroke="#ac321d" strokeWidth="3" d="M55 55Q119 10 149 44T198 29Q163 13 161 44T244 34"/>:
 id==='duty'||id==='seal'?<g stroke="#ab341e" fill="none" strokeWidth="3"><path d="M126 57V23H175V56H134M133 31H166V48H141V39H156M149 24V54"/></g>:
 <><text x="106" y="49" fill="#2b3930" stroke="none" fontSize="21">Hạ　Văn</text>
 <path stroke="#932f20" d="M102 33L188 51M104 48L180 31"/>
 <path fill="#1b342f" opacity=".6" d="M126 25l8 6 7-5 2 9 22 6-20 3-2 15-9-13-25 4 17-11Z"/></>}
 </g></svg>
}
export function Case({r,l,go}:Props&{r:Route}){
 const [id,look]=useState(''),[zoom,enlarge]=useState(false)
 const d=l.draft??emptyDraft(),x=exhibits[id]
 const mixed=d.slots.every((v,i)=>chains.some(path=>path[i]===v))&&!chains.some(path=>path.every(v=>d.found.includes(v)))
 const put=(v:string)=>{if(d.found.includes(v))go(examine(l,v,true))}
 return <section className="folio">
 <small>HỒ SƠ 〇一　／　TRẠM LỆ THỦY</small><h2>Hai cái họ bị xóa</h2>
 Từ đáy thúng chỉ rơi ra một tờ sổ. Cộc, cộc. A Lục gõ chày lên bậc đá. “Đọc khẽ thôi. Người của kho còn đứng ngoài.”
 <p>Bùi Tự giữ sổ · Tạ Miên vá lưới cho nhà đò · Phùng Khiêm quản kho, đang đòi tên sáu khẩu.</p>
 <div className="leaves">{Object.entries(exhibits).map(([k,v])=><button key={k} data-card={k} aria-pressed={id===k} onClick={()=>{look(k);enlarge(false);if(!d.found.includes(k))go(examine(l,k))}}>{d.found.includes(k)?'✓ ':''}{v.title}</button>)}</div>
 {x&&<article><button className={zoom?'glass':''} aria-label="Phóng to vật chứng" onClick={()=>enlarge(!zoom)}><Ink id={id}/></button>
 <small>{x.date} · Chạm hình để soi</small>{x.body}
 <button draggable onDragStart={e=>e.dataTransfer.setData('text/plain',id)} onClick={()=>put(id)}>＋ {x.word} · kéo hoặc chạm để ghép</button></article>}
 <h2>Bản trình huyện</h2>
 {['Người sửa sổ','Thời điểm','Thủ đoạn'].map((label,i)=><button key={label} className="slot" onDragOver={e=>e.preventDefault()} onDrop={e=>{const k=e.dataTransfer.getData('text/plain');if(exhibits[k]?.slot===i)put(k)}} onClick={()=>{if(exhibits[id]?.slot===i)put(id)}}>{label}　{exhibits[d.slots[i]]?.word??'？'} <small>{exhibits[d.slots[i]]?.title}</small></button>)}
 <small>Ghép thẻ khác để sửa. Một khi đóng ấn, huyện sẽ y án kể cả khi xử oan.</small>
 {mixed&&<p>Chưa nối được dấu tay với vệt nước và giấy dập, hay biên lai với tiếng kẻng và cuống gạo.</p>}
 <button disabled={mixed||d.slots.includes('')} onClick={()=>{knock();go(verdict(r,l))}}>Đóng ấn kết luận</button></section>
}
export function Papers({l,go}:Props){
 const h=l.layers
 return <>
 {l.s.talent_id==='no_spirit_root'&&l.s.pc_alive&&l.id.startsWith('bskt_')&&l.s.pc_age>=16&&l.s.trade==null&&<details><summary>{l.world?'Đường phàm nhân':'Vô Linh Căn'} · Chọn một nghề ở bến</summary>
 {trades.map(([name,text,stat,cost],i)=><button key={name} disabled={l.s.silver+cost<0} onClick={()=>go(work(l,i))}>{name} · {cost>0?'+':''}{cost} lượng<small>{text} +3 {({ngo_tinh:'ngộ tính',khi_van:'khí vận',than_thuc:'thần thức',the_chat:'thể chất',than_phap:'thân pháp',can_co:'căn cơ'})[stat]}</small></button>)}</details>}
 {l.s.trade!=null&&<small>Nghiệp nhà · {trades[l.s.trade]?.[0]}</small>}
 {!pending(l)&&l.id.startsWith('bskt_postdeath_descendant_')&&l.s.player_relation==='descendant'&&!l.s.bequest&&heirlooms[l.s.trade]&&<section className="folio"><h2>{heirlooms[l.s.trade][0]}</h2>Trong hòm chỉ còn một món. Dùng xong sẽ không thể trao lại.
 <button onClick={()=>go(bequest(l,'port'))}>{heirlooms[l.s.trade][1]} · cứu bến</button>
 <button onClick={()=>go(bequest(l,'family'))}>{heirlooms[l.s.trade][2]} · giữ nhà</button></section>}
 {h&&l.s.player_relation!=='outsider'&&<details open={pending(l)}><summary>Gia phả · Sổ huyện và lời nhà</summary>
 <p>Sử sách · {h.public}</p>
 <small>Án cũ · {h.original} · {h.proof.map(k=>exhibits[k].title).join(' / ')}</small>
 {Object.entries(h.memory).map(([k,v])=><p key={k}>{k} — “{v}”</p>)}
 {(pending(l)||h.review)&&<section className="folio"><h2>Dưới nút chỉ đỏ</h2>Đầu kim bật một tiếng khô. Nửa dấu tay chẻ đôi trên mảnh sáp vừa khít thẻ trực. Sau gáy sổ còn một dòng chữ nhỏ.<p>{h.truth}</p>
 {pending(l)&&<><button onClick={()=>go(review(l,'hide'))}>Khâu lại · giữ tên giả, miễn phu và giữ nguyên lời huyện</button><button onClick={()=>go(review(l,'publish'))}>Lật án · trả họ, chịu truy thu{!l.verdict?' và công khai án oan của tổ tiên':''}</button></>}</section>}</details>}
 </>
}
