import {useEffect,useRef,useState} from 'react'
import {tuTienStore as store} from '../../tuTien/store'
import {computeDerived} from '../../tuTien/engine'
import {blocked,tell,moves,styles,titles,fee,type Move} from '../../tuTien/martial'
import type {PlayerRun} from '../../tuTien/types'
import {Warrior} from './Duel'
import {CombatArt} from './Workshop'
import {soundEngine} from '../../audio/soundEngine'
import './ring.css'
export function RainGate(){
 const [ai,pick]=useState(1),[tier,level]=useState(1)
 const [kit,pack]=useState<Move[]>(['shift','heavy','breath'])
 return <details className="gate8"><summary>Võ đạo · Bến mưa</summary>
 <p>“Đừng nhìn mũi kiếm. Nhìn nước dưới chân ta.”</p>
 <label>Thế trận<select aria-label="Thế trận" value={tier} onChange={e=>level(+e.target.value)}>{titles.map((t,i)=><option key={t} value={i}>{t}</option>)}</select></label>
 <label>Đối thủ<select aria-label="Đối thủ" value={ai} onChange={e=>pick(+e.target.value)}>{styles.map((t,i)=><option key={t} value={i}>{t}</option>)}</select></label>
 {tier===4&&<p>Đưa hai đứa nhỏ lên thuyền trong sáu lượt rồi đánh lui đối thủ. Người trên thuyền sẽ yểm trợ.</p>}
 {tier===3&&<fieldset><legend>Tám trận · chọn ba chiêu ngoài Công và Thủ</legend>
 {(['shift','heavy','breath','heal','skill','art','pet','relic'] as Move[]).map(m=><label key={m}><input type="checkbox" checked={kit.includes(m)} onChange={()=>pack(kit.includes(m)?kit.filter(x=>x!==m):[...kit,m])}/>{moves[m]}</label>)}</fieldset>}
 <button disabled={tier===3&&kit.length!==3} className="tm-action-btn" data-testid="rain" onClick={()=>store.rain(ai,tier,kit)}>Thử kiếm · một mùa</button>
 <small>Luận võ không mất mạng. Mỗi cặp thế trận và đối thủ chỉ thưởng lần đầu. Võ đài tính cả giải.</small></details>
}
const paint=['#f4da80','#76e7a1','#9feafa','#ff803a','#dda776','#bcb4ff','#9cee62','#e4396c']
const strokes=[
 'M12 94L189 10 86 72 174 43','M10 82Q61 2 101 62T191 32M75 46Q62 8 41 27ZM108 64Q119 23 144 32Z',
 'M9 86Q52 89 90 42T172 54Q146 21 127 62T199 75','M23 82Q61 75 63 25L84 60Q113 54 121 3Q162 78 177 85Z',
 'M12 89L59 85 67 32 84 25 90 85 105 73 115 7 136 16 141 74 182 90','M17 92L77 49 58 37 130 7 107 42 162 38 93 91 111 62Z',
 'M51 76a11 11 0 1 0 2 0M95 49a21 21 0 1 0 1 0M148 66a14 14 0 1 0 1 0','M16 63Q163 115 152 12Q125 89 41 24Q71 64 137 44'
]
function Sign({index}:{index:number}){
 return <svg className="sign8" viewBox="0 0 200 110" style={{color:paint[index]}}><path d={strokes[index]} stroke="currentColor" fill="none" strokeWidth="4" strokeLinecap="round"/></svg>
}
export function Ring({r}:{r:PlayerRun}){
 const c=r.activeCombat!,b=c.bout!
 const [late,wait]=useState(false),[busy,set]=useState(false)
 const [fast,speed]=useState(false),[still,reduce]=useState(false),[shake,vibrate]=useState(true)
 const acted=useRef(0)
 const last=c.lastRoll
 const element=b.last==='pet'?1:b.last==='relic'?5:[4,0,4,6,7,1,3,2][b.ai]
 const [phase,frame]=useState('prepare')
 const full=[1050,1400,1800,1650,1500][b.tier]
 const duration=fast?full/5:full
 const quiet=still||matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('still')
 useEffect(()=>{
  if(!busy)return
  const timeline:Record<string,number>={prepare:0,commit:.15,wait:.3,contact:.45,parry:.54,ward:.54,evade:.52,recover:.76}
  const timers=b.frames.map(f=>setTimeout(()=>frame(f),timeline[f]*duration))
  const audio=setTimeout(()=>soundEngine.playSfx(b.frames.includes('parry')?'UI_ItemEquip_fb':b.last==='shift'?'Battle_Dodge':element===4?'UI_forgeNormal_fb':element===3?'sfx_skill_fireball_hit':'sfx_skill_normalAttack'),duration*.45)
  const end=setTimeout(()=>set(false),duration)
  return ()=>{timers.forEach(clearTimeout);clearTimeout(audio);clearTimeout(end)}
 },[busy,duration,b.frames])
 function act(m:Move){
  if(busy||acted.current===c.turn||blocked(r,m))return
  frame("prepare")
  acted.current=c.turn;set(true);wait(false);store.fight(m,late,c.turn)
 }
 const btn=(m:Move,hint='')=><button key={m} data-testid={m} title={moves[m]} disabled={busy||!!blocked(r,m)} onClick={()=>act(m)}>{moves[m]}<small>{hint}</small></button>
 const bar=(name:string,hp:number,max:number)=><div><b>{name}</b> {hp}/{max}<meter min={0} max={max} value={hp}/></div>
 return <section className="tm-paper ring" data-testid="combat-card">
 <header>{titles[b.tier]} · {styles[b.ai]} · {b.round?'Vòng '+b.round+'/8 · ':b.tier===2?'Thế '+b.phase+' · ':''}Lượt {c.turn}<button onClick={()=>speed(!fast)} disabled={busy}>{fast?'×5':'×1'}</button></header>
 <div className="bars">{bar(r.name,c.finished==='lose'?0:r.hp,r.hpMax)}{bar(c.enemy.name,c.enemyHp,c.enemyMaxHp)}</div>
 <div key={c.turn} data-testid="duel" data-phase={busy?phase:"ready"} data-cue={busy?b.prior:b.plan} data-fatal={!!c.enemy.onLoseDie} data-hit={busy&&!!c.reply} data-struck={busy&&!!last?.dmg} className={'pier '+(busy?'play ':'')+(quiet?'quiet ':'')+(shake?'shake ':'')+(c.finished??'')} style={{'--beat':duration+'ms'} as React.CSSProperties}>
 <svg className="land" viewBox="0 0 480 200" preserveAspectRatio="none" aria-hidden="true">
 <circle cx="305" cy="48" r="33" fill="#ffeac0"/>
 <path d="M0 85L87 15 96 30 115 21 212 95 250 67 288 79 404 14 480 71V120H0" fill="#527577" opacity=".48"/>
 <path d="M0 28L30 45 45 38 130 94 198 102 232 114 352 72 393 70 480 28V122H0" fill="#234747" opacity=".69"/>
 <path fill="#779c94" d="M0 118H480V200H0Z"/><path stroke="#d5e8d3" d="M116 128h54m99 2h81m-70-6h34m-28 12h50M19 135h60"/>
 <path d="M0 167L480 157V200H0" fill="#4a4842"/><path stroke="#b3b5a0" d="M0 181L480 170M0 193L480 185M98 165L54 200M296 161L367 200"/>
 <path d="M20 171V61M0 60Q73 73 139 16M1 77H40M459 168V120" stroke="#263437" strokeWidth="9" fill="none"/>
 <path d="M65 52V73" stroke="#463023" strokeWidth="2"/><rect x="55" y="72" width="20" height="29" rx="8" fill="#c94b28"/><path stroke="#ffd387" strokeWidth="4" d="M65 76v21"/>
 </svg>
 <div className="rainfall"/>
 {busy&&<span className="beat8">{({prepare:'Khởi thế',commit:'Xuất chiêu',wait:'Chờ nhịp',contact:'Chạm',parry:'Phản kiếm',ward:'Hộ thân',evade:'Lách mình',recover:'Thu thế'} as Record<string,string>)[phase]}</span>}
 {b.tier===4&&<svg className="ferry8" viewBox="0 0 110 55"><path d="M2 36Q63 49 108 32L94 50H21Z" fill="#312627"/>{[0,1].map(i=><g key={i} transform={'translate('+(i<b.rescued?22+i*27:77+i*13)+' 21)'} fill="#412b24"><circle r="5"/><path d="M0 3L-7 20H7Z"/></g>)}</svg>}
 <div className={'fighter8 player8 '+(busy?b.last:'')}><Warrior robe="#358984"/></div>
 <div className={'fighter8 rival8 '+(busy?b.prior:'')}><Warrior rival robe="#924436"/></div>
 {b.plan==='sweep'&&!busy&&!c.finished&&<svg className="splash" width="62" height="29" viewBox="0 0 62 29"><path d="M2 26Q25 26 8 6Q25 15 26 23Q34 1 40 1Q31 12 34 24L59 19Q42 29 2 26" fill="#e4ffff"/></svg>}
 {busy&&b.last==='pet'&&<svg className="summon8" viewBox="0 0 96 68"><path d="M8 15Q37 20 45 32L60 23 89 28 67 35Q75 60 93 58Q68 73 49 46L16 62 29 43 6 37 36 36Z" fill="#204845" stroke="#ead491" strokeWidth="2"/><circle cx="59" cy="28" r="2" fill="gold"/></svg>}
 {busy&&b.frames.includes("contact")&&<><Sign index={element}/><i className="arc8"/><strong>{b.frames.includes('parry')?'✧ Phản kích':last?.dmg?'−'+last.dmg:'·'}</strong></>}
 </div>
 <div className="qi8">Khí {r.spirit}　Thế {b.edge}/3 <span>Khí địch {b.foeQi}　Thế {b.force}</span></div>
  {b.tier===4&&<div>Đã cứu {b.rescued}/2 · trước hết lượt 6 {b.rescued===2?'· thuyền yểm trợ':!c.finished&&btn('rescue')}</div>}
 {b.toxin>0&&<b>Trúng độc · còn {b.toxin} lượt</b>}
 <p role="status">{c.log[0]}</p>
 {c.finished?<div><b>{c.finished==='win'?'Thắng trận':c.finished==='lose'?'Thất thủ':'Rời trận'}</b> {c.rewardSummary}<button data-testid="exit8" disabled={busy} onClick={()=>store.closeCombat()}>{c.finished==='win'&&b.round&&b.round<8?'Lên đài tiếp':'Khép trận'}</button></div>:<>
 <div className="cue8">{busy?moves[b.prior!] : tell(b,computeDerived(r).stats.than_thuc)+(computeDerived(r).stats.than_thuc>=12?' · '+fee(b.plan)+' khí':'')}</div>
 <button className="timing8" disabled={busy} onClick={()=>wait(!late)}>{late?'Chạm · đổi về sớm':'Chuẩn bị · chờ điểm chạm'} ↔</button>
 <div className="actions8">{btn('hit','Phá thế')}{btn('guard',late?'Đón quét':'Đón đâm')}{btn('shift',late?'Né giả −3':'Né quét −3')}{btn('heavy','−6 khí')}{btn('breath','+9 khí')}{btn('run')}</div>
 <details><summary>Chiêu thức và hành trang</summary><div className="actions8">{btn('skill')}{btn('relic')}{btn('pet')}{btn('heal')}{btn('peace','8 linh thạch')}{btn('threat','Tặc yếu · 1 thế')}</div>{(!b.kit||b.kit.includes('art'))&&<CombatArt r={r} attack={()=>act('art')}/>}</details>
 </>}
 <details><summary>Nhật trình · diễn hoạt</summary>
 <p>Đón đâm ngay, chờ kiếm chạm mới đỡ quét hoặc trọng kích. Gặp phản kiếm, dùng trọng kích phá thủ. Mỗi điểm thế tăng 33% lực đòn công kế tiếp. Hết 60 lượt tính thua.</p>
 <label><input type="checkbox" checked={still} onChange={()=>reduce(!still)}/> Giảm chuyển động</label>
 <label><input type="checkbox" checked={shake} onChange={()=>vibrate(!shake)}/> Rung</label>
 <p>{c.enemy.realmLabel} · Công {c.enemy.atk} · Thủ {c.enemy.def} · Ngươi có {computeDerived(r).dodgePct}% né tự nhiên.</p>
 {location.search.includes('debug')&&<p>{b.reason}</p>}
 {c.log.map((l,i)=><p key={i}>{l}</p>)}</details>
 </section>
}
