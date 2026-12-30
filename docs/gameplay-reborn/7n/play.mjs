import {chromium} from '@playwright/test'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:5741,strictPort:false}})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']})
try{
for(const width of [1280,390]){
const page=await browser.newPage({viewport:{width,height:820},deviceScaleFactor:1,reducedMotion:'reduce'})
page.setDefaultTimeout(25000)
page.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
await page.route('**/*',route=>route.request().url().startsWith(server.resolvedUrls.local[0])?route.continue():route.abort())
const shot=async id=>{await page.screenshot({path:'.backup/d2'+width+id+'.png'});console.log(id,width,await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]));assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))}
page.on('dialog',d=>d.accept())
page.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}})
await page.goto(server.resolvedUrls.local[0])
assert.equal(await page.getByText(/Kỳ truyện/).count(),0)
await page.getByTestId('btn-new-journey').click()
for(let i=0;i<4;i++)await page.getByTestId('btn-create-next').click()

const run=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pham_nhan_tu_tien_lo.v2')).run)
const snap=async name=>{
 await page.screenshot({path:'docs/gameplay-reborn/7n/'+name+width+'.png'})
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
}
const id='ben_song_khong_ten',test=k=>page.getByTestId(k),map=()=>test('nav-world').click()
const initial=await run()
console.log(width,initial.year,initial.age,initial.locationId)
const waitUntil=async target=>{
 await page.reload()
 await test('rest-entry').click()
 let y=(await run()).year
 for(const n of [20,5,1])while(y+n<=target){
 await page.getByText(n===1?/Bế Quan 1 Năm /:new RegExp('^Bế quan '+n+' năm$')).first().click()
 assert.equal((await run()).year,y+n);y+=n
 }
 await map()
}
const visit=async site=>{
 if((await run()).locationId!==site){
 await page.locator('.atlas-tools select').first().selectOption(site)
 await test('travel-road').click()
 }
 assert.equal((await run()).locationId,site)
}
await page.reload()
await visit('that_huyen')
await page.getByText(/Trạm thương đoàn ·/).first().click()
const gather=page.getByRole('button',{name:/Thu gom/}).first()
await gather.evaluate(b=>{b.click();b.click()})
const supply=(await run()).supply
assert.equal(Object.values(supply.bag).reduce((a,b)=>a+b,0),2)
await snap('supply')
await page.reload()
assert.deepEqual((await run()).supply,supply)
await page.getByText(/Trạm thương đoàn ·/).first().click()
await page.getByLabel('Loại công việc').selectOption('recipes')
await page.getByRole('button',{name:/Chế tác/}).first().click()
assert(Object.values((await run()).supply.marks).includes('crafted'))
await snap('craft')
await waitUntil(6)
await page.reload()
await page.locator('.leads summary').first().click()
const ex='pham_dp_ex1_001_khai_ne_hoan_cung'
const button=page.locator('[data-lead="'+ex+'"]')
await button.waitFor()
await button.evaluate(b=>{b.click();b.click()})
await test('event-card').waitFor()
await snap('ex')
assert.equal((await run()).activeEvent.eventId,ex)
assert(await test('event-choice-1').isDisabled())
await test('event-choice-2').click()
await test('btn-event-close').click()
let r=await run()
assert.equal(r.doneEvents.filter(k=>k===ex).length,1)
assert.equal(r.travelLog.filter(k=>k.id===ex).length,1)
await page.getByText(/Đạo lộ và lời hẹn/).first().click()
const volume=page.locator('summary').filter({hasText:'Nê Hoàn · Đan phù truyền thừa'}).first()
await volume.click()
await volume.scrollIntoViewIfNeeded()
assert.equal((await run()).sagas.pham_dan_phu_tu_ex1.marks.length,1)
await snap('volume')
console.log(width,'EX',ex,r.year,r.age)
await waitUntil(10)
await visit('van_tan')
const bell='muoi_ba_tieng_mo',war='viet_quoc_phong_hoa'
assert((await run()).year<12);assert.equal(await test(bell).count(),0)
await waitUntil(12)
await test(bell).click()
await page.locator('[data-scene]').first().waitFor()
await snap('bell')
await page.locator('[data-scene]').first().click()
console.log(width,bell,(await run()).books[bell].id)
await waitUntil(16)
await visit('thai_nhac')
const year=(await run()).year
if(year===16){
 assert.equal(await test(war).count(),0)
 await waitUntil(17)
}
await test(war).click()
await page.locator('[data-scene]').first().waitFor()
await snap('war')
await page.locator('[data-scene]').first().click()
r=await run()
assert(r.books[bell]&&r.books[war])
assert.equal(r.incarnation,initial.incarnation)
console.log('PASS',width,r.year,r.age,r.books[war].id)
await page.close()
}
}finally{await browser.close();await server.close()}
