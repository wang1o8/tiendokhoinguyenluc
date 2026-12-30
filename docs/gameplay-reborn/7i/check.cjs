const {chromium}=require('@playwright/test'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
for(const width of [390,1280]){
const p=await b.newPage({viewport:{width,height:820}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(require('url').pathToFileURL(require('path').resolve('docs/gameplay-reborn/7i/index.html')).href)
assert.equal(await p.locator('nav button').count(),2798)
await p.selectOption('#f',{index:3})
assert.equal(await p.locator('nav button').count(),5)
await p.selectOption('#f',{index:2})
await p.fill('#q','pham_ma_tu_ch0110_uong_mau_ken_ken')
assert.match(await p.innerText('article'),/Chờ năm/)
await p.locator('section button').first().click()
await p.waitForURL(/ch0113/)
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
assert.deepEqual(errors,[])
console.log(width,'OK')
}
}finally{await b.close()}
})()
