import {chromium} from '@playwright/test'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({build:{outDir:'.backup/audit67-build'},preview:{port:5741,strictPort:false}})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']})
try{
for(const width of [1280,390]){
const page=await browser.newPage({viewport:{width,height:820},deviceScaleFactor:width===1280?.62:.8,reducedMotion:'reduce'})
page.setDefaultTimeout(12000)
page.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
await page.route('**/*',route=>route.request().url().startsWith(server.resolvedUrls.local[0])?route.continue():route.abort())
const shot=async id=>{await page.screenshot({path:'.backup/d2'+width+id+'.png'});console.log(id,width,await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]));assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))}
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
await page.getByText(/Đồng hành cùng/).click()
await page.getByText('Khai quyển',{exact:true}).click()
page.on('console',m=>{if(m.type()==='error') console.log('console',m.text())})
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('khoi.orchestra.1.ben_song_khong_ten')))
const panel=page.locator('.chron')
const snap=tag=>page.screenshot({path:'.backup/audit67-'+width+'-trial-'+tag+'.png'})
const reload=async()=>{
await page.reload()
if(await page.getByTestId('nav-world').count())await page.getByTestId('nav-world').click()
await page.locator('button:visible').filter({hasText:/Kỳ truyện · Bến/}).first().click()
await page.getByText(/01.*Bến Sông/).first().click()
await page.getByText(/Đọc tiếp/).click()
}
for(let i=0;i<55;i++){
 const l=await state()
 console.log(width,i,l.id,l.s.abs_year,l.s.pc_alive)
 if(i===1){await reload();assert.equal((await state()).id,l.id)}
 if(l.id.startsWith('end_')){
 await snap('ending')
 await reload()
 const claim=panel.getByRole('button',{name:/Nhận .*linh thạch/})
 await claim.evaluate(b=>{b.click();b.click()})
 await panel.getByText('Đã nhận di sản').waitFor()
 await reload()
 console.log('reward locked',await panel.getByText('Đã nhận di sản').isDisabled())
 break
 }
 if(await panel.locator('select').count()===3){
 for(let z=0;z<3;z++)await panel.locator('select').nth(z).selectOption(String(width===390?0:[1,2,0][z]))
 await snap('case')
 await panel.getByText(/Đóng ấn/).click()
 }else{
 let choices=panel.locator('main > button')
 if(!await choices.count()){console.log((await panel.innerText()).slice(-250));break}
 if(i===1)await choices.filter({hasText:/hiên trạm sổ/}).click()
 else await choices.first().click()
 }
}
await page.close()
}
}finally{await browser.close();await server.close()}