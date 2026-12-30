import {chromium} from '@playwright/test'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:5741,strictPort:false}})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']})
try{
for(const width of [1280,390]){
const page=await browser.newPage({viewport:{width,height:820},deviceScaleFactor:1,reducedMotion:'reduce'})
page.setDefaultTimeout(12000)
page.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
await page.route('**/*',route=>route.request().url().startsWith(server.resolvedUrls.local[0])?route.continue():route.abort())
const shot=async id=>{await page.screenshot({path:'docs/gameplay-reborn/7n/check'+width+id+'.png'});console.log(id,width,await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]));assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))}
page.on('dialog',d=>d.accept())
page.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}})
await page.goto(server.resolvedUrls.local[0])
assert.equal(await page.getByText(/Kỳ truyện/).count(),0)
await page.getByTestId('btn-new-journey').click()
for(let i=0;i<4;i++)await page.getByTestId('btn-create-next').click()

const run=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pham_nhan_tu_tien_lo.v2')).run)
const snap=async name=>{
 await page.waitForTimeout(350)
 await page.screenshot({path:'docs/gameplay-reborn/7n/'+name+width+'.png'})
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
}
const id='ben_song_khong_ten',test=k=>page.getByTestId(k),map=()=>test('nav-world').click()
const initial=await run()
console.log(width,initial.year,initial.age,initial.locationId)
await map()
if(initial.locationId!=='gia_nguyen'){
 await page.locator('.atlas-tools select').first().selectOption('gia_nguyen')
 await test('travel-road').click()
}
const current=async()=>(await run()).books?.[id]
const enter=async()=>{
 await test(id).click()
 await page.locator('.inline-story').first().waitFor()
}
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
await enter()
await snap('entry')
const choice=page.locator('[data-scene]')
await choice.first().evaluate(b=>{b.click();b.click()})
assert.equal((await current()).revision,1)
assert.equal((await run()).year,1)
assert.equal((await current()).world.due,7)
assert.equal((await current()).id,'bskt_child_mortal_01')
await page.getByText('Ghim',{exact:true}).click()
await snap('waiting')
await page.reload()
await map()
assert.equal(await test(id).count(),0)
assert.deepEqual((await run()).pins,[id])
await waitUntil(7)
await enter()
await choice.filter({hasText:'hiên trạm sổ'}).click()
let finished=false
for(let i=0;i<42;i++){
 const a=await current(),r=await run()
 console.log(width,r.year,r.age,a.id,a.world.due,a.world.until,a.world.done)
 assert.equal(r.incarnation,initial.incarnation)
 assert.equal(r.age,initial.age+r.year-1)
 if(a.world.done){await snap('ending');finished=true;break}
 if(r.year<a.world.due){await waitUntil(a.world.due);await enter();continue}
 if(await test(id).count())await enter()
 if(a.id==='bskt_y0_mortal_03'&&a.verdict==null){
 for(const k of width===390?['thread','ferry','seal']:['receipt','bell','slips']){
 await page.locator('[data-card='+k+']').click()
 await page.locator('[draggable=true]').click()
 }
 await snap('proof')
 await page.reload();await map();await enter()
 await page.getByText('Đóng ấn kết luận').click()
 }else if(await page.getByText(/Khâu lại ·/).count()){
 await snap('witness')
 await page.getByText(width===390?/Khâu lại ·/:/Lật án ·/).click()
 }else{
 await choice.first().click()
 }
}
assert(finished)
const final=await run()
assert.equal(final.books[id].layers.review,width===390?'hide':'publish')
assert(!final.ending)
await page.reload();await map();await enter()
assert.equal((await run()).linhThach,final.linhThach)
console.log('PASS',width,final.year,final.age,final.books[id].axes)
await page.close()
}
}finally{await browser.close();await server.close()}
