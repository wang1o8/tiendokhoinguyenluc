import {it,expect} from 'vitest'
import {board,rapids,furnace,waves} from '../../src/tuTien/arcade/reborn'
import {fresh,type Brush,type Input} from '../../src/tuTien/arcade/stage'
const brush=new Proxy({},{get:()=>()=>{}}) as Brush
const u:Input={down:false,start:false,end:false,p:[0,0],origin:[0,0],arrow:-1}
it.each([0,1,2,3,4])('sliding board %i',level=>{
 const lengths=[]
 for(let seed=0;seed<50;seed++){
 const p={seed,base:0,level},a=board(p)
 lengths.push(a.length)
 expect(board(p)).toEqual(a)
 }
 console.log(level,Math.min(...lengths),Math.max(...lengths))
 expect(Math.min(...lengths)).toBeGreaterThan(4)
})
it('no input cannot win',()=>{
 for(const factory of [rapids,furnace,waves]){
 const z=fresh(0),scene=factory({seed:18,base:0,level:3})
 for(let i=0;i<2200&&!z.done;i++){z.t+=1/60;scene(brush,z,u,1/60)}
 expect(z.done).toBe(-1)
 }
})
it('swipe controls and dive',()=>{
 const scene=rapids({seed:1,base:0,level:0}),z=fresh(0)
 for(const key of [0,3,1])scene(brush,z,{...u,arrow:key},.01)
 expect(z.k).toBe(2);expect(z.v).toBeLessThan(0)
})
it('dual relic requires intact petals',()=>{
 for(const damage of [false,true]){
 const z=fresh(0),scene=furnace({seed:1,base:0,level:1})
 scene(brush,z,u,.01);z.h=91;if(damage)z.a.push(1)
 scene(brush,z,u,.01);expect(z.msg).toBe(damage?'Kiếm':'Kiếm Sen')
 }
})
it('reaches the levee in 35s by following visible rescue markers',()=>{
 const z=fresh(0),scene=rapids({seed:44,level:4,base:0})
 let dest=1
 const screen=new Proxy({},{get:(_,k)=>k==='text'?(p:number[],s:string)=>{if(s==='+'&&p[1]>145&&p[1]<220)dest=(p[0]-60)/120}:()=>{}}) as Brush
 for(let i=0;i<2200&&!z.done;i++){
 z.t+=1/60;scene(screen,z,{...u,arrow:z.k<dest?0:z.k>dest?2:-1},1/60)
 }
 expect(z.done).toBeGreaterThan(0)
 expect(z.miss).toBe(0)
 expect(z.t).toBeCloseTo(35,1)
})
it('swipes hot petals into the core for the combined relic',()=>{
 const z=fresh(0),scene=furnace({seed:5,level:0,base:0})
 for(let frame=0;frame<900&&!z.done;frame++){
 z.t+=1/60
 const i=z.echo.slice().sort((a,b)=>b[0]-a[0])[0]?.[1]??0
 const a=i*Math.PI/4
 scene(brush,z,{...u,end:frame%22===0,origin:[180+100*Math.cos(a),180+100*Math.sin(a)],p:[180,180]},1/60)
 }
 expect(z.msg).toBe('Kiếm Sen')
})
it('pushes lamps into the harbor by casting behind each lamp',()=>{
 const scene=waves({seed:24,level:0,base:0}),z=fresh(0)
 let source:[number,number]=[0,0]
 for(let frame=0;frame<2000&&!z.done;frame++){
 z.t+=1/60
 const start=frame%80===1
 if(start&&z.echo.length){
 const [x,y]=z.echo.slice().sort((a,b)=>b[1]-a[1])[0]
 source=[x+(x-180)*.1,Math.max(0,y-34)]
 }
 scene(brush,z,{...u,origin:source,p:source,start,end:frame%80===23},1/60)
 }
 expect(z.score).toBeGreaterThanOrEqual(3)
})
