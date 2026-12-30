import {chromium} from '@playwright/test'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:5741,strictPort:false}})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']})
try{
for(const width of [1280,390]){
const page=await browser.newPage({viewport:{width,height:820},deviceScaleFactor:1,reducedMotion:'reduce'})
page.setDefaultTimeout(18000)
page.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
await page.route('**/*',route=>route.request().url().startsWith(server.resolvedUrls.local[0])?route.continue():route.abort())
const shot=async id=>{await page.screenshot({path:'docs/gameplay-reborn/7n/boat'+width+id+'.png'});console.log(id,width,await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]));assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))}
page.on('dialog',d=>d.accept())
page.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}})
await page.goto(server.resolvedUrls.local[0])
await page.getByTestId('btn-new-journey').click()
for(let i=0;i<4;i++)await page.getByTestId('btn-create-next').click()

const run=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pham_nhan_tu_tien_lo.v2')).run)
const snap=async name=>{
 await page.screenshot({path:'docs/gameplay-reborn/7n/'+name+width+'.png'})
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
}
assert.equal(await page.locator('.skybook').count(),0)
await page.getByTestId('craft-entry').click()
await page.getByText(/Gieo hạt/).click()
await page.getByText(/Quay lại Nhật Ký/i).click()
await page.getByTestId('rest-entry').click()
await page.getByText(/Đợi đến Giao Thời/).click()
assert.equal((await run()).heaven.day,90)
await page.getByText('Bế quan 20 năm').click()
assert.equal((await run()).year,21)
assert((await run()).flags.includes('revived_art'))
await page.getByText('Bế quan 20 năm').evaluate(n=>n.scrollIntoView({block:'center'}))
await snap('calendar')
await page.getByTestId('nav-world').click()
if((await run()).locationId!=='gia_nguyen'){
 await page.locator('.atlas-tools select').first().selectOption('gia_nguyen')
 await page.getByTestId('travel-road').click()
}
for(const clue of [/Xem dấu chân trên bến/,/Tìm vận đơn trong kho/,/Đối chiếu với chủ thuyền/])await page.getByRole('button',{name:clue}).click()
const read=async(reload=false)=>{
 if(reload){
 await page.reload()
 await page.getByTestId('nav-world').click()
 }
 await page.getByTestId('dock-scene').click()
 await page.locator('.inline-story h2').first().waitFor()
 await page.locator('.inline-story').evaluate(n=>n.scrollIntoView({block:'start'}))
}
await read()
await page.getByText(/Lắng nghe tiếng gõ/).click()
await read(true)
const state=async()=>(await run()).books.ben_nuoc_cuoi_dong
assert.equal((await state()).s.season,'Giao_Thoi')
await snap('ferry')
const old=await run()
await page.getByText(/Bỏ chuyến hàng/).click()
await read(true)
const before=await run()
assert.equal(before.rep.giang_ho,old.rep.giang_ho+1)
assert(before.flags.includes('saved_boat'))
await page.locator('.chron').getByRole('button',{name:/Nhận .*linh thạch/}).evaluate(b=>{b.click();b.click()})
await page.getByText('Đã nhận di sản').waitFor()
await read(true)
assert(await page.getByText('Đã nhận di sản').isDisabled())
assert.equal((await run()).linhThach,before.linhThach+5)
await snap('reward')
console.log('PASS',width,(await state()).id,'year',before.year,'reward',5)
await page.close()
}
}finally{await browser.close();await server.close()}