import type {CombatState,PlayerRun,EnemyDef} from './types'
import {computeDerived,removeItem,rollD20FromSeed} from './engine'
import {SKILLS,ITEMS} from './data'
import {invoke,poison} from './workshop'
import {combatCrit} from './balance'
import rivals from '../../public/story/catalog/enemies.json'

export const styles=['Sơn tặc','Kiếm tu','Thể tu','Độc tu','Ma tu','Yêu thú','Thiên kiêu','Tâm ma']
export const titles=['Đường núi','Bến mưa','Thủ lĩnh','Võ đài','Giữ bến']
export const moves={hit:'Công',guard:'Thủ',shift:'Biến',breath:'Dưỡng sức',heavy:'Trọng kích',counter:'Phản kiếm',sweep:'Quét ngang',feint:'Hư chiêu',poison:'Rải độc',blood:'Huyết trảm',burst:'Tự bạo',heal:'Dùng đan',run:'Rút lui',skill:'Tuyệt kỹ',art:'Đạo thuật',relic:'Pháp bảo',pet:'Linh thú',peace:'Cầu hòa',threat:'Đe dọa',rescue:'Cứu người'}
export type Move=keyof typeof moves
export const actions:Move[]=['hit','guard','shift','breath','heavy','skill','art','relic','pet','heal','peace','threat','run','rescue']
export type Bout={ai:number,tier:number,foeQi:number,edge:number,force:number,toxin:number,plan:Move,reason:string,phase:number,history:Move[],used:Move[],rescued:number,frames:string[],last?:Move,late?:boolean,drank?:boolean,prior?:Move,kit?:Move[],round?:number}
export const fee=(m:Move)=>({heavy:6,shift:3,poison:4,relic:5,pet:4,burst:8,feint:3} as Partial<Record<Move,number>>)[m]??0
export const identities:Record<string,number>={son_tac:0,le_phi_vu:1,moc_dai_phu:3,ma_tu_tan:4,yeu_thu_cam_dia:5,thien_kiep_ao_anh:7}
export function profile(c:CombatState){
 const id=c.enemy.id
 return identities[id]??(id.startsWith('mirror_')?7:id.startsWith('spar_')?2:6)
}
export const masks=['Hắc Phong Sơn Tặc','Lệ Phi Vũ','Thiết Chưởng','Mặc Đại Phu','Ma Tu Quỷ Linh Môn','Mặc Giao Thú','Thiếu chủ áo trắng','Tâm Ma Hóa Thân']
export function init(c:CombatState,seed:number,ai=profile(c),tier=ai===7?2:ai===0?0:1):Bout{
 const b:Bout={ai,tier,foeQi:12,edge:0,force:0,toxin:0,plan:'hit',reason:'',phase:1,history:[],used:[],rescued:0,frames:[]}
 c.bout=b
 plan(b,c,seed)
 return b
}
// Planning reads only resolved actions, the rival's own state and the upcoming round.
function plan(b:Bout,c:CombatState,seed:number){
 const n=rollD20FromSeed(seed^0x7251c).die
 const hp=c.enemyHp/c.enemyMaxHp
 const phase=b.tier===2?(hp<=.32?3:hp<=.66?2:1):1
 const changed=phase!==b.phase
 b.phase=phase
 function choose(m:Move,reason:string){
  if(fee(m)>b.foeQi){b.plan='breath';b.reason='Không đủ khí cho '+moves[m]+', lấy hơi';return}
  b.plan=m;b.reason=reason
 }
 if(changed)return choose(phase===2?'heavy':'sweep','Đổi thế khi mất một phần ba máu')
 if(b.tier===2&&phase===3&&hp<.16&&b.ai===4)return choose('burst','Cạn đường lui')
 if(b.ai===0)return hp<.22&&b.tier<2?choose('run','Bị thương, tìm đường thoát'):choose(n<14?'hit':'heavy','Ép đối thủ lùi')
 if(b.ai===1)return b.force>=2?choose('heavy','Đã tích đủ hai thế'):choose(c.turn===1||n>10?'sweep':'feint','Thử chân trụ rồi đổi hướng')
 if(b.ai===2)return choose(b.force>=2?'heavy':n<10?'counter':'hit','Áp sát, đợi đối thủ chém trước')
 if(b.ai===3)return hp<.55&&!b.drank?choose('heal','Dùng lọ thuốc cuối'):choose(!b.toxin?'poison':n<=6?'shift':'hit','Giữ độc lưu lại, tránh giao kiếm lâu')
 if(b.ai===4)return choose(hp>.22&&n<14?'blood':hp<.16?'burst':'hit','Đổi máu lấy lực khi còn chịu được')
 if(b.ai===5)return choose(hp<.45?'heavy':n<7?'shift':'hit',hp<.45?'Đau kích bản năng vồ mồi':'Rình sơ hở')
 if(b.ai===6){
  const past=b.history.slice(-3)
  const often=(m:Move)=>past.filter(x=>x===m).length>=2
  return choose(often('shift')?'feint':often('guard')?'heavy':often('hit')?'counter':n<7?'sweep':'hit','Đọc ba lượt trước · '+past.map(x=>moves[x]).join(', '))
 }
 const copy=b.history.at(-1)
 const mimic:Move=copy==='guard'?'counter':copy==='heavy'||copy==='skill'||copy==='art'||copy==='relic'||copy==='pet'?'heavy':copy==='shift'||copy==='breath'?copy:'hit'
 choose(c.turn%4===0?'sweep':mimic,c.turn%4===0?'Phá vòng lặp':'Soi hành động trước · '+moves[copy??'hit'])
}
export function practice(r:PlayerRun,ai=1,tier=1):EnemyDef{
 const d=computeDerived(r)
 const base=Object.values(rivals).find(x=>identities[x.id]===ai)
 return {id:'spar_rain_'+ai,name:base?.name??masks[ai],realmLabel:titles[tier],hp:Math.round(d.atk*[3.8,8,19,10,9][tier]),atk:Math.round(r.hpMax*[.19,.15,.088,.13,.125][tier]+d.def*.45),def:Math.round(d.atk*.25),dodgePct:0,rewardTuVi:0,rewardLinhThach:0,onWinText:masks[ai]+' đã chịu thua ở bến.'}
}
export function tell(b:Bout,mind:number){
 const cue=({sweep:'Vai hạ, kiếm lùi. Nước bắn sát mặt ván.',feint:'Vai hạ, kiếm lùi. Mặt nước vẫn phẳng.',counter:'Thu kiếm về sau, mũi kiếm còn cao.',heavy:'Kiếm khí hội tụ trên lưỡi kiếm.',shift:'Thân ảnh mờ dần.',burst:'Linh khí hỗn loạn quanh đan điền!',heal:'Tay chạm túi trữ vật.',blood:'Máu rịn dọc chuôi kiếm.',poison:'Bụi xanh thoát khỏi tay áo.',breath:'Hạ tay lấy hơi.',run:'Chân sau xoay về lối thoát.'} as Partial<Record<Move,string>>)[b.plan]??'Chân trước dồn lực.'
 return cue+(mind>=12?' · '+moves[b.plan]:mind>=7?' · '+(fee(b.plan)?'vận khí':'giữ khí'):'')
}
export function blocked(r:PlayerRun,m:Move){
 const c=r.activeCombat!,b=c.bout!
 if(!actions.includes(m)||c.finished)return true
 if(m==='heal')return c.healed||r.hp>=r.hpMax||!pill(r)
 if(m==='skill'){const sk=SKILLS.find(x=>x.id===r.activeSkillId);return !sk||r.spirit<sk.costSpirit}
 if(m==='pet'&&(!r.activePetId||b.used.includes(m)))return true
 if(m==='relic'&&(!r.equipped.artifact||b.used.includes(m)))return true
 if(m==='rescue')return b.tier!==4||b.rescued>=2
 if(m==='peace')return b.tier>1||![0,1,2,6].includes(b.ai)||r.linhThach<8
 if(m==='threat')return b.ai!==0||c.enemyHp>c.enemyMaxHp*.55||b.edge<1
 if(b.tier===3&&['heavy','shift','breath','heal','relic','pet','art','skill'].includes(m)&&!b.kit?.includes(m))return true
 return r.spirit<fee(m)
}
const pill=(r:PlayerRun)=>r.inventory.find(i=>ITEMS[i.defId]?.kind==='pill'&&ITEMS[i.defId].healHp)
export function exchange(r:PlayerRun,m:Move,late=false){
 const c=r.activeCombat!
 const b=c.bout??init(c,r.rngState)
 if(blocked(r,m))return false
 const d=computeDerived(r),a=m==='art'?invoke(r):undefined
 if(m==='art'&&!a)return false
 const sk=m==='skill'?SKILLS.find(s=>s.id===r.activeSkillId):undefined
 const p=b.plan
 const roll=rollD20FromSeed(r.rngState),evade=rollD20FromSeed(roll.nextSeed)
 r.rngState=evade.nextSeed
 b.prior=p;b.last=m;b.late=late;b.frames=['prepare',late?'wait':'commit']
 b.history.push(m);b.history=b.history.slice(-6)
 c.reply=0;c.guarded=m==='guard'
 r.spirit-=sk?.costSpirit??fee(m)
 b.foeQi-=fee(p)
 if(m==='peace'||m==='threat'){
  if(m==='peace')r.linhThach-=8
  c.finished='flee';c.log.unshift(m==='peace'?'Để lại tám linh thạch, hai bên cùng thu kiếm.':'Ngươi bẻ gãy mũi đao. Đám cướp nhường đường.');return true
 }
 if(m==='rescue')b.rescued++
 if(m==='run'&&(c.enemy.id.startsWith('spar_')||roll.die+d.stats.than_phap/2>=11)){
  c.finished='flee';c.log.unshift('Rút khỏi vòng kiếm.');return true
 }
 if(m==='heal'){
  const item=pill(r)!
  removeItem(r,item.defId);c.healed=true
  r.hp=Math.min(r.hpMax,r.hp+(ITEMS[item.defId].healHp??0))
 }
 if(m==='pet'||m==='relic')b.used.push(m)
 const defend=m==='guard',dodge=m==='shift',rest=m==='breath'
 const precise=defend&&(p==='sweep'?late:p==='hit'?!late:p==='heavy'&&late)
 const missed=dodge&&(p!=='feint'||late)
 const bad=dodge&&!missed
 const attacking=['hit','heavy','skill','art','pet','relic'].includes(m)
 const isCrit=combatCrit(roll,d.critPct),isFumble=roll.die===1
 let scale=sk?.powerMult??a?.power??(m==='heavy'?1.7:m==='relic'?1.9:m==='pet'?1.5:1)
 if(m==='hit'||rest||defend)r.spirit=Math.min(r.spiritMax,r.spirit+(rest?9:defend?4:2))
 const armed=attacking&&!isFumble
 if(armed&&r.flags.includes('art_kiem_tu')){scale*=2;r.flags=r.flags.filter(f=>f!=='art_kiem_tu')}
 if(armed&&(r.river?.gift==='blade'||r.river?.gift==='both')&&!c.enemy.id.startsWith('spar_')){scale*=1.6;if(r.river.gift==='both')r.river.gift='lotus';else delete r.river.gift}
 const mod=Math.floor(d.stats.nhuc_than*.45+d.stats.than_phap*.25)+d.checkBonus
 let dmg=armed?Math.max(1,Math.round((d.atk*scale*(1+b.edge*.33)-(a&&r.pathId==='phap_tu'?0:c.enemy.def*.45))*(isCrit?1.85:Math.min(1.35,.7+(roll.die+mod)*.03))*(late?.8:1))):0
 if(attacking)b.edge=0
 if(rest||precise||missed)b.edge=Math.min(3,b.edge+(precise?2:1))
 if(precise){dmg=Math.round(d.atk*.8);b.frames.push('parry')}
 if(p==='shift'&&!late&&armed)dmg=0
 if(dodge&&late&&p!=='feint')b.edge=Math.max(0,b.edge-1)
 if(p==='counter'&&m!=='heavy')dmg=Math.round(dmg*.25)
 if(a&&r.pathId==='quy_tu')r.hp=Math.min(r.hpMax,r.hp+Math.floor(Math.min(c.enemyHp,dmg)/2))
 dmg+=poison(r)
 let mult=p==='heavy'?1.8:p==='feint'?.8:p==='counter'?attacking&&m!=='heavy'?1.6:0:p==='breath'||p==='shift'?0:1
 if(p==='breath')b.foeQi=Math.min(12,b.foeQi+9)
 if(precise||missed)mult=0
 else if(defend)mult*=.42
 if(bad)mult*=1.65
 if(p==='counter'&&m==='heavy')dmg=Math.round(dmg*1.25)
 if(p==='heal'){b.drank=true;c.enemyHp=Math.min(c.enemyMaxHp,c.enemyHp+Math.ceil(c.enemyMaxHp*.2));mult=0}
 if(p==='poison'){if(!missed&&!defend)b.toxin=3;mult*=.55}
 if(p==='blood'){c.enemyHp=Math.max(1,c.enemyHp-Math.ceil(c.enemyMaxHp*.07));mult*=1.6}
 if(p==='burst'){mult*=3;c.enemyHp=1}
 if(p==='run'){mult=0;if(!armed)c.finished='flee'}
 if(p==='hit'||p==='counter')b.foeQi=Math.min(12,b.foeQi+(p==='hit'?2:4))
 if(p==='heavy')b.force=0
 else b.force=Math.min(3,b.force+1)
 b.frames.push('contact')
 const incoming=Math.max(c.enemy.atk*.32,c.enemy.atk-d.def*.45)
 let hit=Math.round(incoming*mult*(1+(b.phase-1)*.12))
 if(b.toxin){hit+=Math.ceil(r.hpMax*.04);b.toxin--}
 if(b.tier===4&&b.rescued===2&&armed)dmg+=Math.ceil(d.atk*.5)
 if(b.tier===4&&b.rescued<2)dmg=Math.min(dmg,c.enemyHp-1)
 if(hit&&c.ward){c.ward--;hit=0;b.frames.push('ward')}
 else if(hit&&!bad&&evade.fraction*100<d.dodgePct){hit=0;b.frames.push('evade')}
 dmg=Math.min(c.enemyHp,dmg)
 c.enemyHp-=dmg
 if(c.enemyHp<=0&&!late&&p!=='burst')hit=0
 if(p==='burst'&&(b.tier!==4||b.rescued===2))c.enemyHp=0
 c.reply=Math.min(r.hp,hit);r.hp-=c.reply
 b.frames.push('recover');if(!hit&&missed)b.frames.push('evade')
 const label=a?.name??sk?.name??moves[m]
 c.lastRoll={die:roll.die,mod,total:roll.die+mod,dmg,label,isCrit,isFumble}
 c.log.unshift('Lượt '+c.turn+' · '+label+(late?' muộn':' sớm')+' / '+moves[p]+' · '+(precise?'Đỡ đúng nhịp, trả kiếm! ':bad?'Mắc bẫy! ':missed?'Tránh trọn đòn. ':'')+'Ta −'+c.reply+' · Địch −'+dmg)
 if(b.tier===4&&c.turn>=6&&b.rescued<2){c.finished='lose';c.log.unshift('Dây neo đứt. Thuyền dạt khỏi cầu ván.')}
 else if(!r.hp||c.turn>=60&&c.enemyHp>0){c.finished='lose';r.hp=c.enemy.onLoseDie?1:Math.max(1,Math.round(r.hpMax*.25))}
 else if(!c.enemyHp)c.finished='win'
 if(c.finished==='flee')c.log.unshift('Sơn tặc quẳng đao, chạy vào rừng.')
 if(c.finished==='lose'&&r.hp===0)r.hp=1
 c.turn++
 if(!c.finished)plan(b,c,r.rngState)
 return true
}
