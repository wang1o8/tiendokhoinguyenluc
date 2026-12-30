import type {PlayerRun} from './types'
import {inserts,type Life,type Route} from './orchestra'
import {ITEMS,SEASONS,LOCATIONS} from './data'
import {addItem,advanceSeason,pushJournal} from './engine'
import {occupied} from './world'

export type Heaven={day:number,news:string[],warUntil?:number,seeded?:number,clues:number,guarded?:boolean}
export const sky=(r:PlayerRun):Heaven=>r.heaven??={day:0,news:[],clues:0}
export function dateOf(r:PlayerRun){
 const day=r.heaven?.day??0
 return (day>=90?'Giao Thời':SEASONS[r.seasonIdx])+' · Ngày '+(day%90+1)+' · Năm '+r.year
}
export const absolute=(r:PlayerRun)=>(r.year-1)*365+90*r.seasonIdx+(r.heaven?.day??0)
export function daysLeft(r:PlayerRun){return (r.maxAge-r.age)*365-90*r.seasonIdx-(r.heaven?.day??0)}
export function news(r:PlayerRun,msg:string){
 const h=sky(r)
 h.news.unshift(dateOf(r)+' — '+msg);h.news.length=Math.min(24,h.news.length)
 pushJournal(r,msg,'event')
}
export function seasonTurn(r:PlayerRun){
 const h=sky(r)
 if(h.seeded!=null&&absolute(r)-h.seeded>=90){
 delete h.seeded;addItem(r,'hoang_long_dan',1);news(r,'Lúa thuốc trổ bông. Dược sư đổi cả vụ lấy một Hoàng Long Đan.')
 }
 if(r.seasonIdx!==0)return
 const y=r.year
 const notice:Record<number,string>={
  4:'Lệ Thủy · Người hái thuốc tìm trẻ phụ việc ở y quán.',
  12:'Bến Vân Tân · Nước Sông Tầm dâng. Dân Cống Tam Nhịp tìm người gác đêm.',
  13:'Gia Nguyên · Đám phu chuyển đá dựng bia cho Trần Túc. Bến đò đang đợi tin.',
  17:'Thái Nhạc · Tin từ cấm địa lan đến chợ. Thương nhân và tán tu chuẩn bị rời Việt Quốc.',
  57:'Sông Tầm · Phủ nha mở kho lưu trữ. Có thể đối chiếu lại vụ mười ba tiếng mõ.'
 }
 if(notice[y])news(r,notice[y])
 for(const book of Object.values(r.books??{})){
  const w=book.world
  if(w&&!w.done&&w.due===y)news(r,'Đến hẹn · '+(LOCATIONS.find(x=>x.id===w.site)?.name??w.site)+' · xem bản đồ để gặp lại người cũ.')
 }
 if(y%5===4){
 h.warUntil=y+2;h.guarded=false
 news(r,'Trống dồn ngoài ải. Đường về Gia Nguyên bị cắt trong hai năm, giá thuốc tăng.')
 }
 if(h.warUntil===y){
 delete h.warUntil
 const p=r.atlas?.prosperity
 if(p)p.gia_nguyen=Math.max(-2,Math.min(2,(p.gia_nguyen??0)+(h.guarded?1:-1)))
 news(r,h.guarded?'Đoàn lương qua ải. Chợ Gia Nguyên mở lại.':'Không người tiếp tế, kho lương cháy. Dân bỏ chợ Gia Nguyên.')
 }
 if(y%7===0&&r.kin?.partner!=null){
 const k=r.kin,i=k.partner!
 k.trust[i]=Math.max(0,k.trust[i]-1)
 news(r,'Lâu ngày xa cách, thư nhà thưa dần. Tình thân giảm một bậc.')
 }
 if(y%10===0&&r.sectId){
 r.contribution+=5
 news(r,'Tân trưởng lão tra lại sổ môn phái. Công cũ được ghi thêm năm điểm.')
 }
 if(y%20===0&&!r.flags.includes('revived_art')){
 r.flags.push('revived_art');news(r,'Bản dẫn khí cũ được giải nghĩa. Từ nay tu luyện nhanh hơn 5%.')
 }
}
export function passDays(r:PlayerRun,days:number){
 if(!Number.isSafeInteger(days)||days<0||days>=daysLeft(r)||r.ending)return false
 const h=sky(r)
 while(days>0){
 const span=(r.seasonIdx===3?95:90)-h.day
 if(days<span){h.day+=days;break}
 days-=span;h.day=0;advanceSeason(r)
 }
 return true
}
export type Task='interlude'|'plant'|'trace'|'escort'|'month'
export function task(r:PlayerRun,kind:Task){
 if(occupied(r)||((kind==='trace'||kind==='escort')&&r.locationId!=='gia_nguyen'))return false
 const h=sky(r)
 const days={interlude:360-r.seasonIdx*90-h.day,plant:2,trace:3+h.clues*2,escort:15,month:30}[kind]
 if(days<=0)return false
 if(kind==='plant'&&(h.seeded!=null||r.linhThach<3)||kind==='trace'&&h.clues>=3||
 kind==='escort'&&(!h.warUntil||h.guarded||h.warUntil<=r.year||absolute(r)+days>=(h.warUntil-1)*365))return false
 if(!passDays(r,days))return false
 if(kind==='interlude')news(r,'Năm ngày giữa hai mùa. Sương đã tan, tiếng mái chèo trở lại.')
 if(kind==='plant'){h.seeded=absolute(r);r.linhThach-=3;news(r,'Đã gieo hạt bên bờ. Đợi ít nhất một mùa đến kỳ thu hoạch.')}
 if(kind==='trace'){
 news(r,['Dấu chân trên bùn dẫn tới bến cũ.','Trong kho có nửa tờ vận đơn, trên giấy còn mùi thuốc.','Ghép đủ vận đơn, chủ thuyền trả tám linh thạch.'][h.clues++])
 if(h.clues===3)r.linhThach+=8
 }
 if(kind==='escort'){h.guarded=true;r.rep.giang_ho+=3;news(r,'Thuyền lương vào được bến. Danh vọng +3.')}
 if(kind==='month'){r.tuVi+=5*r.stage;news(r,'Tĩnh tọa ba mươi ngày, tu vi +'+5*r.stage+'.')}
 return true
}
export function compatible(route:Route,l:Life){
 if(!l?.s||!Array.isArray(l.history)||!Array.isArray(l.seen)||!l.version)return
 if(!route.nodes.some(x=>x.id===l.id)&&!route.endings.some(x=>x.ending_id===l.id))return
 if(l.version!==route.version&&l.version.split('.')[0]!==route.version.split('.')[0])return
 const s={...structuredClone(route.initial_state),...l.s}
 if(!s.exhibits&&['ben_song_khong_ten','muoi_ba_tieng_mo'].includes(route.arc_id)){
 const recorded=l.history.map(h=>h.text).join(' ')
 s.clues=l.seen.filter(id=>inserts(route,id).some(e=>recorded.includes(e.seeded_evidence[0])))
 s.exhibits=[...new Set(s.clues.flatMap((id:string)=>inserts(route,id).filter(e=>recorded.includes(e.seeded_evidence[0])).map(e=>e.subending_id)))]
 }
 return {...l,version:route.version,s}
}
// A linked scene and its effect share one persisted PlayerRun.
export function recordLife(r:PlayerRun,arc:string,l:Life,prev?:Life){
 if(!r.incarnation||r.incarnation!==l.s.owner||!l.session||occupied(r))return false
 const saved=r.books?.[arc]
 if(prev&&(saved&&saved.session!==prev.session||l.session!==prev.session||
 (saved?.revision??prev.revision??0)+1!==l.revision))return false
 if(!prev&&(l.transition||l.revision))return false
 const tr=l.transition
 if(tr){
 const d=tr.delta
 const key=tr.key
 if(r.receipts?.includes(key)||d.item&&!Object.hasOwn(ITEMS,d.item)||r.linhThach+(d.stones??0)<0||r.tuVi+(d.training??0)<0)return false
 // A choice is paid only once per incarnation, even after restarting the book.
 const [owner,route,session,node,choice]=JSON.parse(key)
 if(owner!==r.incarnation||route!==arc||session!==l.session||node!==prev?.id)return false
 const once=JSON.stringify([r.incarnation,arc,node,choice])
 if(!r.receipts?.includes(once)){
 r.linhThach+=d.stones??0;r.rep.giang_ho+=d.renown??0;r.tuVi+=d.training??0
 if(d.item)addItem(r,d.item,1)
 if(d.flag&&!r.flags.includes(d.flag))r.flags.push(d.flag)
 ;(r.receipts??=[]).push(once)
 }
 ;(r.receipts??=[]).push(key)
 }
 ;(r.books??={})[arc]=structuredClone(l)
 return true
}