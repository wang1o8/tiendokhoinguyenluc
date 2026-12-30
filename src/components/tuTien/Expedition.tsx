import {useRef,useState} from 'react'
import {titles,gear,towns,effect,market,fare,systems,trial,realms} from '../../tuTien/expedition'
import {tuTienStore} from '../../tuTien/store'
import {SIX_STAT_LABELS,type PlayerRun} from '../../tuTien/types'
export function Expedition({r}:{r:PlayerRun}){
 const ref=useRef<HTMLDialogElement>(null)
 const [dest,set]=useState(towns[0].id),[sys,choose]=useState(systems[0])
 const j=r.journey,m=market(r,j?.town??''),f=fare(r,dest),t=trial(r,sys)
 const send=tuTienStore.expedition.bind(tuTienStore)
 return <><button onClick={()=>ref.current?.showModal()}>Du hành · Truyền thừa</button>
 <dialog ref={ref} className="journey-panel">
 <style>{'.journey-panel{width:min(560px,90vw);max-height:80vh;background:#f6efdd;color:#263e35;border:1px solid #86754f;border-radius:12px;padding:22px;text-align:left;font:16px/1.6 Georgia,serif}.journey-panel::backdrop{background:#102e29aa}.journey-panel :is(select,button){max-width:100%;white-space:normal;padding:8px;background:#234b43;color:white;border-radius:6px;margin:3px}.journey-panel summary{cursor:pointer;font-weight:bold;padding:10px 0}.journey-panel p{margin:8px 0}'}</style>
 <button style={{float:'right'}} onClick={()=>ref.current?.close()}>Đóng</button>
 <b>Năm {r.year} · {r.linhThach} linh thạch · {r.spirit} linh lực</b>
 <p role="status">{j?.message}</p>
 <details open><summary>Thương lộ · {towns.find(x=>x.id===j?.town)?.name??'Chọn điểm đến'}</summary>
 <select aria-label="Điểm đến" value={dest} onChange={e=>set(e.target.value)}>{towns.map(x=><option key={x.id} value={x.id}>{x.name} · trà {market(r,x.id).price}</option>)}</select>
 {f&&<button onClick={()=>send('visit',dest)}>{f.label} · {f.cost} đá / {f.time} mùa</button>}
 {j?.town&&<><p>{['Khan hàng','Ổn định','Dồi dào'][m.supply+1]} · Mỗi việc mất một mùa. Phí bán 2 đá.</p>
 <button onClick={()=>send('work')}>Làm công +{m.pay}</button>
 <button onClick={()=>send(j.cargo?'sell':'buy')}>{j.cargo?'Bán trà '+(m.price-2)+' (vốn '+j.cargo+')':'Mua trà '+m.price}</button>
 <button onClick={()=>send('leave')}>Trở về</button></>}</details>
 {(['treasures','methods'] as const).map(slot=><details key={slot}><summary>{slot==='methods'?'Công pháp':'Bảo vật'} · {gear.find(x=>x.id===j?.[slot])?.name??'Chưa chọn'}</summary>
 <p>Học hoặc mua mất một mùa. Đổi vật đã có miễn phí.</p>
 {gear.filter(x=>x.slot===slot).map(x=><div key={x.id}><button disabled={j?.[slot]===x.id} onClick={()=>send('equip',x.id)}>{j?.[slot]===x.id?'Đang dùng':j?.owned.includes(x.id)?'Đổi':12*x.power+' đá'}</button> {x.name} · {effect(x)}</div>)}</details>)}
 <details><summary>Đột phá phụ tu · {realms.find(x=>x.id===(j?.active&&j.rank[j.active]))?.name??'Chưa tu'}</summary>
 <select value={sys} aria-label="Hệ tu" onChange={e=>choose(e.target.value)}>{systems.map((x,i)=><option key={x} value={x}>{titles[i]}</option>)}</select>
 <p>{t.ready?"Đã đủ":"Cần chuẩn bị"} · {t.need}</p><p>{SIX_STAT_LABELS[t.stat]} · D20 + {t.bonus} ≥ {t.dc} · {t.cost} đá · {t.spirit} linh lực · 1 mùa</p>
 <p>Thành công kích hoạt hệ này, tăng chỉ số theo bậc (tối đa +6). Thất bại mất chi phí.</p>
 {!t.next.length&&'Đã đạt đỉnh hệ.'}
 {t.next.map(x=><div key={x.id}>{x.prep}<button disabled={!t.ready} onClick={()=>send('trial',x.id)}>{x.name}</button></div>)}</details>
 <button onClick={()=>ref.current?.close()}>Về bản đồ</button>
 </dialog></>
}