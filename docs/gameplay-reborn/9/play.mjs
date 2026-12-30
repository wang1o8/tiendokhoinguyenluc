import {preview} from 'vite'
import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:5719,strictPort:false}})
const browser=await chromium.launch({channel:'chrome'})
try{
for(const width of [390,1280]){
const p=await browser.newPage({viewport:{width,height:820},hasTouch:width===390})
p.setDefaultTimeout(12000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto(server.resolvedUrls.local[0])
const click=k=>p.getByTestId(k).click()
const run=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pham_nhan_tu_tien_lo.v2')).run)
await click('btn-new-journey')
for(let i=0;i<4;i++)await click('btn-create-next')
for(let id=0;id<12;id++){
 await p.locator('.arts9 summary').click()
 await p.getByLabel('Chọn môn').selectOption(String(id))
 await click(id===0?'real9':'free9')
 await p.getByTestId('game9').waitFor()
 const r=await run(),s=r.arts.game.s
 const seq=[[1,2,3].map(x=>(x+s)%5).concat(5),[1,2,3,7,11,15],[0,0,3,2],[0,0,0,0,0],[[0,1,4,7,8],[2,5,4,3,6],[8,7,4,1,0]][s],[0,1,2,0,1,2,3],[1,2,3].map(x=>(x+s+r.year+r.subLayer)%5),[[0,1,2,0,2],[1,1,0,2,2],[2,0,1,1,1]][s],[0,1,1,3],[1,2,5,2,1,0],[s,(s+1)%3,(s+2)%3,3],[(s+1)%3,(s+2)%3,s]][id]
 const cell=x=>p.locator('[data-testid=game9] [data-cell="'+x+'"]')
 for(const [i,x] of seq.entries()){
 if(await p.getByTestId('finish9').count())break
 if(id===3)await cell(x).scrollIntoViewIfNeeded()
 if(id===3)await p.waitForFunction(()=>document.querySelector('.arts9 circle')?.getBoundingClientRect().width>document.querySelector('.arts9 svg')?.getBoundingClientRect().width*.2)
 if(width===390)await cell(x).tap()
 else await cell(x).press('Enter')
 await p.waitForFunction(n=>JSON.parse(localStorage.getItem('pham_nhan_tu_tien_lo.v2')).run.arts.game.a.length>n,i)
 await p.waitForTimeout(100)
 if(i===0){
 const mid=await run()
 if(id===0||id===4){await p.reload();await p.getByTestId('game9').waitFor();assert.deepEqual((await run()).arts,mid.arts)}
 await p.getByTestId('game9').scrollIntoViewIfNeeded()
 await p.screenshot({path:'docs/gameplay-reborn/9/'+id+'-'+width+'.png'})
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 }
 }
 console.log(width,id,await p.getByTestId('finish9').innerText())
 await p.getByTestId('finish9').evaluate(b=>{b.click();b.click()})
 const after=await run()
 assert.equal(after.arts.rank[id],id===0?1:0)
}
await p.locator('.arts9 summary').click()
await p.getByLabel('Chọn môn').selectOption('4')
await click('free9')
await p.getByTestId('game9').waitFor()
const seal=(await run()).arts.game
await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
await p.getByText('Tiếp tục',{exact:true}).first().click()
const cells=[[0,1,4,7,8],[2,5,4,3,6],[8,7,4,1,0]][seal.s]
await p.locator('.board9').scrollIntoViewIfNeeded()
for(const [j,i] of cells.entries()){
 const box=await p.locator('[data-testid=game9] [data-cell="'+i+'"]').boundingBox()
 await p.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:4})
 if(!j)await p.mouse.down()
 await p.waitForTimeout(100)
}
await p.mouse.up()
assert.equal((await run()).arts.game.a.length,5)
console.log('drag and blur',width,errors)
assert.deepEqual(errors,[])
await p.close()
}
}finally{await browser.close();await server.close()}

