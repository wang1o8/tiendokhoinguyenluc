import {it,expect,vi} from 'vitest'
import {act,createElement} from 'react'
import {createRoot} from 'react-dom/client'
import {Arc} from '../../src/components/tuTien/Arc'
import {fresh} from '../../src/tuTien/arcade/stage'
import type {PlayerRun} from '../../src/tuTien/types'
const archive=vi.hoisted(()=>vi.fn())
vi.mock('../../src/tuTien/store',()=>({tuTienStore:{archiveArt:archive,getSnapshot:()=>({save:{muted:true}})}}))
it('touch release resets practice and keeps the same variant',()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true)
 vi.stubGlobal('requestAnimationFrame',()=>1)
 vi.stubGlobal('cancelAnimationFrame',()=>{})
 const ctx=new Proxy({},{get:()=>()=>({addColorStop(){}})})
 const mock=vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(ctx as CanvasRenderingContext2D)
 const root=createRoot(document.createElement('div'))
 try{
 const arc={...fresh(2),done:2,t:4}
 act(()=>root.render(createElement(Arc,{r:{pathId:'kiem_tu'} as PlayerRun,g:{id:1,free:true,s:2,arc,key:6,a:[]}})))
 const button=document.querySelector('.arc9 .go9')!
 expect(button.textContent).toBe('Luyện lại')
 act(()=>{button.dispatchEvent(Object.assign(new MouseEvent('pointerup',{bubbles:true}),{pointerType:'touch',isPrimary:true}))})
 expect(document.querySelector('[data-testid=start9]')?.textContent).toBe('Bắt đầu')
 expect(archive).toHaveBeenCalledTimes(1)
 expect(archive).toHaveBeenCalledWith(6,fresh(2),false,true)
 }finally{act(()=>root.unmount());mock.mockRestore();vi.unstubAllGlobals()}
})

