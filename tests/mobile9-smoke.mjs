import {chromium} from '@playwright/test'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const dir='docs/gameplay-reborn/mobile9'
mkdirSync(dir,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:5741}})
const base=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
try{
const ctx=await browser.newContext({hasTouch:true,viewport:{width:390,height:820},serviceWorkers:'block'})
await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
const p=await ctx.newPage()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
p.setDefaultTimeout(12000)
const canvas=p.locator('.arc9 canvas')
const client=await ctx.newCDPSession(p)
async function swipe(x,y,dx,dy){
 const box=await canvas.boundingBox()
 for(let i=0;i<=10;i++){
 await client.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':i===10?'touchEnd':'touchMove',touchPoints:i===10?[]:[{x:box.x+box.width*(x+i*dx/9)/360,y:box.y+box.height*(y+i*dy/9)/360}]})
 await p.waitForTimeout(17)
 }
}
for(const width of [390,1280]){
 await p.setViewportSize({width,height:820})
 for(let id=0;id<12;id++){
 await p.goto(base+'?f3=1&try=art:'+id+'&variant=0&free=1&dao=kiem_tu',{waitUntil:'domcontentloaded'})
 await p.getByTestId('start9').waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(140)
 const fit=await p.locator('.arc9').evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])
 console.log(width,id,fit,errors.length)
 assert.ok(fit.every(x=>x<3))
 await p.screenshot({path:dir+'/'+width+'-'+id+'.png'})
 await p.getByTestId('start9').tap()
 if(id===1){
 for(const step of [[120,0],[-120,0],[0,120],[120,0]])await swipe(180,180,...step)
 await p.getByText('Thành công',{exact:true}).waitFor()
 await p.getByText('Luyện lại',{exact:true}).tap()
 await p.waitForTimeout(280)
 await p.getByTestId('start9').waitFor()
 }else{
 if(id===10)await swipe(103,180,160,0)
 await p.waitForTimeout(240)
 await p.locator('.arc9 header button').first().tap()
 await p.getByText('Tiếp tục',{exact:true}).waitFor()
 if(id===10)assert.match(await p.locator('.read9').innerText(),/1\/6/)
 if(id===2){await p.reload();await p.getByText('Tiếp tục',{exact:true}).waitFor()}
 }
 }
}
assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
