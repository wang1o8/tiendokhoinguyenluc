import {arrive,attempt,begin,epilogues,open,type Life,type Route} from './orchestra'
import {compatible,recordLife} from './heaven'
import {computeDerived,pushJournal,rollD20FromSeed} from './engine'
import {empty,gear} from './expedition'
import {occupied} from './world'
import {edit,pending} from './dossier'
import type {PlayerRun} from './types'
import type {ContentSettings} from './contentSettings'

export const river='ben_song_khong_ten',bell='muoi_ba_tieng_mo',war='viet_quoc_phong_hoa',boat='ben_nuoc_cuoi_dong'
export const arcs=[river,bell,war,boat]
// These obituaries give a narrower year than the source scene window.
const notBefore:Record<string,number>={bskt_y17_craft_04:34,bskt_y17_craft_05:38}
export const era=(r:PlayerRun)=>r.year-13
export const gates:Record<string,{place:string,start:number,end:number,name:string,action:string}>={
 [river]:{place:'gia_nguyen',start:1,end:11,name:'Bến Lệ Thủy',action:'Giúp Tạ Miên vá lưới ở bến Lệ Thủy'},
 [bell]:{place:'van_tan',start:12,end:13,name:'Cống Tam Nhịp',action:'Lần theo tiếng mõ trên Sông Tầm'},
 [war]:{place:'thai_nhac',start:17,end:22,name:'Việt Quốc',action:'Hỏi tin đoàn người rời Việt Quốc'},
 [boat]:{place:'gia_nguyen',start:1,end:Infinity,name:'Bến nước cuối đông',action:'Nghe tiếng gõ dưới mạn thuyền'}
}
export function entryFor(r:PlayerRun,id:string){
 const trade=r.backgroundId==='gia_nguyen_thuong'||!!r.journey?.cargo
 if(id===bell)return r.pathId==='ngu_thu_tu'?2:trade?1:['kiem_tu','the_tu'].includes(r.pathId??'')?0:3
 if(id===war)return ['co_tu','ma_tu','quy_tu','dan_phu_tu'].includes(r.pathId??'')?2:trade||!r.pathId?1:0
 return 0
}
export function windowAt(r:PlayerRun,id:string){
 const gate=gates[id],l=r.books?.[id],w=l?.world
 const start=Math.max(w?.due??(l&&id!==boat?l.s.abs_year+13:gate.start),l&&!w?.done?(notBefore[l.id]??-Infinity)+13:0)
 const end=w?.until??(l?Infinity:id===war&&entryFor(r,id)===0?20:gate.end)
 const site=w?.site??gate.place
 return {site,start,end,late:r.year>end,ready:r.year>=start&&r.year<=end&&r.locationId===site&&!occupied(r),done:w?.done}
}
function siteFor(q:Route,l:Life){
 const n=q.nodes.find(n=>n.id===l.id)
 if(q.arc_id!==war||q.entry_nodes?.includes(l.id))return gates[q.arc_id].place
 const loc=n?.location??''
 if(/viet_kinh|gia_nguyen/.test(loc))return 'gia_nguyen'
 if(/yen_linh/.test(loc))return 'thach_kieu'
 if(/dao|hai_|thien_tinh_thanh/.test(loc))return 'van_tan'
 return 'thai_nhac'
}
function mark(r:PlayerRun,q:Route,l:Life,entry:number){
 const node=q.nodes.find(n=>n.id===l.id)
 const due=q.arc_id===boat?r.year:Math.max(r.year,l.s.abs_year+13,(notBefore[l.id]??-Infinity)+13,(l.s.archiveYear??-Infinity)+13)
 l.world={due,until:node&&q.arc_id!==boat?node.year_window[1]+13:Infinity,site:node?siteFor(q,l):l.world?.site??r.locationId,
 entry,started:l.world?.started??r.year,first:l.world?.first??r.incarnation,cast:node?.actors}
 // Persistent storage is JSON.
 if(!Number.isFinite(l.world.until))l.world.until=Number.MAX_SAFE_INTEGER
}
export function bindHero(r:PlayerRun,l:Life){
 const s=l.s,d=computeDerived(r),v=d.stats
 s.owner=r.incarnation;s.heroAge=r.age
 s.hero={name:r.name,path:r.pathId,stage:r.stage,background:r.backgroundId,talents:r.talentIds,place:r.locationId}
 s.stats??={}
 const values={...v,the_chat:v.nhuc_than,insight:v.ngo_tinh,fortune:v.khi_van,spirit:v.than_thuc,craft:v.can_co,thuong_nghiep:v.ngo_tinh,trinh_sat:v.than_phap,quan_sat:v.than_thuc,giao_tiep:v.khi_van}
 for(const [k,val] of Object.entries(values)){
 const bonus=Math.min(4,Math.floor(val/6)+Math.floor(r.stage/3))
 s.stats[k]=(s.stats[k]??0)-(s.linkBonus?.[k]??0)+bonus
 ;(s.linkBonus??={})[k]=bonus
 }
}
export function sceneAt(r:PlayerRun,q:Route,t:ContentSettings){
 const id=q.arc_id,gate=windowAt(r,id),old=r.books?.[id]
 if(occupied(r)||gate.site!==r.locationId||r.year<gate.start||(!old&&gate.late))throw Error('Chưa đúng nơi hoặc năm')
 const entry=old?.world?.entry??entryFor(r,id)
 let l:Life
 if(old){
 const prior=compatible(q,structuredClone(old))
 if(!prior||prior.s.owner!==r.incarnation)throw Error('Bản lưu không khớp')
 l=prior.scheduled??prior
 if(l.session!==prior.session||l.s.owner!==r.incarnation)throw Error('Sai người giữ hẹn')
 }else{
 const herb=['duoc_dong','bach_thao'].includes(r.backgroundId)||r.pathId==='dan_phu_tu'
 const origin=id===river?(r.year>=7?3:herb&&r.year>=4?1:0):id===bell?[0,2,3,4][entry]:id===war?[0,3,4][entry]:0
 const talent=id===river?(r.root?.rate===-10||!r.pathId?0:r.pathId==='ngu_thu_tu'?7:herb?3:1):id===bell?[1,2,3,4][entry]:entry
 l=begin(q,origin,talent,entry,t)
 l.session=crypto.randomUUID()
 }
 bindHero(r,l)
 if(!l.world?.done&&id!==boat&&q.nodes.some(x=>x.id===l.id)){
 const year=era(r),n=q.nodes.find(x=>x.id===l.id)!
 if(year<l.s.abs_year)throw Error('Chưa đến hẹn')
 l.s.abs_year=year
 if(l.s.pc_alive)l.s.pc_age=year-l.s.pc_birth_year
 if(year>n.year_window[1]){
 const before=l.id
 arrive(q,l,t)
 if(l.id===before)throw Error('Đã lỡ hẹn')
 }else if(!open(n,l.s,t))throw Error('Cảnh bị khóa theo tuổi hoặc bộ lọc')
 if(id===river)for(const actor of q.actors){
 const key=actor.id.replace('npc_bskt_','')+'_alive'
 if(actor.death_year_default!=null&&year>=actor.death_year_default&&key in l.s)l.s[key]=false
 }
 }
 if(!l.world||gate.late)mark(r,q,l,entry)
 return l
}
export function spoken(text:string){
 return text.replaceAll('Lần vào với tư cách Hậu duệ','Đi cùng con cháu nhà đò').replaceAll('Lần vào với tư cách Người ngoài','Đi cùng khách phương xa')
}
export function localLabel(node:string,c:Route['nodes'][number]['choices'][number],i:number){
 if(node==='bskt_y17_craft_05')return ['Chứng kiến người giữ bến trao gia phả và sổ nợ cho con cháu','Giúp người giữ bến gửi bản đồ ở quán trà','Mời A Lục đến nghe lời cuối của người giữ bến'][i]??c.label
 return spoken(c.label)
}
export function move(r:PlayerRun,q:Route,l:Life,c:Route['nodes'][number]['choices'][number],t:ContentSettings){
 const die=rollD20FromSeed(r.rngState)
 const a=attempt(q,l,c,t,die.die)
 if(l.s.pc_alive&&!a.s.pc_alive){
 const action=a.history.slice(l.history.length).find(h=>h.text.startsWith(c.label))
 if(action){
 const local=q.arc_id===river?'người giữ bến':q.arc_id===bell?'người trong lời kể':'người đồng hành'
 const line=localLabel(l.id,c,q.nodes.find(n=>n.id===l.id)!.choices.indexOf(c))
 action.text=line+action.text.slice(c.label.length).replace(/Ngươi/g,local[0].toUpperCase()+local.slice(1)).replace(/ngươi/g,local)
 }
 }
 if(c.d20_check)a.s.rollSeed=die.nextSeed
 mark(r,q,a,l.world!.entry)
 return a
}
export function finishLocal(r:PlayerRun,q:Route,l:Life){
 const end=q.endings.find(x=>x.ending_id===l.id)
 if(!end||l.world!.due>r.year||l.world!.done||q.arc_id===boat)return
 l.world!.done=true
 r.pins=r.pins?.filter(x=>x!==q.arc_id)
 const j=r.journey??=empty()
 if(j.claims.includes(q.arc_id))return
 j.claims.push(q.arc_id)
 const count=epilogues(q,l).length
 r.linhThach+=5+count;r.tuVi+=10*count;r.rep.giang_ho+=count
 if(l.axes?.port){
 const atlas=r.atlas??={prosperity:{},entries:{},reports:[]}
 atlas.prosperity.gia_nguyen=l.axes.port==='port_thriving_refuge_hamlet'?2:l.axes.port==='port_sealed_by_county'?-2:0
 }
 if(l.layers?.review==='publish'&&!r.flags.includes('registry_open'))r.flags.push('registry_open')
 pushJournal(r,end.title+' · +'+(5+count)+' linh thạch · +'+10*count+' tu vi · +'+count+' danh vọng','good')
}
// Revalidate the persisted cursor and the real clock before committing any local action.
export function saveLocal(r:PlayerRun,q:Route,next:Life,previous?:Life){
 const id=q.arc_id,old=r.books?.[id],w=windowAt(r,id)
 if(!arcs.includes(id)||occupied(r)||w.site!==r.locationId||r.year<w.start||!!old!==!!previous||!next.world||old?.world?.done)return false
 if(old&&(old.id!==previous!.id||old.session!==previous!.session||old.revision!==previous!.revision))return false
 if(!old&&w.late||old&&w.late&&next.id===old.id)return false
 if(next.world.site!==r.locationId&&next.id===old?.id)return false
 // Keep the active cursor on today's scene. Seal the future page until the player
 // returns at the appointed site. In particular no future transition pays out now.
 const wait=!!old&&next.world.due>r.year
 const record=wait?edit(old!):structuredClone(next)
 if(wait){
   record.world=structuredClone(next.world)
   record.scheduled=structuredClone(next)
   delete record.scheduled.s.rollSeed
   delete record.scheduled.scheduled
 }
 if(!recordLife(r,id,record,previous))return false
 const l=r.books![id]
 if(next.s.rollSeed!=null){r.rngState=next.s.rollSeed;delete l.s.rollSeed}
 if(old&&old.id!==next.id&&!old.scheduled&&!w.late){
 const step=id+':'+old.id
 if(!r.flags.includes(step)){
 r.flags.push(step)
 const site=q.nodes.find(n=>n.id===old.id)
 for(const actor of site?.actors??[]){
 const info=q.actors.find(x=>x.id===actor)
 if(info?.death_year_default!=null&&era(r)>=info.death_year_default)continue
 const contacts=r.contacts??={}
 contacts[actor]=(contacts[actor]??0)+1
 }
 const rewards:Record<string,string>={mbtm_vs_02_m1:'mbtm_quyen_cuoc_da_lanh',mbtm_yt_02_m1:'mbtm_giac_quan_thuy_toc',mbtm_tn_02_m1:'trs_mbtm_so_no_hai_ban_ba_hai_khau',mbtm_kd_02_m1:'mbtm_he_thong_tieng_mo_toi',bskt_child_mortal_02:'trs_bskt_chay_dong_sut_mieng',bskt_y0_mortal_03:'trs_bskt_so_ben_bia_xanh_va_ban_tinh'}
 const item=gear.find(x=>x.id===rewards[old.id])
 if(item){
 const j=r.journey??=empty()
 if(!j.owned.includes(item.id))j.owned.push(item.id)
 pushJournal(r,'Mang về · '+item.name,'good')
 }
 }
 pushJournal(r,gates[id].name+' · '+(l.world!.due>r.year?'Hẹn năm '+l.world!.due:'Đã ghi lời kể mới.'),'event')
 }
 if(!wait)finishLocal(r,q,l)
 return true
}
export function revisit(r:PlayerRun,q:Route,t:ContentSettings){
 const old=r.books?.[q.arc_id],l=sceneAt(r,q,t)
 if(!old)return l
 if(old.scheduled){
   const active=edit(l)
   active.revision=(old.revision??0)+1
   if(!windowAt(r,q.arc_id).late)active.transition=l.transition
   return active
 }
 if(!old.world||old.id!==l.id||!l.world?.done&&q.arc_id!==boat&&q.endings.some(e=>e.ending_id===l.id))return edit(l)
 return l
}
export const needsProof=(l:Life)=>pending(l)||l.id==='bskt_y0_mortal_03'&&l.verdict==null

