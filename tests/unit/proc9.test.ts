import {expect,it} from 'vitest'
import {fresh,type P,type Brush,type Input} from '../../src/tuTien/arcade/stage'
import {breath} from '../../src/tuTien/arcade/qi'
import {storm,rune,seal} from '../../src/tuTien/arcade/ritual'
import {course} from '../../src/tuTien/arcade/reborn'
const b=new Proxy({c:{fillRect(){},strokeRect(){}}},{get:(o,k)=>k==='c'?o.c:()=>{}}) as unknown as Brush
const tap=(p:P):Input=>({p,origin:p,down:false,end:false,start:true,arrow:-1})
it('accepts six yin and yang taps, even down and up in one frame',()=>{
 const z=fresh(0);z.seed=20
 for(let i=0;i<6;i++){
 const dark=!!(21&(1<<i))
 z.v=1+i*2.28+.21-(dark?Math.PI:0)
 breath(b,z,{...tap([dark?60:300,345]),end:true},0)
 expect(z.n).toBe(i+1)
 }
 expect(z.done).toBe(2)
})
it('rejects wrong pad and accepts the dark orb on the right',()=>{
 const z=fresh(0);z.seed=0;z.v=1-Math.PI
 breath(b,z,tap([300,345]),0)
 expect(z.miss).toBe(1)
 breath(b,z,tap([253,294]),0)
 expect(z.n).toBe(1)
})
it('generated runes replay and can be drawn in order',()=>{
 const unique=new Set()
 for(let seed=0;seed<200;seed++){
 const z=fresh(0);z.seed=seed;z.level=seed%5
 const pts=rune(seed,z.level)
 expect(pts).toEqual(rune(seed,z.level))
 unique.add(JSON.stringify(pts))
 z.t=z.h=z.v=3
 for(let i=1;i<pts.length;i++)for(let j=0;j<30;j++){
 const [x,y]=pts[i-1],q=pts[i]
 z.pts.push([x+(q[0]-x)*j/30,y+(q[1]-y)*j/30])
 }
 seal(b,z,{...tap(pts.at(-1)!),start:false,end:true},0)
 expect(z.done).toBe(2)
 }
 expect(unique.size).toBeGreaterThan(195)
})
it('lightning resolves in less than .8 seconds at base speed',()=>{
 const z=fresh(0);z.seed=1
 for(let i=0;i<48;i++)storm(b,z,tap([55,80]),1.4/60)
 expect(z.n).toBeGreaterThan(0)
})
it('each 3D rescue marker stays out of obstacle lane',()=>{
 for(let seed=0;seed<100;seed++)for(const [,lane,,offset] of course({seed,level:4,base:0}))expect((lane+offset)%3).not.toBe(lane)
})
