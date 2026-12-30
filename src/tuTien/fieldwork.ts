import data from './encounters.json'
import {LOCATIONS,SEASONS} from './data'
import {gear,empty} from './expedition'
import {occupied,enoughTime} from './world'
import type {PlayerRun} from './types'

export const actors:Record<string,string>=data.actors
export const records=data.records
const map:Record<string,string>={
 ben_song_khong_ten:'gia_nguyen',ben_do_le_thuy:'gia_nguyen',pl_thanh_nguu_tran:'that_huyen',pl_phuong_thi_thai_nhac:'thai_nhac',
 pl_gia_nguyen_ly_phu:'gia_nguyen',pl_hoang_cung_viet_kinh:'gia_nguyen',pl_thach_dien_cam_dia:'duoc_coc',
 pl_linh_thach_khoang_co_truyen_tong:'thai_nhac',pl_ngung_thuy_dao_hong_ho:'loan_tinh',pl_khoi_tinh_dao:'loan_tinh',
 pl_tieu_hoan_dao:'loan_tinh',pl_thien_tinh_thanh:'thien_tinh',pl_cuc_am_dao:'loan_tinh'
}
export function baseOf(x:typeof records[number]){
 if(x.id.includes('_mbtm_'))return 'van_tan'
 if(x.id.includes('_bskt_')&&!x.id.includes('thai_nhac'))return 'gia_nguyen'
 const k=String(x.base)
 if(LOCATIONS.some(l=>l.id===k))return k
 if(map[k])return map[k]
 if(x.world!=='pham_gioi')return 'linh_gioi'
 if(/Đầm|nước lạnh/.test(k))return 'bach_lo'
 if(/Sơn động|Linh Thú Sơn/.test(k))return 'duoc_coc'
 if(/Kính Châu/.test(k))return 'that_huyen'
 if(/quặng/.test(k))return 'thai_nhac'
 return 'thach_kieu'
}
export function reports(r:PlayerRun){
 return records.filter(x=>!r.observed?.includes(x.id)&&
 (baseOf(x)===r.locationId||!!r.journey?.town&&x.base===r.journey.town)&&
 (!x.seasons.length||x.seasons.includes(SEASONS[r.seasonIdx]))&&
 !(x.id==='cre_bskt_coc_duoi_toan_quy'&&r.year>=88))
}
export function investigate(r:PlayerRun,id:string,method:'watch'|'sponsor'){
 const x=reports(r).find(x=>x.id===id)
 if(!x||occupied(r)||!enoughTime(r,1)||!['watch','sponsor'].includes(method))return
 const fee=method==='sponsor'?8:0
 if(r.linhThach<fee||!fee&&r.spirit<4)return
 r.linhThach-=fee
 if(!fee)r.spirit-=4
 ;(r.observed??=[]).push(id)
 const links=r.contacts??={}
 links[id]=fee?2:1
 const credit=fee?3:1
 r.rep.giang_ho+=credit
 const find=gear.find(g=>x.links.includes(g.id)&&!r.journey?.owned.includes(g.id))
 if(!fee&&find)(r.journey??=empty()).owned.push(find.id)
 else if(!fee)r.tuVi+=r.stage*3
 return x.name+' · danh vọng +'+credit+(fee?' · liên hệ +2':find?' · tìm được '+find.name:' · tu vi +'+r.stage*3)
}
