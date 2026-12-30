import {it,expect} from 'vitest'
import {maze} from '../../src/tuTien/arcade/qi'
import {fresh,Brush} from '../../src/tuTien/arcade/stage'
const b=new Brush({fillRect(){}} as unknown as CanvasRenderingContext2D,()=>{})
Object.assign(b,{dot(){},path(){},text(){},glow(){}})
it.each([0,1,2])('maze %i · door, save and fire',s=>{
 let z=fresh(s)
 const go=(arrow:number)=>maze(b,z,{arrow,down:false,start:false,end:false,p:[0,0],origin:[0,0]},.016)
 go(0);go(1)
 expect(z.done).toBe(0)
 z=JSON.parse(JSON.stringify(z))
 go(2);go(0)
 expect(z.done).toBe(2)
 z=fresh(s);z.t=28;go(-1)
 expect(z.done).toBe(-1)
})
import {createNewRun,rollInitialStats} from '../../src/tuTien/engine'
import {open,settle} from '../../src/tuTien/nghe'
const born=()=>createNewRun({name:'An',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])})
it.each([true,false])('reward once, practice %s',free=>{
 const r=born()
 open(r,1,free)
 const g=r.arts!.game!,z=fresh(g.s)
 for(const arrow of [0,2,1,0])maze(b,z,{arrow,down:false,start:false,end:false,p:[0,0],origin:[0,0]},.016)
 settle(r,g.key,z)
 settle(r,g.key,z)
 expect(r.arts!.rank[1]).toBe(free?0:1)
})
