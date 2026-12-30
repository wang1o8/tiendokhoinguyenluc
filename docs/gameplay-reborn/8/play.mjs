import {preview} from 'vite'
import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {createInterface} from 'node:readline'
const server=await preview({preview:{port:5791,strictPort:false}})
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
const errors=[]
try{
for(const width of process.argv.includes('hand')?[390]:[1280,390]){
 const p=await browser.newPage({viewport:{width,height:820}})
 p.setDefaultTimeout(8500)
 p.on('response',x=>{if(x.status()>=400)console.log(x.status(),x.url())})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.location().url+" "+m.text())})
 const test=k=>p.getByTestId(k),click=k=>test(k).click()
 const run=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pham_nhan_tu_tien_lo.v2')).run)
 const battle=async()=> (await run()).activeCombat
 const shot=async name=>{await test('combat-card').scrollIntoViewIfNeeded();await p.screenshot({path:'docs/gameplay-reborn/8/'+name+width+'.png'});assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))}
 await p.goto(server.resolvedUrls.local[0])
 await click('btn-new-journey')
 for(let i=0;i<4;i++)await click('btn-create-next')
 async function start(ai=1,tier=1){
  await p.locator('.gate8 summary').click()
  await p.getByLabel('Đối thủ').selectOption(String(ai))
  await p.getByLabel('Thế trận').selectOption(String(tier))
  await click('rain')
  await test('combat-card').waitFor()
  assert.equal(await p.locator('.fighter8').count(),2)
 }
 const step=async (m,late=false,double=false)=>{
  if(late)await p.locator('.timing8').click()
  const turn=(await battle()).turn;await p.waitForTimeout(75)
  if(double)await test(m).evaluate(el=>{el.click();el.click()})
  else await click(m)
  const c=await battle()
  if(!c.finished)assert.equal(c.turn,turn+1)
  await p.waitForFunction(()=>!document.querySelector('.pier.play'))
  return c
 }
 if(process.argv.includes('hand')){
  await start()
  const io=createInterface({input:process.stdin})
  console.log('ready')
  for await(const x of io){
   const [m,arg]=x.trim().split(' ')
   if(m==='quit')break
   if(m==='next'){await click('exit8');await start(+arg)}
   else if(m==='shot')await shot(arg)
   else if(m==='reload')await p.reload()
   else if(!(await battle()).finished)await step(m,arg==='late')
   const c=await battle()
   console.log((await run()).hp,c.enemyHp,c.bout.plan,c.log[0],c.finished)
  }
  io.close()
  break
 }
 await start()
 await shot('rain')
 const base=await run()
 await step('guard',true,true)
 const mid=await run()
 assert.equal(mid.hp,base.hp)
 assert(mid.activeCombat.bout.frames.includes('parry'))
 await shot('counter')
 await p.reload();await test('combat-card').waitFor()
 assert.deepEqual(await battle(),mid.activeCombat)
 await p.locator('.ring header button').click()
 await p.locator('.ring details').last().locator('summary').click()
 await p.locator('.ring').getByLabel('Giảm chuyển động').check()
 await p.locator('.ring').getByLabel('Rung').uncheck()
 await p.locator('.ring details').last().locator('summary').click()
 const finish=async()=>{
 for(let i=0;i<50;i++){
  const c=await battle()
  if(c.finished)return c
  const b=c.bout,guard=['sweep','heavy','hit'].includes(b.plan)&&b.edge<2
  await step(guard?'guard':(await run()).spirit>=6?'heavy':'hit',guard&&b.plan!=='hit')
 }
 throw Error('timeout')
 }
 const result=await finish()
 assert.equal(result.finished,'win')
 const won=await run()
 assert.equal(won.linhThach-base.linhThach,5)
 await shot('win')
 await p.reload()
 await test('exit8').evaluate(el=>{el.click();el.click()})
 assert.equal((await run()).linhThach,won.linhThach)
 await start()
 await p.locator('.ring header button').click()
 const again=await finish()
 assert.equal(again.finished,'win')
 assert.equal((await run()).linhThach,won.linhThach)
 await click('exit8')
 await start(2,4)
 await shot('war')
 await step('run')
 assert.equal((await battle()).finished,'flee')
 await click('exit8')
 await start(1,0)
 await p.locator('.ring header button').click()
 const before=(await run()).hp
 for(let i=0;i<30&&!(await battle()).finished;i++)await step('breath')
 assert.equal((await battle()).finished,'lose')
 assert((await run()).hp<before)
 await shot('loss')
 console.log(width,'PASS',result.turn-1,again.turn-1,before,(await run()).hp,errors)
 await p.close()
}
assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
