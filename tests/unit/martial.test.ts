import {test,expect} from 'vitest'
import {createNewRun,startCombat,rollD20FromSeed,computeDerived} from '../../src/tuTien/engine'
import {init,exchange,styles,practice,blocked,type Move} from '../../src/tuTien/martial'
import {CULTIVATION_PATHS} from '../../src/tuTien/types'
import {scene} from '../../src/tuTien/presentation'
import {tuTienStore as store} from '../../src/tuTien/store'
function duel(ai=1,tier=1,seed=7){
 const r=createNewRun({name:'Hành',mode:'custom',gender:'female',pathId:CULTIVATION_PATHS[seed%8].id,backgroundId:'duoc_dong',talentIds:[],rootSeed:seed,stats:{can_co:6,nhuc_than:5+seed%6,than_thuc:4+seed%9,khi_van:6,ngo_tinh:6,than_phap:3+seed%7},thienTuPct:0})
 r.rngState=seed
 startCombat(r,practice(r,ai,tier))
 init(r.activeCombat!,seed,ai,tier)
 return r
}
test('đỡ muộn phản kích một lần, giả thế bắt né sớm, tải lại không đổi kết quả',()=>{
 const r=duel(),copy=structuredClone(r)
 const c=r.activeCombat!
 expect(exchange(r,'guard',true)).toBe(true)
 expect(c.reply).toBe(0)
 expect(c.bout!.frames.filter(x=>x==='parry')).toHaveLength(1)
 console.log('Khắc chế',c.log[0])
 exchange(copy,'guard',true)
 expect(copy).toEqual(r)
 const reload=JSON.parse(JSON.stringify(r))
 exchange(reload,'hit');exchange(r,'hit')
 expect(reload).toEqual(r)
 c.bout!.plan='feint';c.bout!.foeQi=12
 const before=r.hp
 exchange(r,'shift')
 expect(r.hp).toBeLessThan(before)
 expect(c.log[0]).toContain('Mắc bẫy')
})
test('save cũ, khóa tài nguyên, dùng được khi hết khí và nhạc dừng',()=>{
 const r=duel(),c=r.activeCombat!
 delete c.bout
 r.spirit=0
 expect(exchange(r,'heavy')).toBe(false)
 expect(exchange(r,'breath')).toBe(true)
 expect(r.spirit).toBe(9)
 expect(blocked(r,'pet')).toBeTruthy()
 expect(blocked(r,'relic')).toBeTruthy()
 expect(scene(store.getSnapshot().ui.screen==='title'?{...store.getSnapshot().ui,screen:'play'}:store.getSnapshot().ui,r)[0]).toContain('Battle')
 exchange(r,'run')
 expect(c.finished).toBe('flee')
 expect(scene({...store.getSnapshot().ui,screen:'play'},r)[0]).not.toContain('Battle')
})
test('quyết định AI đã khóa trước khi chọn, giải đấu, cứu dân, thỏa thuận',()=>{
 const a=duel(6),b=structuredClone(a)
 exchange(a,'guard');exchange(b,'hit')
 expect(a.activeCombat!.bout!.prior).toBe(b.activeCombat!.bout!.prior)
 const g=duel(1,3)
 g.activeCombat!.bout!.kit=['heavy','breath','heal']
 expect(exchange(g,'shift')).toBe(false)
 const war=duel(1,4)
 for(let n=0;n<6;n++)exchange(war,'breath')
 expect(war.activeCombat!.finished).toBe('lose')
 const f=duel(0)
 f.linhThach=8;exchange(f,'peace')
 expect(f.linhThach).toBe(0)
 expect(exchange(f,'hit')).toBe(false)
})
test('AI theo seed, 120 trận mỗi loại, tính cả hai phe',()=>{
 for(let ai=0;ai<8;ai++){
  let win=0,turns=0,idle=0,stuck=0,escape=0,hit=0
  for(let seed=1;seed<=120;seed++){
   const r=duel(ai,seed%3,seed),c=r.activeCombat!,b=c.bout!
   const policy=seed%5
   while(!c.finished&&c.turn<=60){
    const die=rollD20FromSeed(r.rngState^0x1ab2).die
    let m:Move=policy===0?'hit':policy===1?'heavy':die<5?'guard':die<9?'shift':die<13?'heavy':'hit'
    let late=die<9
    if(policy===4||policy===3&&computeDerived(r).stats.than_thuc>=9){
     m=b.plan==='heavy'||b.plan==='sweep'||b.plan==='hit'?'guard':b.plan==='poison'?'shift':'heavy'
     if(b.edge>=2)m='heavy'
     late=m==='guard'&&b.plan!=='hit'
    }
    if(blocked(r,m))m='hit'
    const t=c.turn
    if(!exchange(r,m,late))throw Error('illegal')
    if(t===c.turn||!b.prior||!b.frames.includes('contact')||!b.reason)idle++
    if(r.spirit<0||b.foeQi<0||b.foeQi>12)throw Error('energy')
    if(c.reply)hit++
   }
   if(c.turn>60||!c.finished)stuck++
   if(c.finished==='win')win++
   if(c.finished==='flee')escape++
   turns+=c.turn-1
  }
  console.log(styles[ai],{win,escape,mean:+(turns/120).toFixed(2),idle,stuck,hit})
  expect(idle+stuck).toBe(0)
  expect(hit).toBeGreaterThan(0)
 }
},30000)
