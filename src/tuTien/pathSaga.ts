import type {PlayerRun,StoryEventDef,EventOutcome,QueuedEventEntry} from './types'

export const volumes:Record<string,[string,string]>={
 pham_dan_phu_tu_ex1:['Nê Hoàn · Đan phù truyền thừa','pham_dp_ex1_152_luu_lai_dan_phu_truyen_thua'],
 pham_kiem_tu_ex1:['Kiếm tháp · Đoạn nhân quả','pham_kt_ex1_082_nhat_kiem_tram_nhan_qua'],
 pham_ma_tu_ex1:['Huyết vụ · Đỉnh Ma Phong','pham_ma_tu_ex1_82_dinh_phong_quyet_chien_chinh_ta'],
 pham_ngu_thu_tu_ex1:['Tiệm thú · Vạn linh quy nhất','pham_ntex1_105_van_linh_quy_nhat'],
 pham_quy_tu_ex1:['Âm huyệt · Bách quỷ triều vương','pham_quy_ex1_o18_bach_quy_trien_vuong']
}
export type Saga={marks:string[],missed:string[],end?:string}
const fast:Record<string,string>={
 pham_ch0381_anh_ly_thuy_loi:'pham_ch0383_bich_thuy_phan_sat',
 pham_ch1249_tinh_hoa_hien_the:'pham_ch1250_thu_phuc_tinh_hoa',
 pham_ntex1_018_mang_nhen_nhan_dien:'pham_ntex1_019_vuot_han_hap_thu',
 pham_ch1201_c3_mo_diet_sinh_huyet_nhuc:'pham_ch1201_c3_dao_hoa_chu_hoang',
 pham_ch1834_chay_dua_thuong_du:'pham_ch1845_luyen_co_kien_tri'
}
const manual=new Set(['pham_kt_ex1_013_tang_hai_pha_tran','pham_kt_ex1_014_tang_ba_kiem_quyet','pham_quy_ex1_c2_huyet_khe_hong_y','pham_ntex1_003_canh_gioi_boi_duc'])
export const now=(r:PlayerRun)=>4*r.year+r.seasonIdx
export const due=(r:PlayerRun,q:QueuedEventEntry)=>q.at==null?q.turnsLeft<=0:q.at<=now(r)
export const bookOf=(e:StoryEventDef)=>e.packId&&volumes[e.packId]?e.packId:e.requirePaths?.[0]
export const chapter=(e:StoryEventDef)=>Math.min(3,Math.ceil((e.minStage||1)/2))
const parents=new Map<string,Set<string>>()
const producers=new Map<string,Set<string>>()
export function indexSaga(events:StoryEventDef[]){
 parents.clear();producers.clear()
 for(const e of events)for(const c of e.choices)for(const o of [c.pass,c.fail,c.crit,c.fumble]){
  if(!o)continue
  const id=o.next||o.queueEvent?.id
  if(id)parents.set(id,(parents.get(id)??new Set()).add(e.id))
  for(const f of o.flags??[])producers.set(f,(producers.get(f)??new Set()).add(e.id))
 }
}
export function unlocked(r:PlayerRun,e:StoryEventDef){
 if(!e.packId)return true
 const k=bookOf(e)
 if(!k)return true
 const b=r.sagas?.[k]
 if(b?.missed.includes(e.id))return false
 if(r.queuedEvents?.some(q=>q.id===e.id))return true
 const p=parents.get(e.id)
 if(p&&!e.needFlags?.length)return false
 if(p?.has('pham_ma_tu_ch0110_uong_mau_ken_ken')&&b?.marks.some(m=>m.endsWith('/pham_ma_tu_ch0110_uong_mau_ken_ken')))return false
 if(volumes[k]?.[1]===e.id)return !!b?.marks.some(m=>m.startsWith('2/'))&&!!b.marks.some(m=>m.startsWith('3/'))
 if(e.exactAge||e.initiation||e.needFlags?.length||e.eventType==='threshold')return true
 if(e.eventType!=='milestone'&&!volumes[k])return true
 const n=chapter(e)
 return n===1||!!b?.marks.some(m=>m.startsWith((n-1)+'/'))||!!r.sagaLegacy?.includes(k)
}
export function recordSaga(r:PlayerRun,e:StoryEventDef,o:EventOutcome,get:(id:string)=>StoryEventDef|undefined){
 const k=bookOf(e)
 if(!e.packId||!k)return
 const b:Saga=(r.sagas??={})[k]??={marks:[],missed:[]}
 const mark=chapter(e)+'/'+e.id
 if(!b.marks.includes(mark))b.marks.push(mark)
 if(volumes[k]?.[1]===e.id)b.end=o.text
 const survived=e.id==='pham_ma_tu_ch0110_uong_mau_ken_ken'&&o.flags?.includes('ma_nam_than_song_sot')
 const id=o.next||o.queueEvent?.id||(survived?'pham_ma_tu_ch0113_thieu_nien_bon_chuong':undefined)
 if(!id||o.die||r.doneEvents.includes(id))return
 const target=get(id)
 if(!target?.packId)return
 const queue=r.queuedEvents??=[]
 if(queue.some(q=>q.id===id))return
 const impossible=target.needFlags?.filter(f=>!r.flags.includes(f)&&producers.get(f)?.size===1&&producers.get(f)?.has(e.id))??[]
 if(impossible.length&&e.eventType!=='threshold'){
  if(!b.missed.includes(id))b.missed.push(id)
  return
 }
 const immediate=fast[e.id]===id&&!r.activeEvent?.continued
 const gap=immediate?0:id==='pham_ma_tu_ch0113_thieu_nien_bon_chuong'?4:manual.has(id)?0:Math.max(2,o.queueEvent?.delayTurns??1)
 queue.push({id,at:now(r)+gap,turnsLeft:gap,source:e.id,manual:manual.has(id),immediate})
}
export function expire(r:PlayerRun,get:(id:string)=>StoryEventDef|undefined){
 r.queuedEvents=r.queuedEvents?.filter(q=>{
  const e=get(q.id)
  if(!e)return true
  const b=r.sagas?.[bookOf(e)??'']
  if(!r.doneEvents.includes(q.id)&&!(e.maxStage&&r.stage>e.maxStage)&&!(e.exactAge&&r.age>e.exactAge))return true
  if(b&&!r.doneEvents.includes(q.id)&&!b.missed.includes(q.id))b.missed.push(q.id)
  return false
 })
}

export function restoreSaga(r:PlayerRun,get:(id:string)=>StoryEventDef|undefined){
 for(const id of r.doneEvents){
  if(r.activeEvent?.eventId===id&&!r.activeEvent.outcomeText)continue
  const e=get(id)
  if(!e?.packId)continue
  const k=bookOf(e)
  if(!k)continue
  const b:Saga=(r.sagas??={})[k]??={marks:[],missed:[]}
  const m=chapter(e)+'/'+id
  if(!b.marks.includes(m))b.marks.push(m)
  if(volumes[k]?.[1]===id&&!b.end)b.end='Đã khép hồi trong đời này. '+(r.travelLog?.find(x=>x.id===id)?.choice||'')
 }
}
export function decline(r:PlayerRun,id:string,get:(id:string)=>StoryEventDef|undefined){
 const q=r.queuedEvents?.find(v=>v.id===id)
 const e=get(id)
 if(!q?.source||!e||!due(r,q)||r.activeEvent||r.activeCombat||r.ending)return
 const b=r.sagas?.[bookOf(e)??'']
 if(!b||b.missed.includes(id))return
 b.missed.push(id)
 r.queuedEvents=r.queuedEvents?.filter(v=>v.id!==id)
 return 'Đã từ chối lời hẹn · '+e.title
}
