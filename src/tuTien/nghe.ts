import {exercise} from './practice'
import {progress} from './river'
import type {PlayerRun} from './types'
import {occupied,enoughTime} from './world'
export const names=['Dẫn khí ngũ hành','Trận đồ dẫn khí','Điều khí đột phá','Bắt nhịp linh tức','Kết ấn','Thiên kiếp','Chuyên tu đạo lộ','Bến Đèn Trôi','Lò Song Ấn','Không Bỏ Lại Ai','Mộc nhân','Tâm ma']
export type Game={table?:import("./fair").Table;plan?:import('./arcade/procedural').Plan,arc?:import('./arcade/stage').State,id:number,s:number,a:number[],free:boolean,key:number}
export type Arts={market?:import("./fair").Ledger;game?:Game,rank:number[],seq:number,note:string}
const elements=['Mộc','Hỏa','Thổ','Kim','Thủy']
export function view(r:PlayerRun,g:Game){
 const {id,s,a}=g,n=a.length,last=a[n-1],extra=Number(r.stats.than_thuc>=8)
 let keys:string[]=[],hint='',state='',win=false,fail=false,graph:number[]=[],grid=0,quality=1
 const route=(x:number,y:number,w:number)=>Math.abs(x%w-y%w)+Math.abs(Math.floor(x/w)-Math.floor(y/w))===1
 if(id===0){
 keys=[...elements,'Xả khí']
 hint='Mộc → Hỏa → Thổ → Kim → Thủy → Mộc. Đi cách một là khắc. Xả sau ba nhịp hoặc nối đủ sáu để tăng tu vi.'
 let pos=s,h=0,k=0
 for(const x of a)if(x<5){const diff=(x-pos+5)%5;h+=diff===1?0:diff===2?2:1;k++;pos=x;graph.push(h)}
 state=elements[pos]+' · '+k+'/6 · nghịch khí '+h+'/'+(3+extra)
 fail=h>=3+extra||last===5&&k<3;win=!fail&&(last===5||k>=6);quality=k>=6?2:1
 }else if(id===1){
 grid=4
 const blocks=[6,9,5][s],beads=[3,12],trail=[0,...a]
 keys=Array.from({length:16},(_,i)=>i===(last??0)?'◉':i===blocks?'▩':trail.includes(i)?'·':beads.includes(i)?'珠':i===15?'门':[2,8,14].includes(i)?'火':'○')
 const cost=n+a.filter(i=>[2,8,14].includes(i)).length
 const gems=beads.filter(i=>a.includes(i)).length
 hint='Đi ngang dọc từ ◉. Nhặt châu 珠 rồi tới 门. Lửa 火 tốn hai bước. Có thể quay lại.'
 state='Châu '+gems+'/2 · còn '+(15+extra-cost)+' bước'
 fail=a.some((x,i)=>x===blocks||!route(trail[i],x,4))||cost>15+extra
 win=!fail&&last===15&&gems>=1;quality=gems||1;fail||=!win&&cost>=15+extra
 }else if(id===2){
 keys=['Mở nạp','Mở xả','Hãm cả hai','Giữ van']
 hint='Nạp tăng tốc, xả giảm tốc. Hãm đưa tốc độ về 0. Giữ đúng vùng hai nhịp.'
 let p=2,v=0,h=0
 for(const x of a){v=x===2?0:Math.max(-3,Math.min(3,v+(x===0?1:x===1?-1:0)));p+=v;graph.push(p);h=Math.abs(p-6-s)<=1?h+1:0}
 state='Áp '+p+' · đà '+v+' · đích '+(5+s)+'–'+(7+s)+' · ổn định '+h+'/2'
 win=h>=2;fail=p<0||p>11||!win&&n>=9+extra
 }else if(id===3){
 keys=['Chạm khi vòng sáng đầy','Thở nông']
 hint='Theo vòng sáng. Chạm gần đỉnh lấy 2 điểm hoặc thở nông an toàn lấy 1. Cần 7 điểm trong 5 nhịp.'
 let score=a.reduce((v,x)=>v+x,0)
 state='Nhịp '+n+'/5 · '+score+'/7';win=score>=7;fail=!win&&n>=5
 }else if(id===4){
 grid=3;keys='乾坎艮震中巽離坤兌'.split('')
 const order=[[0,1,4,7,8],[2,5,4,3,6],[8,7,4,1,0]][s]
 const cut=a.findIndex((x,i)=>order[i]!==x)
 hint='Nhớ rồi kéo qua các ấn, hoặc chạm từng ô. '+(!n?order.map(x=>keys[x]).join(' → '):'')
 state=cut<0?'Nét '+n+'/5':('Đứt ở nét '+(cut+1)+' · cần '+keys[order[cut]])
 fail=cut>=0;win=!fail&&n===5;quality=2
 }else if(id===5){
 keys=['Đông','Giữa','Tây','Đón sét']
 const cloud=[1,2,3].map((_,i)=>1+(s+i)%3)
 hint='Mây từ đông sang tây · '+cloud.join(' → ')+'. Chia '+(6+extra)+' khiên. Giữ hai hướng để qua, ba hướng lấy toàn công.'
 const shield=cloud.map((_,i)=>a.filter(x=>x===i).length)
 const safe=shield.filter((x,i)=>x>=cloud[i]).length
 state='Khiên '+shield.join(' / ')+' · chặn '+safe+'/3'
 if(last===3||n===6+extra){win=safe>=2;fail=!win;quality=safe-1}
 }else if(id===6){
 const e=exercise({...r,pathId:r.pathId??'phap_tu',rngState:s},a)
 keys=e.keys;hint=(r.pathId?'':'Chưa nhập đạo · thử Pháp tu. ')+e.help
 state=e.state;win=e.done&&e.ok;fail=e.done&&!win
 }else if(id===7){
 keys=['Chèo trái','Thả trôi','Chèo phải']
 hint='Vào làn có đèn. Xoáy đẩy sau khi chèo, ra bờ mất đèn. Cứu hai trong năm chặng.'
 let pos=1,light=0
 const wind=[0,1,-1,0,0]
 for(let i=0;i<n;i++){pos+=a[i]-1+wind[i];if(pos===(s+i)%3)light++;graph.push(pos)}
 state='Thuyền '+(pos+1)+' · đèn '+(n<5?1+(s+n)%3:'–')+' · dòng '+(['←','·','→'][1+wind[n]]??'–')+' · cứu '+light
 fail=pos<0||pos>2||n===5&&light<2;win=n===5&&!fail;quality=light>=3?2:1
 }else if(id===8){
 keys=['Võ hỏa','Văn hỏa','Hạ nhiệt','Ấn kiếm','Ấn sen']
 let heat=20+s*3,res=0,pot=0
 for(const x of a){heat+=res+[22,9,-16,0,0][x];res=[7,3,-4,0,0][x];graph.push(heat/10);if(heat>=40&&heat<=79)pot++}
 hint='Võ +22 dư 7, văn +9 dư 3, hạ −16 dư −4. Lá hỏng trên 79°, rễ trên 90°. Tích 3 nhịp từ 40° rồi chốt kiếm ≥60° hoặc sen dưới 60°.'
 state=heat+'° · dư '+res+' · dược '+pot+'/3'
 win=pot>=3&&(last===3&&heat>=60||last===4&&heat<60)&&heat<=79
 fail=!win&&(heat>79||heat<0||n>=8+extra||last>=3)
 }else if(id===9){
 grid=3;const people=[1,5,7],rock=[3,4,6][s]
 keys=Array.from({length:9},(_,i)=>i===(last??0)?'◉':i===rock?'▩':i===0?'Bến':people.includes(i)&&!a.includes(i)?'Cứu':'·')
 hint='Đi ngang dọc. Tải hai người, quay về bến để trả khách. Đưa ít nhất hai người về.'
 let load=0,saved=0
 for(let i=0;i<n;i++){const x=a[i];if(!route(a[i-1]??0,x,3)||x===rock)fail=true;if(x===0){saved+=load;load=0}else if(people.includes(x)&&a.indexOf(x)===i)load++}
 state='Tải '+load+'/2 · về bến '+saved+' · còn '+(12+extra-n)+' bước'
 win=!fail&&saved>=2;quality=saved;fail||=load>2||!win&&n>=12+extra
 }else if(id===10){
 keys=['Đâm','Gạt','Chém','Thu kiếm']
 const cut=a.findIndex((x,i)=>x!==3&&x!==(s+i)%3)
 hint='Nối Đâm → Gạt → Chém theo vòng. Mở bằng '+keys[s]+'. Thu kiếm sau ba nhịp hoặc đánh trọn sáu.'
 state=a.map(x=>keys[x]).join(' → ')+(cut>=0?' · Hụt nối '+(cut+1):'')
 fail=cut>=0||last===3&&n<4;win=!fail&&(last===3||n===6);quality=n===6?2:1
 }else if(id===11){
 keys=['Công','Thủ','Biến']
 const predict=(i:number)=>i>1&&a[i-1]===a[i-2]?(a[i-1]+1)%3:i?a[i-1]:s
 let pts=0
 for(let i=0;i<n;i++){const diff=(a[i]-predict(i)+3)%3;pts+=diff===1?1:diff===2?-1:0}
 hint='Thủ thắng Công, Biến thắng Thủ, Công thắng Biến. Bóng chép lượt trước, gặp hai lần lặp sẽ đổi sang khắc chế.'
 state='Bóng sắp '+keys[predict(n)]+' · lợi thế '+pts+' · lượt '+n+'/6'
 win=pts>=3;fail=!win&&(pts<=-2||n>=6+extra)
 }
 return {keys,hint,state,win,fail,graph,grid,quality}
}
export function open(r:PlayerRun,id:number,free:boolean){
 if(!free&&id===8&&(progress(r).shards<2||progress(r).gift))return
 if(!free&&id===6&&!r.pathId)return
 if(occupied(r)||r.arts?.game||!names[id]||!Number.isInteger(id)||!free&&(!enoughTime(r,1)||r.spirit<3))return
 const t:Arts=r.arts??={rank:Array(12).fill(0),seq:0,note:''}
 t.game={id,free,a:[],key:++t.seq,s:((r.rngState>>>0)+id+t.seq)%3}
}
export function play(r:PlayerRun,key:number,n:number,x:number,phase=0){
 const t=r.arts,g=t?.game
 if(!t||!g||g.key!==key||g.a.length!==n||occupied(r))return
 const v=view(r,g)
 if(x===-1&&!v.win&&!v.fail){delete t.game;return}
 if(x===-2&&!n&&!g.free&&t.rank[g.id]>=3&&[0,7,10].includes(g.id)){
 const s=g.s
 g.a=g.id===0?[(s+1)%5,(s+2)%5,(s+3)%5,5]:g.id===10?[s,(s+1)%3,(s+2)%3,3]:[[0,1,2,0,2],[1,1,0,2,2],[2,0,1,1,1]][s]
 return
 }
 if(v.fail||v.win||!Number.isInteger(x)||!v.keys[x])return
 if((g.id===1||g.id===9)&&v.keys[x]==='▩')return
 g.a.push(g.id===3?(x===1?1:phase>=.73-Number(r.stats.than_thuc>=8)*.08&&phase<=1?2:0):x)
}
export function settle(r:PlayerRun,key:number,arc?:Game["arc"]){
 const t=r.arts,g=t?.game
 if(!t||!g||g.key!==key||occupied(r))return
 const v=arc?{win:arc.done>0,fail:arc.done<0,state:arc.msg,quality:arc.done}:view(r,g)
 if(!v.win&&!v.fail)return
 delete t.game
 t.note=names[g.id]+(v.win?' · Thành công':' · Hỏng thế')+' · '+v.state
 if(g.free){t.note+=' · Luyện thử';return}
 if(!enoughTime(r,1)||r.spirit<3||g.id===8&&(progress(r).shards<2||progress(r).gift))return
 r.spirit-=3
 if(v.win){
 t.rank[g.id]++
 const gain=Math.min(Math.max(0,r.tuViMax-r.tuVi),Math.ceil(r.tuViMax*(.05+Math.min(12,r.stats.ngo_tinh)*.002)*v.quality*(g.id!==10&&g.plan?1+.25*Math.max(0,g.plan.level-g.plan.base):1)))
 r.tuVi+=gain
 t.note+=' · Tu vi +'+gain
 if(g.id===0&&v.quality===2)r.gauges={...r.gauges,tam_ma:Math.max(0,(r.gauges?.tam_ma??0)-3)}
 if(g.id===1&&v.quality===2&&!r.flags.includes('array_'+r.stage))r.flags.push('array_'+r.stage)
 if(g.id===8){const p=r.river??=progress(r);p.shards-=2;p.forged++;p.gift=arc?.msg==='Kiếm Sen'?'both':(arc?arc.msg==='Kiếm':g.a.at(-1)===3)?'blade':'lotus'}
 if(g.id===9){const p=r.river??=progress(r);p.saved+=g.plan&&arc?arc.score:v.quality;p.voyages++}
 if(g.id===10&&!r.flags.includes('spar_'+r.stage))r.flags.push('spar_'+r.stage)
 if(g.id===11)r.gauges={...r.gauges,tam_ma:Math.max(0,(r.gauges?.tam_ma??0)-10)}
 if(g.id===7){const p=r.river??=progress(r);p.shards+=v.quality;p.voyages++}
 if([2,3,4,5,6].includes(g.id))r.practiceBonus=Math.max(r.practiceBonus??0,v.quality)
 }else r.gauges={...r.gauges,tam_ma:Math.min(100,(r.gauges?.tam_ma??0)+2)}
 return t.note
}


