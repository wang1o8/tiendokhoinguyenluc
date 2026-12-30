import raw from './frontier.json'
import {gear,empty} from './expedition'
import {records} from './fieldwork'
import {LOCATIONS} from './data'
import {occupied,enoughTime,tick} from './world'
import type {PlayerRun} from './types'

export type Supply={bag:Record<string,number>,marks:Record<string,string>,rest:Record<string,number>,message?:string}
export const catalog=raw
export type Entry=typeof raw[number]
export const byId=new Map(raw.map(x=>[x.id,x]))
const posts:Record<string,string>={pl_than_thu_coc:'that_huyen',pl_lac_sa_pha:'that_huyen',pl_thach_dien_cam_dia:'duoc_coc',pl_thien_tinh_thanh:'thien_tinh',pl_khoi_tinh_dao:'loan_tinh',pl_hoang_cung_viet_kinh:'gia_nguyen',ben_do_le_thuy:'gia_nguyen',cong_tam_nhip:'van_tan',bai_de_da_mem_song_tam:'van_tan',pl_yen_linh_bao:'yen_gia'}
export function post(x:Entry){
 if(LOCATIONS.some(l=>l.id===x.site))return x.site
 if(posts[x.site])return posts[x.site]
 if(x.id.includes('_mbtm_'))return 'van_tan'
 if(x.id.includes('_bskt_')||x.mortal)return 'gia_nguyen'
 if(x.id.includes('_pntt_')){
  if(/thiet_tinh|giay_phu|linh_thach|khoang|nhac_loc/.test(x.id))return 'thai_nhac'
  if(/hai_|dao_|yeu_dan|giao_|nghe_thuong|am_minh/.test(x.id))return 'loan_tinh'
  if(/nhan_sam|hoang_long|kim_tuy|thanh_linh/.test(x.id))return 'that_huyen'
  return 'duoc_coc'
 }
 return 'thach_kieu'
}
export const label=(id:string)=>byId.get(id)?.name??gear.find(g=>g.id===id)?.name??records.find(g=>g.id===id)?.name??id
export const local=(r:PlayerRun,x:Entry)=>post(x)===r.locationId||!!x.site&&r.journey?.town===x.site
const currency='res_pntt_linh_thach_ha_pham'
export const count=(r:PlayerRun,id:string)=>id===currency?r.linhThach:r.supply?.bag[id]??0
export function order(r:PlayerRun,x:Entry,alt=false){
 const s:Supply=r.supply??{bag:{},marks:{},rest:{}}
 const stamp=tick(r)
 let spent=false
 const mark=s.marks[x.id]
 const supplies=Object.keys(s.bag).find(id=>s.bag[id]>0&&raw.some(v=>v.kind==='recipes'&&v.output===id&&!id.startsWith('cre_')&&!id.startsWith('res_')))
 const seen=(group:string)=>Object.keys(r.contacts??{}).some(k=>(r.contacts?.[k]??0)>0&&(byId.get(k)?.kind===group||records.some(z=>z.id===k&&z.group===group)))
 let fee=0,spirit=3,action='',blocked='',result=''
 const gain=(id:string,n:number)=>{
  if(id===currency)r.linhThach+=n
  else s.bag[id]=(s.bag[id]??0)+n
 }
 let execute=()=>{}
 if(x.kind==='resources'){
  const n=seen('creatures')?3:2
  action='Thu gom ×'+n
  if(s.rest[x.id]>tick(r))blocked='Phục hồi sau '+(s.rest[x.id]-tick(r))+' mùa'
  execute=()=>{gain(x.id,n);s.rest[x.id]=tick(r)+4}
 }else if(x.kind==='recipes'){
  const out=x.output
  action='Chế tác · '+(out===x.id?'dự trữ một phần':label(out))
  fee=seen('factions')?0:2
  if(x.mortal&&r.stage>1)blocked='Chỉ dành cho phàm nhân'
  if(x.inputs.some(v=>count(r,v.id)<v.qty+(v.id===currency?fee:0)))blocked='Chưa đủ nguyên liệu'
  execute=()=>{
   for(const v of x.inputs)gain(v.id,-v.qty)
   s.marks[x.id]='crafted'
   if(out.startsWith('cre_')){
    ;(r.contacts??={})[out]=(r.contacts[out]??0)+1
    if(!r.observed?.includes(out))(r.observed??=[]).push(out)
    return
   }
   const g=gear.find(z=>z.id===out)
   if(g&&!r.journey?.owned.includes(out))(r.journey??=empty()).owned.push(out)
   else gain(out,1)
  }
 }else if(x.kind==='creatures'||x.kind==='factions'){
  action=x.kind==='creatures'?'Lần dấu · thêm 1 mỗi lần thu gom':'Kết giao · miễn phí chế tác'
  if(r.contacts?.[x.id])blocked='Đã kết giao'
  fee=x.kind==='factions'?6:0
  execute=()=>{(r.contacts??={})[x.id]=1;(r.observed??=[]).push(x.id);r.rep.giang_ho++}
 }else{
  const war=x.kind==='battlefields'
  if(!mark){
   action=war?'Dò đường tiếp tế':'Dò dấu cửa vào'
   execute=()=>{s.marks[x.id]='scout'}
  }else{
   if(mark!=='scout')blocked='Đã khép hồ sơ'
   const link=x.links.find(k=>byId.get(k)?.kind==='resources')
   action=alt?(war?'Cứu dân':'Bảo vệ di tích')+' · danh vọng +4':link?'Thu hồi '+label(link):'Khảo chứng · tu vi +'+r.stage*8
   fee=alt?(seen('factions')?2:5):0
   if(alt&&supplies){
    fee=0
    action+=' · dùng 1 '+label(supplies)
   }
   spirit=alt?1:seen('creatures')?3:7
   execute=()=>{
    if(alt){if(supplies)gain(supplies,-1);r.rep.giang_ho+=4}
    else if(link)gain(link,1)
    else r.tuVi+=r.stage*8
    s.marks[x.id]=alt?'protect':'study'
   }
  }
 }
 if(x.id==='bat_mbtm_dem_cong_tam_nhip_nam_0'&&r.year<13)blocked='Chưa tới năm 13'
 if(x.id==='rec_bskt_chao_thuoc_toan_quy'&&r.year>=88)blocked='Đã lỡ mùa nuôi Toàn Quy'
 if(!local(r,x))blocked='Chưa tới trạm'
 if(r.spirit<spirit||r.linhThach<fee)blocked='Thiếu thần thức hoặc linh thạch'
 if(!enoughTime(r,1)||occupied(r))blocked='Chưa thể hành động'
 result=x.name+' · '+action
 return {action,fee,spirit,blocked,run:()=>{
  if(blocked||spent||tick(r)!==stamp)return
  spent=true
  r.supply=s;r.spirit-=spirit;r.linhThach-=fee;execute();s.message=result
  return result
 }}
}
export function provision(r:PlayerRun,id:string){
 const s=r.supply
 if(!s||!byId.has(id)&&!raw.some(x=>x.output===id)||occupied(r)||!enoughTime(r,1)||!(s.bag[id]>0))return
 s.bag[id]--
 const made=raw.some(x=>x.kind==='recipes'&&x.output===id)&&!id.startsWith('res_')
 const value=made?5:1
 r.linhThach+=value
 return s.message=label(id)+' · bán cho thương đoàn +'+value+' linh thạch'
}
