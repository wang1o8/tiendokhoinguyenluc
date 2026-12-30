import {chromium} from '@playwright/test'
import {resolve,sep} from 'node:path'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
const base='http://localhost:5743/',root=resolve('dist')
try{
for(const width of [390,1280]){
 const ctx=await b.newContext({viewport:{width,height:820},hasTouch:true,serviceWorkers:'block',offline:true})
 await ctx.route('**/*',r=>{
 const url=r.request().url()
 if(!url.startsWith(base))return r.abort()
 const path=resolve(root,decodeURIComponent(new URL(url).pathname.slice(1))||'index.html')
 if(!path.startsWith(root+sep)||!existsSync(path))return r.fulfill({status:404})
 return r.fulfill({path,contentType:path.endsWith('.js')?'application/javascript':path.endsWith('.jsonl')?'text/plain':undefined})
 })
 const p=await ctx.newPage(),errors=[]
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,120))})
 await p.goto(base)
 await p.getByTestId('btn-new-journey').click()
 for(let i=0;i<4;i++)await p.getByTestId('btn-create-next').click()
 const run=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pham_nhan_tu_tien_lo.v2')).run)
 const shot=async id=>{await p.waitForTimeout(400);await p.screenshot({path:'docs/gameplay-reborn/10/'+width+'-'+id+'.png'})}
 const press=name=>p.getByRole('button',{name,exact:true}).tap()
 for(const id of [13,12,14]){
 const menu=p.locator('.arts9').first()
 if(!await menu.locator('select').first().isVisible())await menu.locator('summary').tap()
 await menu.getByLabel('Chọn môn').selectOption(String(id))
 await menu.getByTestId('real9').tap()
 await p.locator('.fair10').waitFor()
 await shot(id)
 const t=(await run()).arts.game.table,v=t.lot.seed%3
 if(id===13){
 await p.getByLabel('Ánh xiên').fill(String([-35,0,35][v]))
 await press('Soi '+['chuôi','lưỡi','chắn tay'][v])
 await p.reload()
 await p.locator('.fair10').waitFor()
 assert.equal((await run()).arts.game.table.clues.length,1)
 await press(v===1?'Lõi rỗng':'Có kiếm hồn')
 }else if(id===12){
 for(const [a,c] of [['alibi','key'],['dawn','bell'],['oath','file']]){
 const card=k=>p.locator('[data-card='+k+']')
 await card(a).tap();await card(c).tap();await card(c).tap()
 await p.getByRole('button',{name:/Ghi vào án/}).tap()
 }
 await shot('links');await press('Đóng ấn kết án')
 }else await press('Bỏ giá')
 await press('Ghi kết quả')
 console.log(width,id,(await run()).arts.note,errors)
 }
 assert.deepEqual(errors,[])
 await ctx.close()
}
}finally{await b.close()}
