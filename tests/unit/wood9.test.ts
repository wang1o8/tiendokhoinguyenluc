import {expect,it} from 'vitest'
import {begin,sequence,check,goal,judge,line,type Cue} from '../../src/tuTien/arcade/wood'
import {plan} from '../../src/tuTien/arcade/procedural'
import {open,settle} from '../../src/tuTien/nghe'
import {createNewRun,rollInitialStats} from '../../src/tuTien/engine'
const born=()=>createNewRun({name:'An',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])})
it.each([0,1,2,3,4])('verified sequences at tier %i',level=>{
 const found=new Set<number>()
 for(let seed=0;seed<200;seed++){
  const p={level,base:0,seed}
  const a=sequence(p),z=begin(p)
  expect(sequence(p)).toEqual(a)
  for(const [i,c] of a.entries()){
   if(z.done)break
   found.add(c.kind)
   expect(a.slice(Math.max(0,i-3),i).some(x=>x.kind===c.kind)).toBe(false)
   const tap=c.kind===8||c.kind===10
   const err=check(c,tap?[[c.x,c.y]]:line(c),c.kind===10?.58:.15)
   expect(err).toBe('')
   judge(z,p,c,err)
   if(c.kind===12){
    expect(z.second).toBe(true)
    expect(check(c,line(c),.2,true)).toBeTruthy()
    judge(z,p,c,check(c,line(c,true),.2,true))
   }
   z.cool=0
  }
  expect(z.done).toBe(1+level*.25)
  expect(z.score).toBe(goal(p))
 }
 expect(found.size).toBe([6,10,12,13,13][level])
})
it('rejects reversed, short, straightened, premature and off-target hits',()=>{
 const c:Cue={kind:0,dir:0,x:180,y:170,duration:1}
 expect(check(c,line(c).reverse(),.2)).toBeTruthy()
 expect(check(c,[[160,170],[191,170]],.2)).toBeTruthy()
 expect(check({...c,kind:11},line(c),.2)).toBeTruthy()
 expect(check({...c,kind:10},[[180,170]],.45)).toBeTruthy()
 expect(check({...c,kind:8},[[180,210]],.1)).toBeTruthy()
})
it('settles once after restore, including training and failure',()=>{
 for(const free of [true,false])for(const fail of [true,false]){
 const r=born()
 open(r,10,free)
 const g=r.arts!.game!,p=plan(r,10,g.key,4,42,true)
 g.plan=p
 const z=begin(p)
 for(const c of sequence(p)){judge(z,p,c,fail?'Hụt':'');z.cool=0}
 expect(z.done).toBe(fail?-1:2)
 g.arc=z
 const saved=JSON.parse(JSON.stringify(r))
 settle(saved,g.key,saved.arts.game.arc)
 const snapshot=JSON.stringify(saved)
 settle(saved,g.key,z)
 expect(JSON.stringify(saved)).toBe(snapshot)
 expect(saved.arts.rank[10]).toBe(!free&&!fail?1:0)
 }
})
