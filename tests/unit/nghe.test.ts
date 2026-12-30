import {test,expect} from 'vitest'
import {createNewRun,rollInitialStats} from '../../src/tuTien/engine'
import {open,play,view,settle,names} from '../../src/tuTien/nghe'
const born=()=>createNewRun({name:'An',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])})
test.each(names)('%s',title=>{
 for(const free of [true,false])for(let i=0;i<3;i++){
 const r=born(),id=names.indexOf(title)
 r.rngState=i
 if(id===6)r.pathId='phap_tu'
 if(id===8)r.river={saved:0,shards:2,voyages:0,forged:0,best:0,last:''}
 open(r,id,free)
 const g=r.arts!.game!,s=g.s
 const seq=[[1,2,3].map(x=>(x+s)%5).concat(5),[1,2,3,7,11,15],[0,0,3,2],[0,0,0,1],[[0,1,4,7,8],[2,5,4,3,6],[8,7,4,1,0]][s],[0,1,2,0,1,2,3],[1,2,3].map(x=>(x+s+r.year+r.subLayer)%5),[[0,1,2,0,2],[1,1,0,2,2],[2,0,1,1,1]][s],[0,1,1,3],[1,2,5,2,1,0],[s,(s+1)%3,(s+2)%3,3],[(s+1)%3,(s+2)%3,s]][id]
 for(const x of seq){
 const n=g.a.length
 play(r,g.key,n,x,1)
 const copy=JSON.stringify(g)
 play(r,g.key,n,x,1)
 expect(JSON.stringify(g)).toBe(copy)
 }
 expect(view(r,g).win,JSON.stringify(view(r,g))).toBe(true)
 const msg=settle(r,g.key)
 expect(!!msg).toBe(!free)
 expect(settle(r,g.key)).toBeUndefined()
 expect(r.arts!.rank[id]).toBe(free?0:1)
 if(id===8&&!free)expect(r.river?.gift).toBe('blade')
 if(id===9&&!free)expect(r.river?.saved).toBe(2)
 }
})
test('failure, old save, limits and idempotent settlement',()=>{
 const r=born()
 delete r.arts
 open(r,8,false)
 expect(r.arts).toBeUndefined()
 open(r,0,false)
 const g=(r as ReturnType<typeof born>).arts!.game!
 play(r,g.key,0,5)
 expect(view(r,g).fail).toBe(true)
 const before=r.spirit
 settle(r,g.key)
 settle(r,g.key)
 expect(r.spirit).toBe(before-3)
 expect(r.gauges?.tam_ma).toBeGreaterThanOrEqual(2)
})
test('exact breath threshold, automation gate, failed stroke',()=>{
 const r=born()
 open(r,3,true)
 const g=r.arts!.game!
 for(const x of [0,0,1,1,1])play(r,g.key,g.a.length,x,1)
 expect(view(r,g).win).toBe(true)
 settle(r,g.key)
 open(r,4,true)
 const seal=r.arts!.game!
 play(r,seal.key,0,-2)
 expect(seal.a).toEqual([])
 play(r,seal.key,0,3)
 expect(view(r,seal).fail).toBe(true)
})
