import {it,expect} from 'vitest'
import {fresh,Brush,type Input,type P} from '../../src/tuTien/arcade/stage'
import {dummy,seal} from '../../src/tuTien/arcade/ritual'
import {maze} from '../../src/tuTien/arcade/qi'
import {flood,mirror} from '../../src/tuTien/arcade/world'
import {gauge} from '../../src/tuTien/arcade/paint'
const b=new Brush({fillRect(){},strokeRect(){},save(){},translate(){},rotate(){},restore(){}} as unknown as CanvasRenderingContext2D,()=>{})
Object.assign(b,{sprite(){},path(){},dot(){},glow(){},stroke(){},text(){}})
function swipe(origin:P,p:P):Input{return {origin,p,down:false,start:false,end:true,arrow:-1}}
it('ignores touch jitter, including near a junction',()=>{
 const z=fresh(0)
 maze(b,z,swipe([45,50],[55,49]),0)
 expect(z.k).toBe(0)
 maze(b,z,swipe([45,50],[95,49]),0)
 expect(z.k).toBe(5)
})
it('requires a strike to cross the mark',()=>{
 for(const [y,score] of [[10,0],[180,1]]){
  const z=fresh(0)
  dummy(b,z,swipe([70,y],[260,y]),.01)
  expect(z.score).toBe(score)
 }
})
it('rescue waits for side selection and charges weight only once',()=>{
 const z=fresh(0)
 z.x=308;z.y=180
 const u=swipe([100,180],[100,180])
 flood(b,z,u,0)
 expect([z.k,z.score]).toEqual([1,0])
 u.start=true
 flood(b,z,u,0);flood(b,z,u,0)
 expect([z.h,z.score,z.k]).toEqual([-1,1,0])
})
it('rejects a stationary slash',()=>{
 const z=fresh(0)
 z.pts=[[288,180],[288,180],[288,180]]
 mirror(b,z,swipe([288,180],[288,180]),.016)
 expect(z.n).toBe(0)
})
it('seal requires starting on the red dot',()=>{
 const z=fresh(0)
 z.t=z.v=z.h=3
 z.pts=[[60,284],[180,52],[300,284],[60,284]]
 seal(b,z,swipe([60,284],[60,284]),0)
 expect(z.done).toBe(-1)
})
it('keeps all progress meters and clocks within bounds',()=>{
 for(let i=0;i<12;i++){
 const z=fresh(0);z.t=25;z.score=8;z.n=10
 const {ratio,left}=gauge(i,z,'kiem_tu')
 expect(ratio).toBeGreaterThanOrEqual(0)
 expect(ratio).toBeLessThanOrEqual(1)
 if(left!==null)expect(left).toBe(i===9?10:i===7?7:0)
 z.t=35
 if(left!==null)expect(gauge(i,z,'kiem_tu').left).toBe(0)
 }
})

