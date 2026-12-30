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
const shot=async id=>{await page.screenshot({path:'.backup/d2'+width+id+'.png'});console.log(id,width,await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]));assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))}
page.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}})
await page.goto(server.resolvedUrls.local[0])
await page.getByTestId('btn-new-journey').click()
for(let i=0;i<4;i++)await page.getByTestId('btn-create-next').click()
await page.getByTestId('nav-world').click()
await page.getByText('Du hành · Truyền thừa').click()
await page.locator('.journey-panel').getByText(/Theo thương đoàn/).click()
await page.locator('.journey-panel').getByText(/Làm công/).click()
await page.locator('.journey-panel').getByText('Đóng',{exact:true}).first().click()
await page.locator('.atlas').getByText(/Kỳ truyện · Bến/).first().click()
await page.getByText(/01.*Bến Sông/).first().click()
assert(await page.locator('.chron input').isChecked())
await page.getByText('Khai quyển',{exact:true}).click()
const run=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pham_nhan_tu_tien_lo.v2')).run)
const state=async()=> (await run()).books.ben_song_khong_ten
const panel=page.locator('.chron')
const snap=async tag=>{
 await page.screenshot({path:'docs/gameplay-reborn/phase7/'+tag+width+'.png'})
 assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth))
}
const reload=async()=>{
 const prev=await state()
 await page.reload()
 await page.getByTestId('nav-world').click()
 await page.locator('button:visible').filter({hasText:/Kỳ truyện · Bến/}).first().click()
 await page.getByText(/01.*Bến Sông/).first().click()
 await page.getByText(/Đọc tiếp/).click()
 assert.deepEqual(await state(),prev)
}
let finished=false
for(let i=0;i<55;i++){
 const l=await state()
 console.log(width,i,l.id,l.s.abs_year,l.s.pc_alive,l.s.player_relation,l.layers?.review)
 if(i===1)await reload()
 if(l.id.startsWith('end_')){
 await snap('ending')
 await reload()
 const claim=panel.getByRole('button',{name:/Nhận .*linh thạch/})
 const before=await run(),amount=Number((await claim.innerText()).match(/\d+/)[0])
 await claim.evaluate(b=>{b.click();b.click()})
 await panel.getByText('Đã nhận di sản').waitFor()
 assert.equal((await run()).linhThach-before.linhThach,amount)
 await reload()
 assert(await panel.getByText('Đã nhận di sản').isDisabled())
 assert.equal((await state()).layers.review,width===390?'hide':'publish')
 assert.equal(l.s.bequest,width===390?'port':'family')
 console.log('locked',width,amount,l.axes)
 finished=true;break
 }
 if(l.id==='bskt_y0_mortal_03'&&l.verdict==null){
 await panel.getByText(/Vô Linh Căn · Chọn/).click()
 await panel.getByRole('button',{name:width===390?/Kinh thương ·/:/Điều tra ·/}).click()
 const close=panel.getByText(/Đóng ấn kết luận/)
 assert(await close.isDisabled())
 for(const k of width===390?['thread','ferry','seal']:['duty','tide','tracing']){
 await panel.locator('[data-card='+k+']').click()
 const token=panel.locator('[draggable=true]')
 if(k==='duty')await token.dragTo(panel.locator('.slot').first())
 else await token.click()
 if(k==='thread'||k==='duty'){assert.equal((await state()).draft.slots[0],k);await reload()}
 }
 await panel.getByLabel('Phóng to vật chứng').click()
 await snap('case')
 await close.click()
 assert.equal((await state()).verdict,width===1280)
 }else if(await panel.getByText(/Khâu lại ·/).count()){
 await reload()
 await panel.getByText(/Dưới nút chỉ/).evaluate(n=>n.scrollIntoView({block:'center'}))
 await snap('heir')
 await panel.getByText(width===390?/Khâu lại ·/:/Lật án ·/).click()
 }else if(await panel.getByRole('button',{name:/· cứu bến/}).count()){
 await panel.getByRole('button',{name:width===390?/· cứu bến/:/· giữ nhà/}).click()
 }else{
 const choices=panel.locator('main > button')
 if(!await choices.count())throw Error((await panel.innerText()).slice(-350))
 if(i===1)await choices.filter({hasText:/hiên trạm sổ/}).click()
 else await choices.first().click()
 }
}
assert(finished)
await page.close()
}
}finally{await browser.close();await server.close()}
