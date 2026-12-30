import {preview} from 'vite'
const server=await preview({preview:{port:5790}})
import {chromium} from '@playwright/test'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']})
try{
 const p=await browser.newPage({viewport:{width:390,height:820}})
 p.setDefaultTimeout(25000)
 p.on('pageerror',e=>console.log(e.message))
 console.log(server.resolvedUrls);await p.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
 const click=k=>p.getByTestId(k).click()
 await click('btn-new-journey')
 for(let i=0;i<4;i++)await click('btn-create-next')
 await click('rain')
 await p.locator('.timing8').click()
 await click('guard')
 await p.waitForTimeout(1150)
 console.log(await p.getByTestId('combat-card').innerText())
 await p.screenshot({path:'docs/gameplay-reborn/8/pilot.png'})
}finally{await browser.close();await server.close()}

