import {pending,conclude,type Draft,type RecordLayers} from './dossier'
import {anatomy,permits,syncSocial} from './giangHo.ts'
import type {ContentSettings,ContentTag} from './contentSettings'
type Fields=Record<string,any>
type Rule={key:string,op:string,value:any}
type Change={set?:Fields,inc?:Record<string,number>,push_unique?:Fields,copy_from_abs_year?:string,copy_if_null_from_abs_year?:string}
type Result={partial?:boolean,world?:Delta,condition:Rule[]|'default',state_changes:Change,next:string,narrative:string}
type Choice={id?:string,action?:string,label:string,requires?:Rule[],cost?:{silver:number,time_years:number},d20_check?:{stat:string,dc:number,note:string},outcomes:Result[],state_changes?:Change}
type Scene={location?:string,actors?:string[],id:string,title?:string,year_window:number[],season_constraint?:string[],season?:string,requires:Rule[],content_tags:ContentTag[],text:string,choices:Choice[],if_missed:{summary:string,state_changes:Change}}
export type Route={arc_id:string,version:string,format:string,nodes:Scene[],actors:Fields[],initial_state:Fields,origin_hooks:Fields[],talent_hooks:Fields[],entry_nodes?:string[],perspective_contracts?:Fields[],endings:Fields[],subendings:Fields[]}
export type Delta={stones?:number,renown?:number,training?:number,item?:string,flag?:string}
export type Life={scheduled?:Life,world?:{due:number,until:number,site:string,entry:number,started:number,done?:boolean,cast?:string[],first?:string},draft?:Draft,layers?:RecordLayers,session?:string,revision?:number,transition?:{key:string,delta:Delta},axes?:Record<string,string>,version:string,id:string,s:Fields,history:{year:number,text:string,tags:ContentTag[]}[],seen:string[],verdict?:boolean,inheritance?:Fields[]}
export const seasons=['Xuân','Hạ','Thu','Đông','Giao_Thoi']
const ops:Record<string,(a:any,b:any)=>boolean>={
 '==':(a,b)=>a===b,'!=':(a,b)=>a!==b,'>':(a,b)=>a!=null&&a>b,'<':(a,b)=>a!=null&&a<b,
 '>=':(a,b)=>a!=null&&a>=b,'<=':(a,b)=>a!=null&&a<=b,in:(a,b)=>b.includes(a),
 contains:(a,b)=>!!a?.includes(b),not_contains:(a,b)=>!a?.includes(b),not_null:a=>a!=null
}
export function meets(s:Fields,rules:Rule[]|'default'=[]){
 return rules==='default'||rules.every(({key,op,value})=>ops[op](s[key],value))
}
// Explicit bridges for older V3 content. Narrative silver and ages never cross timelines.
const milestones:Record<string,Delta>={
 bskt_child_mortal_02:{training:2,flag:'memory_ferry'},
 bskt_y0_herb_02:{training:2,flag:'memory_herbs'},
 mbtm_vs_02_m1:{training:3},mbtm_tn_02_m1:{renown:1},mbtm_yt_02_m1:{training:2},mbtm_kd_02_m1:{renown:1},
 vqph_p1_nhac_loc_tu_la:{training:3},vqph_p1_phuong_thi_mat_diem:{renown:1}
}
export function validate(r:Route){
 if(typeof r.version!=='string'||!r.initial_state||!Number.isFinite(r.initial_state.abs_year)||!Number.isFinite(r.initial_state.pc_age))throw Error('Thiếu trạng thái đầu')
 if(!/^v?\d+(?:\.\d+)*(?:[-+][\w.-]+)?$/.test(r.version)||!r.arc_id||!r.endings.length||!r.origin_hooks.length||!r.talent_hooks.length)throw Error('Thiếu phiên bản hoặc điểm vào')
 const unique=(xs:string[])=>{if(xs.some(x=>!x||typeof x!=='string')||new Set(xs).size!==xs.length)throw Error('Mã thiếu hoặc trùng')}
 unique(r.subendings.map(e=>e.subending_id))
 unique(r.origin_hooks.map(e=>e.origin_id))
 unique(r.talent_hooks.map(e=>e.talent_id))
 const nodes=new Set(r.nodes.map(n=>n.id))
 for(const start of r.entry_nodes??r.origin_hooks.map(h=>h.childhood_node))if(!nodes.has(start))throw Error('Thiếu cảnh đầu '+start)
 const done=new Set<string>(r.endings.map(e=>e.ending_id))
 const ids=new Set([...r.nodes.map(n=>n.id),...r.endings.map(e=>e.ending_id)])
 if(r.format!=='orchestra_route_v3'||ids.size!==r.nodes.length+r.endings.length||!r.nodes.length)throw Error('Sai định dạng hoặc trùng mã')
 unique([...ids])
 for(const n of r.nodes){
 const [lo,hi]=n.year_window
 if(!Number.isInteger(lo)||!Number.isInteger(hi)||lo>hi||!n.choices.length||!n.text||n.content_tags.some(k=>!['gore','catastrophe','mature'].includes(k))||
 (n.season_constraint??(n.season?[n.season]:[])).some(k=>!seasons.includes(k)))throw Error('Cảnh không hợp lệ '+n.id)
 unique(n.choices.map(c=>c.id??c.label))
 for(const rules of [n.requires,...n.choices.map(c=>c.requires),...n.choices.flatMap(c=>c.outcomes.map(o=>o.condition))]){
 if(rules==null||rules==='default')continue
 if(!Array.isArray(rules)||rules.some(z=>!z||!Object.hasOwn(ops,z.op)||typeof z.key!=='string'||!z.key||z.op!=='not_null'&&!Object.hasOwn(z,'value')))throw Error('Điều kiện thiếu '+n.id)
 }
 }
 for(const n of r.nodes)for(const c of n.choices){
 if(!c.label||[c.cost?.silver??0,c.cost?.time_years??0].some((x,i)=>!Number.isSafeInteger(x)||i===1&&x<0))throw Error('Chi phí sai '+n.id)
 for(const o of c.outcomes){
 if(!o.world&&Object.hasOwn(milestones,o.next))o.world=milestones[o.next]
 if(!o.state_changes||!o.narrative||o.condition!=='default'&&!Array.isArray(o.condition))throw Error('Kết quả sai '+n.id)
 if(o.world)for(const [key,v] of Object.entries(o.world)){
 if(['item','flag'].includes(key)?typeof v!=='string'||!/^\w+$/.test(v):!['stones','training','renown'].includes(key)||!Number.isSafeInteger(v)||Math.abs(Number(v))>10000)throw Error('Hiệu ứng sai '+key)
 }
 }
 if(!c.outcomes.length||c.outcomes.some(o=>!ids.has(o.next)))throw Error('Liên kết hỏng tại '+n.id)
 }
 for(let i=0;i<r.nodes.length;i++){
 const size=done.size
 for(const n of r.nodes)if(n.choices.some(c=>c.outcomes.some(o=>done.has(o.next))))done.add(n.id)
 if(size===done.size)break
 }
 for(const n of r.nodes)if(!done.has(n.id))throw Error('Không có lối kết thúc '+n.id)
 JSON.stringify(r,(k,v)=>{
 if(['__proto__','prototype','constructor'].includes(k))throw Error('Khóa cấm')
 if(v&&typeof v==='object'&&'op' in v&&(!v.key||v.op==='in'&&!Array.isArray(v.value)))throw Error('Điều kiện sai')
 if(k==='op'&&!Object.hasOwn(ops,v))throw Error('Toán tử lạ '+v);return v})
 const sea=r.nodes.find(n=>n.id==='vqph_anh_ly_thu_hai_chien')
 if(sea&&!sea.choices.some(c=>c.action==='late_convoy')){
 const escort=structuredClone(sea.choices[0])
 escort.action='late_convoy'
 escort.label='Ở lại hộ tống đoàn thuyền cuối đến năm 41 rồi phá vây · '+escort.label
 sea.choices.push(escort)
 }
 return r
}
function change(s:Fields,c:Change={},years=0){
 const year=s.abs_year,alive=s.pc_alive
 Object.assign(s,c.set)
 for(const [k,v] of Object.entries(c.inc??{}))if(k!=='pc_age')s[k]=(s[k]??0)+v
 if(c.inc?.abs_year==null&&c.set?.abs_year==null)s.abs_year+=years
 s.abs_year=Math.max(year,s.abs_year)
 if(alive)s.pc_age=s.abs_year-s.pc_birth_year
 for(const [k,v] of Object.entries(c.push_unique??{}))s[k]=[...new Set([...(s[k]??[]),...[v].flat()])]
 if(c.copy_from_abs_year)s[c.copy_from_abs_year]=s.abs_year
 if(c.copy_if_null_from_abs_year)s[c.copy_if_null_from_abs_year]??=s.abs_year
 if(!s.pc_alive)s.pc_death_year??=s.abs_year
}
export function age(s:Fields){return s.pc_alive?s.pc_age:(s.descendant_age??18)+s.abs_year-s.pc_death_year}
export function open(n:Scene,s:Fields,t:ContentSettings){return n.content_tags.every(k=>t[k]&&(k!=='mature'||((s.heroAge??age(s))>=18&&anatomy(s).mature)))}
export function arrive(r:Route,l:Life,t:ContentSettings){
 const s=l.s
 for(let i=0;i<=r.nodes.length;i++){
 const n=r.nodes.find(x=>x.id===l.id)
 if(!n){
 const e=r.endings.find(e=>e.ending_id===l.id)
 if(!e)throw Error('Mã không tồn tại')
 l.axes=Object.fromEntries(Object.keys(e.axes??{}).map(k=>[k,s['ending_'+k]??e.axes[k]]))
 return l
 }
 if(s.abs_year<=n.year_window[1]&&!open(n,s,t))throw Error('Chương bị lọc')
 const [min,max]=n.year_window
 change(s,{},Math.max(0,min-s.abs_year))
 const allowed=n.season_constraint?.length?n.season_constraint:n.season?[n.season]:seasons
 if(!allowed.includes(s.season))s.season=allowed[0]
 if(s.season==='Giao_Thoi')s.interlude_year=s.abs_year
 s.location=n.location??s.location
 s.location_id=s.location
 if(r.arc_id==='ben_song_khong_ten')for(const a of r.actors){
 const key=a.id.replace('npc_bskt_','')+'_alive'
 if(a.death_year_default!=null&&s.abs_year>=a.death_year_default&&key in s)s[key]=false
 }
 if(s.abs_year<=max&&meets(s,n.requires)){l.seen.push(n.id)
 const items=inserts(r,n.id)
 if(items.length&&!s.clues?.includes(n.id)){
 s.exhibits=[...new Set([...(s.exhibits??[]),...items.map(e=>e.subending_id)])]
 s.clues=[...(s.clues??[]),n.id]
 l.history.push({year:s.abs_year,text:'Kẹp trong sổ · '+[...new Set(items.map(e=>e.seeded_evidence[0]))].join(' / '),tags:n.content_tags})
 }
 return l}
 if(s.abs_year<=max)throw Error('Chưa đủ điều kiện '+n.id)
 change(s,n.if_missed.state_changes)
 l.history.push({year:s.abs_year,text:n.if_missed.summary,tags:n.content_tags})
 const next=n.choices.flatMap(c=>c.outcomes).find(o=>meets(s,o.condition)&&o.next!==n.id&&(!r.nodes.some(x=>x.id===o.next)||r.nodes.some(x=>x.id===o.next&&open(x,s,t)&&meets(s,x.requires))))
 l.id=!s.pc_alive&&r.arc_id==='ben_song_khong_ten'&&!n.id.includes('postdeath')?'bskt_postdeath_entry':next?.next??''
 if(!l.id)throw Error('Thiếu nhánh bỏ lỡ '+n.id)
 }
 throw Error('Vòng lặp lịch')
}
export function begin(r:Route,origin:number,talent:number,entry:number,t:ContentSettings){
 const o=r.origin_hooks[origin],a=r.talent_hooks[talent],id=r.entry_nodes?.[entry]??o.childhood_node
 const s:Fields=structuredClone(r.initial_state)
 s.origin_id=o.origin_id;s.talent_id=a.talent_id;s.silver??=60
 s.background_catalog=o.catalog?.id;s.talent_catalog=a.catalog?.id
 for(const x of [o.catalog,a.catalog])if(x){
 s.stats??={}
 for(const [k,v] of Object.entries(x.stats??{}))if(typeof v==='number')s.stats[k]=(s.stats[k]??0)+v
 s.start_items=[...(s.start_items??[]),...(x.startItems??[])]
 }
 s.pc_birth_year??=s.abs_year-s.pc_age
 if(r.perspective_contracts)s.perspective_id=r.perspective_contracts[entry].perspective_id
 if(!r.entry_nodes)s.abs_year=r.nodes.find(n=>n.id===id)!.year_window[0]
 syncSocial(s)
 return arrive(r,{id,s,version:r.version,seen:[],history:[]},t)
}
export function attempt(r:Route,l:Life,c:Choice,t:ContentSettings,roll:number){
 if(!Number.isInteger(roll)||roll<1||roll>20)throw Error('D20 không hợp lệ')
 const n=r.nodes.find(x=>x.id===l.id)!
 if(pending(l))throw Error('Chưa xử lý di cảo')
 if(n?.id==='bskt_y0_mortal_03'&&l.verdict==null)throw Error('Chưa chốt án')
 if(n?.id==='bskt_postdeath_entry'){
 const i=n.choices.indexOf(c),cave=l.s.cave_status
 if(i<4 && ((i%2===0)!==(cave==='completed_private')||['donated_village_shelter','seized_lu_thanh'].includes(cave)))throw Error('Sai di chỉ')
 if(i===4&&!['donated_village_shelter','seized_lu_thanh'].includes(cave))throw Error('Di chỉ chưa chuyển chủ')
 }
 if(c.action&&!permits(l.s,c.action))throw Error('Không đủ năng lực')
 if(!n?.choices.includes(c)||l.s.abs_year<n.year_window[0]||l.s.abs_year>n.year_window[1]||
 (l.s.location!=null&&n.location!=null&&n.location!==l.s.location)||!open(n,l.s,t)||!meets(l.s,c.requires)||(c.cost?.silver??0)>l.s.silver)throw Error('Không thể chọn')
 if(l.seen.filter(id=>id===n.id).length>32)throw Error('Vượt giới hạn lặp')
 const a=structuredClone(l),s=a.s
 if(c.action==='late_convoy'){
 if(s.abs_year>=41)throw Error('Đoàn đã rời bến')
 a.history.push({year:41,text:'Năm '+s.abs_year+' → 41 · Mỗi mùa gió chướng lại đưa một đoàn qua eo biển. Chuyến cuối, dây neo bị chém đứt.',tags:n.content_tags})
 change(s,{},41-s.abs_year)
 }
 const bonus=c.d20_check?Number(s.stats?.[c.d20_check.stat]??0):0
 if(n.id==='bskt_end_01'&&a.verdict===false&&a.layers?.review!=='publish'){
 s.ending_legacy='slandered_corrupt_clerk'
 s.ending_family='lineage_scattered_lost_contact'
 }
 const o=c.outcomes.find(x=>meets({...s,roll:roll+bonus},x.condition))
 if(!o)throw Error('Thiếu kết quả')
 a.revision=(l.revision??0)+1
 const code=c.id??c.label
 a.transition=o.world?{key:JSON.stringify([s.owner,r.arc_id,a.session,n.id,code]),delta:o.world}:undefined
 s.last_check=c.d20_check?{die:roll,total:roll+bonus,dc:c.d20_check.dc,grade:roll+bonus>=c.d20_check.dc?'Thành công':o.partial?'Một phần':'Dưới ngưỡng'}:null
 const dest=r.nodes.find(x=>x.id===o.next)
 if(dest&&!open(dest,s,t))throw Error('Đã lọc')
 s.silver-=(c.cost?.silver??0)
 if(c.state_changes&&!o.state_changes)change(s,c.state_changes)
 change(s,o.state_changes,c.state_changes?.inc?.abs_year?0:c.cost?.time_years??0)
 if(n.id==='bskt_postdeath_entry'){
 if(o.next.includes('descendant'))s.player_relation='descendant'
 if(o.next.includes('outsider')){s.player_relation='outsider';s.secret_token_passed=false;a.inheritance=[]}
 }
 if(l.s.pc_alive&&!s.pc_alive)s.pc_death_year=s.abs_year
 syncSocial(s,o.state_changes.set)
 if(s.memoryless_rebirth)a.inheritance=[]
 if(s.tieu_ho_estranged&&o.state_changes.set?.tieu_ho_estranged)s.tieu_ho_cleared=false
 if(o.state_changes.set?.tieu_ho_cleared)s.tieu_ho_estranged=false
 if(n.id.endsWith('_end_gate')&&r.arc_id==='muoi_ba_tieng_mo'){
 s.archiveYear=Math.max(44,s.abs_year)

 }
 if(n.id==='bskt_end_01'){
 if(s.bequest==='port')s.ending_port='port_thriving_refuge_hamlet'
 if(s.bequest==='family')s.ending_family='anonymous_shelter_kept'
 if(a.layers?.review==='publish'){
 s.ending_family=s.bequest==='family'?'restored_debt_paid':'surname_restored_with_tax_burden'
 s.ending_legacy=a.verdict?'remembered_quiet_mason_guardian':'exposed_false_hero'
 }else if(a.layers?.review==='hide'){
 s.ending_family=s.bequest==='family'?'hidden_reunited':'anonymous_shelter_kept'
 if(!a.verdict)s.ending_legacy='praised_false_hero'
 }else if(a.verdict===false&&!s.bequest)s.ending_family='lineage_scattered_lost_contact'
 }
 a.id=o.next
 a.history.push({year:s.abs_year,text:c.label+'\n'+(c.d20_check?'D20 · '+roll+(bonus?' ('+bonus+')':'')+' / '+c.d20_check.dc+'\n':'')+(n.id==='bskt_end_01'&&(a.layers?.review||s.bequest)?'Thư lại kẹp tờ phụ lục vào gáy sổ. Ngoài sân, thợ đá chờ nghe tên người được khắc bia.':o.narrative),tags:[...n.content_tags,...(dest?.content_tags??[])]})
 if(s.archiveYear)a.history.push({year:s.archiveYear,text:'Năm '+s.archiveYear+' · Người giữ sổ gom những lời kể còn lại sau mùa nước lớn.',tags:[]})
 return arrive(r,a,t)
}
export function options(r:Route,l:Life,t:ContentSettings){
 return r.nodes.find(n=>n.id===l.id)?.choices.filter(c=>{
 for(const roll of c.d20_check?[1,20]:[1])try{attempt(r,l,c,t,roll)}catch{return false}
 return true
 })??[]
}
export function verdict(r:Route,l:Life){
 if(r.arc_id!=='ben_song_khong_ten')throw Error('Sai quyển')
 return conclude(l)
}
// Physical inserts are issued on entering these scenes, never on encountering an actor.
const sources:Record<string,string>={
 sub_ta_mien:'y0_mortal_02 y4_port_02 y0_herb_02',sub_bui_tu:'child_mortal_01 y0_mortal_04 y4_port_01 y0_herb_04',
 sub_a_luc:'child_mortal_02 child_herb_01 y0_herb_01',sub_a_luc_unaware:'child_mortal_02 child_herb_01 y0_herb_01',
 sub_coc_duoi:'child_mortal_02 y0_herb_02',sub_phung_khiem_chu_thua:'y0_mortal_02 y4_port_02 y0_herb_02 y17_seclusion_01',
 sub_phung_chu_thua_unpunished:'y0_mortal_02 y4_port_02 y0_herb_02 y17_seclusion_01',
 sub_doan_moc:'y0_mortal_01 child_herb_02 y4_cave_01',sub_lu_thanh:'y0_mortal_03 y4_cave_01 y0_herb_03',
 sub_dong_phu_tran_tuc:'y4_cave_02 postdeath_empty_room_ledger y17_craft_03',
 sub_mbtm_ly_co_known:'vs_05_m3 kd_04_m3 tn_04_m3 yt_05_m3',sub_mbtm_ly_co_hidden:'vs_03_m2 kd_03_m2',
 sub_mbtm_chu_tu_lan_saved:'vs_03_m2 tn_03_m2 yt_03_m2 kd_03_m2',sub_mbtm_chu_tu_lan_lost:'vs_05_m3 tn_04_m3',
 sub_mbtm_tieu_ho_cleared:'vs_05_m3',sub_mbtm_tieu_ho_estranged:'vs_07_m4',sub_mbtm_tieu_ho_quiet:'vs_12_m5 vs_13_m5_alt tn_02_m1',
 sub_mbtm_my_nuong_left:'tn_06_m4 tn_11_m4_rebuild',sub_mbtm_my_nuong_stayed:'tn_12_m5',
 sub_mbtm_winch_coop:'tn_11_m4_rebuild tn_12_m5',sub_mbtm_winch_seized:'tn_04_m3',
 sub_mbtm_ba_bay_cleared:'kd_12_m6',sub_mbtm_ba_bay_unsolved:'kd_01_m1 tn_03_m2',
 sub_mbtm_beast_migration_kept:'yt_12_m6',sub_mbtm_beast_detour:'yt_03_m2',
 sub_mbtm_false_verdict_exposed:'vs_14_m6 tn_13_m6 kd_12_m6 yt_12_m6'
}
export function inserts(r:Route,id:string){
 return r.subendings.filter(e=>sources[e.subending_id]?.split(' ').some(x=>id===(e.subending_id.startsWith('sub_mbtm')?'mbtm_':'bskt_')+x))
}
export function epilogues(r:Route,l:Life){
 const groups=new Map<string,Fields>()
 const state=l.s.archiveYear?{...l.s,abs_year:l.s.archiveYear}:l.s
 for(const e of [...r.subendings].sort((a,b)=>b.priority-a.priority)){
 const key=e.exclusion_group||e.subending_id
 if(groups.has(key)||!meets(state,e.condition))continue
 if(e.seeded_evidence?.length&&!(sources[e.subending_id]?l.s.exhibits?.includes(e.subending_id)&&l.s.clues?.some((c:string)=>l.seen.includes(c)&&inserts(r,c).includes(e)):e.seeded_evidence.some((id:string)=>l.seen.includes(id))))continue
 groups.set(key,e)
 }
 return [...groups.values()]
}
