import type {PlayerRun} from './types'
import {assess,type Exhibit,type RecordLayers} from './dossier'
import {randomStream,plan} from './arcade/procedural'
import {occupied} from './world'
import {enoughTime} from './world'
import type {Game} from './nghe'

export const titles=['Điều tra','Giám bảo','Đấu giá']
export const prompts=['Kéo chỉ từ lời khai sang vật chứng trái ngược. Chọn ba thẻ liên quan để lập án.','Xoay kiếm, dịch đèn rồi soi từng phần. Còn lại gì bên dưới lớp gỉ?','Đọc cử chỉ hai nhà buôn. Giá cao nhất giữ đến khi gõ búa.']
export const source='trs_bltt_nghiep_hoa_kiem'
export type Lot={key:number;source:string;seed:number;known?:boolean;report?:RecordLayers;closed?:boolean;price?:number}
export type Ledger={lot?:Lot;owned:Lot[];memory:number;cases:RecordLayers[];debt:boolean}
export type Table={lot:Lot;turn:number;seen?:boolean;clues:string[];links:string[];slots:string[];price:number;lead:boolean;bluff:boolean;collude:boolean;note:string;done:string;win:boolean;cost:number;angle:number;light:number}
export type Act={op:string;id?:string;other?:string;angle?:number;light?:number}
export function facts(l:Lot){
 const v=l.seed%3,rand=randomStream(l.seed)
 return {v,spirit:v!==1,who:['Ngụy','Lan','Tề'][v],hour:['canh một','canh hai','canh ba'][v],part:['chuôi','lưỡi','chắn tay'][v],limit:13+Math.floor(rand()*12),angle:[-35,0,35][v]}
}
export function cards(l:Lot){
 const {who,hour,part,v}=facts(l),other=['Lan','Tề','Ngụy'][v]
 const data:Record<string,Exhibit>={}
 function add(id:string,slot:number,title:string,word:string,body:string){data[id]={slot,title,word,body,date:hour}}
 add('alibi',0,'Lời người giữ lò',other,'“'+who+' không vào kho. Tôi giữ chìa suốt đêm.”')
 add('key',0,'Sổ giao chìa',who,'Chìa kho chỉ giao cho '+who+'. Dấu son còn dính sợi bấc.')
 add('wax',0,'Dấu sáp',who,'Vân tay trên khóa trùng ngón cái của '+who+'.')
 add('dawn',1,'Lời lái buôn','sáng sớm','“Trời sáng tôi mới nghe tiếng búa. Trước đó kiếm còn nguyên.”')
 add('bell',1,'Phiếu tuần',hour,'Tuần đinh ghi tiếng búa ở kho đúng '+hour+'.')
 add('oil',1,'Đèn đo canh',hour,'Vảy thép chìm trong dầu ở vạch '+hour+'.')
 add('oath',2,'Lời thợ bạc','vỏ','“Chỉ sửa vỏ thôi. Xin đừng báo phường, con tôi đang học việc.”')
 add('file',2,'Bụi đồng',part,'Mạt đồng còn nóng rơi từ '+part+' xuống tấm lót.')
 add('rub',2,'Bản chà than',part,'Dưới nét khắc ở '+part+' còn hai vết giũa song song.')
 return data
}
const paths=[['key','bell','file'],['wax','oil','rub']]
export function start(r:PlayerRun,id:number,free:boolean,level?:number,seed?:number,lab=false){
 if(!Number.isInteger(id)||id<12||id>14||occupied(r)||r.arts?.game||!free&&(!enoughTime(r,1)||r.spirit<3))return
 const t:import('./nghe').Arts=r.arts??={rank:Array(12).fill(0),seq:0,note:''}
 if(!free&&!t.market?.lot?.closed&&((id===12&&t.market?.lot?.report)||(id===13&&t.market?.lot?.known)))return
 const key=++t.seq,p=plan(r,id,key,level,seed,lab)
 const old=t.market?.lot
 const lot:Lot=old&&!old.closed?structuredClone(old):{key,source,seed:p.seed}
 const table:Table={lot,turn:0,clues:[],links:[],slots:['','',''],price:4,lead:false,bluff:false,collude:false,note:'',done:'',win:false,cost:0,angle:0,light:0}
 t.game={id,key,free,s:lot.seed%3,plan:p,a:[],table}
}
export function gesture(t:Table,memory:number){
 const f=facts(t.lot),cap=f.limit+memory*2+(t.bluff?2:0)
 const step=1+(t.lot.seed+t.turn*7)%4
 return {cap,step,tell:t.price+step>cap?'Lan siết túi tiền. Tề quay mặt đi.':t.turn%3===f.v?'Lan gõ hai tiếng. Tề cũng gõ hai tiếng.':'Tề đã lấy thêm một thỏi bạc.',signal:t.turn%3===f.v}
}
export function act(r:PlayerRun,key:number,turn:number,a:Act){
 const arts=r.arts,g=arts?.game,t=g?.table
 if(!arts||!g||!t||g.key!==key||t.turn!==turn||occupied(r))return
 const m:Ledger=arts.market??{owned:[],memory:0,cases:[],debt:false}
 const {lot}=t,f=facts(lot),op=a.op,id=a.id??''
 if(op==='exit'&&!t.done){
 if(!g.free&&t.turn>0){
 t.win=false;t.done=g.id===14?'Rời phiên, giữ vốn.':'Bỏ dở · tâm ma +2'
 if(g.id===14)lot.closed=true
 t.turn++;return
 }
 delete arts.game;return
 }
 if(t.done){
 if(op!=='claim'||!g.free&&(!enoughTime(r,1)||r.spirit<3||r.linhThach<t.cost))return
 delete arts.game
 arts.note=titles[g.id-12]+' · '+t.done
 if(g.free){arts.note+=' · Luyện thử';return}
 arts.market=m;m.lot=lot;r.spirit-=3;r.linhThach-=t.cost
 if(g.id===12&&lot.report){
 m.cases.push(lot.report)
 if(!t.win)m.memory++
 }
 if(g.id===14){
 if(t.bluff){m.memory++;m.debt=true}
 if(t.win){lot.price=t.cost;m.owned.push(structuredClone(lot));if(f.spirit)r.practiceBonus=Math.max(r.practiceBonus??0,2)}
 }
 if(t.win){arts.rank[g.id]=(arts.rank[g.id]??0)+1;r.tuVi=Math.min(r.tuViMax,r.tuVi+Math.ceil(r.tuViMax*.04*(1+Math.max(0,(g.plan?.level??0)-(g.plan?.base??0))*.25)))}
 else if(g.id!==14)r.gauges={...r.gauges,tam_ma:Math.min(100,(r.gauges?.tam_ma??0)+2)}
 return arts.note
 }
 const end=(win:boolean,msg:string)=>{t.win=win;t.done=msg}
 if(g.id===13){
 if(op==='scan'){
 if(!['chuôi','lưỡi','chắn tay'].includes(id)||!Number.isFinite(a.angle)||!Number.isFinite(a.light)||t.clues.length>=4)return
 t.angle=a.angle!;t.light=a.light!
 const lit=Math.abs(t.angle+t.light-f.angle)<16
 const result=!lit?'Ánh phản chiếu che mất vết khắc.':id===f.part?(f.spirit?'Vết rạn phát sáng ngược chiều đèn. Có nhịp đập.':'Vết rạn câm. Dưới đồng là đất nung.'):'Lớp gỉ quét đè lên vết giũa mới.'
 if(lit&&id===f.part)t.seen=true
 t.clues.push(id+' · '+result)
 }else if(op==='soul'||op==='fake'){
 if(!t.seen&&t.clues.length<4)return
 const ok=(op==='soul')===f.spirit
 lot.known=ok
 end(ok,ok?(f.spirit?'Vỏ giả, kiếm hồn thật.':'Bản đúc rỗng, không có hồn.'):'Nhận sai lõi kiếm. Tâm ma +2.')
 }else return
 }else if(g.id===12){
 const c=cards(lot),b=a.other??''
 if(op==='link'){
 if(!Object.hasOwn(c,id)||!Object.hasOwn(c,b)||id===b||c[id].slot!==c[b].slot||c[id].word===c[b].word)return
 const pair=[id,b].sort().join(':')
 if(t.links.includes(pair)||[id,b].includes(t.note))return
 t.links.push(pair)
 if(t.links.length===3){
 const proof=t.links.flatMap(y=>y.split(':'))
 const intact=paths.find(path=>path.every(x=>proof.includes(x)))??paths[0]
 t.note=paths.flat().find(x=>!intact.includes(x)&&!proof.includes(x))??''
 }
 }else if(op==='pick'){
 if(!Object.hasOwn(c,id)||!t.links.some(x=>x.split(':').includes(id)))return
 t.slots[c[id].slot]=id
 }else if(op==='judge'){
 if(t.slots.includes(''))return
 const proof=[...new Set(t.links.flatMap(x=>x.split(':')))]
 const ok=assess(c,paths,{found:proof,slots:t.slots})
 const statement=(ids:string[])=>ids.map(x=>c[x].word).join(' · ')
 lot.report={truth:statement(paths[0]),public:statement(t.slots),original:statement(t.slots),proof,memory:{[f.who]:'Tôi đã thay '+f.part,thợ:'Tôi nhận tiền để im lặng.'}}
 end(ok,ok?'Phá án. Có thể tố thông đồng khi đấu giá.':'Án oan. Người bị quy tội ghi nhớ tên bạn.')
 }else return
 }else{
 const {cap,step,signal}=gesture(t,m.memory)
 if(op==='leave'){lot.closed=true;end(false,'Rút khỏi phiên, giữ nguyên vốn.')}
 else if(op==='expose'&&!t.collude&&signal&&lot.report&&lot.report.public===lot.report.truth){t.collude=true;t.price=Math.max(3,t.price-3);t.note='Tề rời bàn. Lan không còn người đẩy giá.'}
 else if(['bid','jump','bait','wait'].includes(op)){
 const amount=op==='jump'?6:op==='bid'?2:op==='bait'?1:0
 if(amount&&t.price+amount>r.linhThach&&!g.free||op==='bait'&&t.bluff)return
 if(op==='bait')t.bluff=true
 if(amount){t.price+=amount;t.lead=true}
 const counter=t.price+step+(signal&&!t.collude?2:0)
 if(counter<=cap-(t.collude?5:0)){t.price=counter;t.lead=false;t.note='Lan nâng lên '+counter+' linh thạch.'}
 else if(t.lead){lot.closed=true;t.cost=t.price;end(true,'Gõ búa · '+t.cost+' linh thạch. '+(f.spirit?'Kiếm hồn trợ phá cảnh.':'Lõi rỗng.'))}
 else t.note='Không ai nâng giá.'
 }else return
 if(t.turn>=7&&!t.done){lot.closed=true;end(false,'Hết tám vòng. Nhà khác lấy kiếm.')}
 }
 t.turn++
}
export function order(g:Game){
 const ids=Object.keys(cards(g.table!.lot)),roll=randomStream(g.table!.lot.seed)
 for(let i=ids.length-1;i>0;i--){const j=Math.floor(roll()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 return ids
}
