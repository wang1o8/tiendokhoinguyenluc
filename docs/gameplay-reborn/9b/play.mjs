import {createServer} from 'vite'
import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const server=await createServer({server:{port:5719,strictPort:false}});await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
for(const width of [390,1280]){
const p=await browser.newPage({viewport:{width,height:820},hasTouch:width===390})
p.setDefaultTimeout(90000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
const click=k=>p.getByTestId(k).click()
const run=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pham_nhan_tu_tien_lo.v2')).run)
await click('btn-new-journey')
for(let i=0;i<4;i++)await click('btn-create-next')
for(let id=0;id<12;id++){
 await p.locator('.arts9 summary').click()
 await p.getByLabel('Chọn môn').selectOption(String(id))
 await click(id===1?'real9':'free9')
 await click('start9')
 await p.waitForTimeout(250)
 await p.screenshot({path:'docs/gameplay-reborn/9b/'+id+'-'+width+'.png'})
 if(id===1){for(const k of ['ArrowRight','ArrowLeft','ArrowDown','ArrowRight']){await p.keyboard.press(k);await p.waitForTimeout(180)}await p.getByText('Ghi kết quả',{exact:true}).click();await p.waitForTimeout(400);console.log((await run()).arts.note,(await run()).arts.rank[1])}
 else {await p.locator('.arc9 header button').first().click();await p.locator('.arc9').getByText('Rời bài').click()}
 console.log(width,id,errors)
}
assert.deepEqual(errors,[])
await p.close()
}
}finally{await browser.close();await server.close()}


