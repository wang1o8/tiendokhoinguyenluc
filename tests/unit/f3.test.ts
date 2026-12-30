import {test,expect,vi} from 'vitest'
import {rollInitialStats} from '../../src/tuTien/engine'
test('F3 isolates progression and launches each variant and opponent',async()=>{
 const old=location.href
 const key='pham_nhan_tu_tien_lo.v2'
 const before=localStorage.getItem(key)
 history.replaceState(null,'','/?f3=1')
 vi.stubGlobal('fetch',undefined)
 const audio=vi.spyOn(HTMLMediaElement.prototype,'play').mockResolvedValue(undefined)
 try{
  const {tuTienStore:s,inLab}=await import('../../src/tuTien/store')
  expect(inLab).toBe(true)
  const start=()=>{
   s.startNewRun({name:'An',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],pathId:'kiem_tu',...rollInitialStats('son_thon',[])})
   s.prepareLab('kiem_tu',902,false)
  }
  const run=()=>JSON.parse(sessionStorage.getItem('tien-do.f3.v1')!).run
  for(let id=0;id<12;id++)for(let v=0;v<3;v++){
   start()
   s.beginArt(id,false,v)
   expect(run().arts.game).toMatchObject({id,s:v})
  }
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
   start()
   s.rain(i,j)
   expect(run().activeCombat).toBeTruthy()
  }
  expect(localStorage.getItem(key)).toBe(before)
 }finally{
  history.replaceState(null,'',old)
  sessionStorage.removeItem('tien-do.f3.v1')
  audio.mockRestore()
  vi.unstubAllGlobals()
 }
})

