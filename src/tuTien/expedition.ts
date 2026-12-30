import data from './expedition.json'
import type {PlayerRun,SixStatKey} from './types'
export const {gear,towns,edges,realms}=data
export type Journey={town?:string,owned:string[],methods?:string,treasures?:string,rank:Record<string,string>,active?:string,cargo?:number,claims:string[],message?:string}
export const empty=():Journey=>({owned:[],rank:{},claims:[]})
export const power=(r:PlayerRun,k:string)=>[r.journey?.methods,r.journey?.treasures].reduce<number>((n,id)=>n+(id?gear.find(x=>x.id===id&&x.kind===k)?.power??0:0),0)
export function effect(x:typeof gear[number]){
 const p=x.power
 return ({a:'Công +'+5*p,d:'Thủ +'+4*p,c:'Kiểm định +'+p,v:'Né +'+3*p+'%',h:'Hồi '+3*p+' thể lực/mùa',w:'Công nhật +'+3*p,r:'Tu luyện +'+8*p+'%' } as Record<string,string>)[x.kind]
}
export const systems=[...new Set(realms.map(x=>x.sys))]
const stats:SixStatKey[]=['can_co','nhuc_than','than_thuc','than_phap','ngo_tinh','khi_van']
export const titles=['Pháp tu','Võ học','Thi khôi','Võ phu','Luyện khí sĩ','Tu chân','Cổ thần','Tu Man','Tiên tộc','Cổ sư','Cổ tiên','Thông Thiên','Thể bất tử','Luyện khí chi thân','Bỉ ngạn','Hồn sủng sư','Hồn sủng','Bán ma hóa','Nghi lễ sinh tồn','Giang hồ','Thương nghiệp','Yêu sinh']
export function trial(r:PlayerRun,sys:string){
 const i=systems.indexOf(sys),line=realms.filter(x=>x.sys===sys)
 const prev=line.find(x=>x.id===r.journey?.rank[sys])
 const next=prev?line.filter(x=>prev.next.includes(x.id)):line.filter(x=>!line.some(y=>y.next.includes(x.id)))
 const level=prev?line.indexOf(prev)+1:0
 const stat=stats[[0,1,2,1,4,2,1,0,4,5,2,0,1,1,4,2,5,1,5,3,4,3][i]]
 const j=r.journey
 const preparation:[string,boolean][]=[
 ['Dẫn khí bằng công pháp',!!j?.methods],['Giữ nửa thể lực',r.hp*2>=r.hpMax],['Dùng bảo vật làm vật dẫn',!!j?.treasures],
 ['Giữ 80% thể lực',r.hp*5>=4*r.hpMax],['Tụ đủ 60% linh lực',r.spirit*5>=3*r.spiritMax],
 ['Tĩnh tu tại quê nhà (rời thương lộ)',!j?.town],['Thể lực sung mãn',r.hp===r.hpMax],['Hiến 5 thể lực',r.hp>5],
 ['Song tu với công pháp và bảo vật',!!j?.methods&&!!j.treasures],['Sưu tập hai bảo vật',(j?.owned.filter(id=>gear.some(g=>g.slot==='treasures'&&g.id===id)).length??0)>=2],
 ['Đã nhập đạo Cổ sư',!!j?.rank.ccn_co_su],['Đầy linh lực',r.spirit===r.spiritMax],['Đầy thể lực',r.hp===r.hpMax],
 ['Hiến 3 thể lực',r.hp>3],['Đã luyện khí chi thân',!!j?.rank.bltt_luyen_khi_chi_than],
 ['Tu luyện nơi đất khách',!!j?.town],['Đã nhập đạo Hồn sủng sư',!!j?.rank.sm_hon_sung_su],
 ['Đã nhập đạo Hồn sủng',!!j?.rank.sm_hon_sung_chung_toc],['Hành lễ mùa xuân',r.seasonIdx===0],
 ['Ghé một bến thương lộ',!!j?.town],['Mang một kiện trà',!!j?.cargo],['Tìm vùng dồi dào',!!j?.town&&market(r,j.town).supply===1]]
 const [need,ready]=preparation[i]
 const cost=5+i%5+level*3,spirit=2+i%7+level,dc=10+i%3+level
 return {need,ready,stat,next,cost,spirit,dc,bonus:Math.floor(r.stats[stat]/2)+r.stage+power(r,'c'),level}
}
export function market(r:PlayerRun,id:string){
 const idx=towns.findIndex(t=>t.id===id)
 const phase=((r.year-1)*4+r.seasonIdx+idx*3)%8
 const supply=phase<2?-1:phase>=5?1:0
 const price=16+idx%6-5*supply
 return {price,supply,pay:7+(towns[idx]?.hub?4:0)+2*supply+3*power(r,'w')}
}
export function fare(r:PlayerRun,id:string){
 const from=r.journey?.town
 if(id===from||!towns.some(t=>t.id===id))return
 const edge=edges.find(x=>x.a===from&&x.b===id||x.both&&x.b===from&&x.a===id)
 const time=edge?.time??(from?4:1)
 return {time,cost:(edge?2:from?5:3)*time-market(r,id).supply,label:edge?.name??'Theo thương đoàn'}
}
export type Order='visit'|'work'|'buy'|'sell'|'equip'|'trial'|'leave'
export function act(r:PlayerRun,op:Order,id:string,die:number){
 if(r.activeEvent||r.activeCombat||r.ending)return
 const j=r.journey??empty(),m=market(r,j.town??'')
 let time=1,cost=0,msg='',apply=()=>{}
 if(op==='visit'){
 const f=fare(r,id);if(!f)return
 time=f.time;cost=f.cost;msg=f.label+' · '+towns.find(t=>t.id===id)!.name
 apply=()=>{j.town=id}
 }else if(op==='equip'){
 const x=gear.find(g=>g.id===id);if(!x)return
 const known=j.owned.includes(id)
 if(known){cost=0;time=0}else cost=12*x.power
 msg=x.name+' · '+effect(x)
 apply=()=>{if(!known)j.owned.push(id);if(x.slot==='methods')j.methods=id;else j.treasures=id}
 }else if(op==='trial'){
 const x=realms.find(v=>v.id===id);if(!x)return
 const t=trial(r,x.sys)
 if(!t.ready||!t.next.includes(x)||r.spirit<t.spirit)return
 cost=t.cost
 const won=die+t.bonus>=t.dc
 msg=x.name+' · '+die+' + '+t.bonus+' / '+t.dc+(won?' · Thành công':' · Thất bại')
 apply=()=>{if(x.sys==='cm_tu_man')r.hp-=5
 if(x.sys==='bltt_luyen_khi_chi_than')r.hp-=3
 r.spirit-=t.spirit;if(won){j.active=x.sys;j.rank[x.sys]=id}}
 }else if(!j.town)return
 else if(op==='leave'){apply=()=>{delete j.town};msg='Trở về đại bản đồ'}
 else if(op==='work'){cost=-m.pay;msg='Làm công'}
 else if(op==='buy'&&!j.cargo){cost=m.price;apply=()=>{j.cargo=m.price};msg='Mua trà'}
 else if(op==='sell'&&j.cargo){cost=2-m.price;apply=()=>{delete j.cargo};msg='Bán trà'}
 else return
 if(cost>r.linhThach||Math.floor((r.seasonIdx+time)/4)>=r.maxAge-r.age)return
 r.journey=j;r.linhThach-=cost;apply()
 j.message=msg+' · '+(-cost)+' linh thạch · '+time+' mùa'
 return time
}
