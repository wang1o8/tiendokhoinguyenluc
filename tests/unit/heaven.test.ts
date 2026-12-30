import {it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {createNewRun,rollInitialStats,advanceSeason} from '../../src/tuTien/engine'
import {begin,attempt,validate,options,meets,type Route} from '../../src/tuTien/orchestra'
import {recordLife,passDays,task,absolute,dateOf,compatible} from '../../src/tuTien/heaven'
const born=()=>createNewRun({name:'An',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])})
const root='public/orchestra/releases/'+JSON.parse(readFileSync('public/orchestra/manifest.json','utf8')).release+'/'
const route=(name='ben_nuoc_cuoi_dong'):Route=>JSON.parse(readFileSync(root+name+'.json','utf8'))
const tags={catastrophe:true,gore:true,mature:true}
it('rejects duplicates, bad conditions, terminal traps, missing links, invalid versions',()=>{
 for(const key of ['duplicate','condition','trap','ref','version']){
 const r=route(),n=r.nodes[0],o=n.choices[0].outcomes[0]
 if(key==='trap')o.next=n.id
 if(key==='ref')o.next='absent'
 if(key==='condition')n.requires=[{key:'silver',op:'nonsense',value:1}]
 if(key==='duplicate')r.nodes.push(n)
 if(key==='version')r.version=''
 expect(()=>validate(r)).toThrow()
 }
})
it('calendar rolls through five intercalary days and preserves a legacy run',()=>{
 const r=born();delete r.heaven;r.seasonIdx=3
 const before=absolute(r)
 expect(passDays(r,-1)).toBe(false)
 passDays(r,90);expect(dateOf(r)).toContain('Giao Thời')
 passDays(r,5);expect(r.seasonIdx).toBe(0);expect(absolute(r)-before).toBe(95)
 r.age=r.maxAge-1;r.seasonIdx=3
 expect(passDays(r,95)).toBe(false)
})
it('seasonal catch-up and twenty years match, including war, herb and discoveries',()=>{
 const r=born();r.maxAge=r.age+60;r.linhThach=50
 expect(task(r,'plant')).toBe(true);expect(task(r,'plant')).toBe(false)
 const s=structuredClone(r)
 advanceSeason(r,80)
 for(let i=0;i<80;i++)advanceSeason(s)
 expect(s.heaven).toEqual(r.heaven);expect(s.atlas).toEqual(r.atlas)
 expect(r.flags).toContain('revived_art')
 expect(r.inventory.some(x=>x.defId==='hoang_long_dan')).toBe(true)
 expect(r.heaven?.news.some(x=>x.includes('kho lương'))).toBe(true)
})
it('the fourth route uses real seasons, location, history, partial rolls and content gates',()=>{
 const r=validate(route()),l=begin(r,0,0,0,tags),n=r.nodes[1]
 expect(meets(l.s,n.requires)).toBe(false)
 const s=attempt(r,l,options(r,l,tags)[0],tags,1)
 expect(s.s.season).toBe('Giao_Thoi');expect(s.s.location).toBe('gia_nguyen')
 expect(meets({...s.s,location:'elsewhere'},n.requires)).toBe(false)
 for(const [i,die] of [1,7,13].entries()){
 const result=attempt(r,s,options(r,s,tags)[0],tags,die)
 expect(result.id).toBe(['lost','wet','safe'][i])
 expect(result.axes?.ferry).toBe(result.id)
 if(die===7)expect(result.s.last_check.grade).toBe('Một phần')
 }
 n.content_tags=['gore'];expect(options(r,l,{...tags,gore:false})).toHaveLength(0)
})
it('bound claims survive reload, replay, namesakes and new sessions',()=>{
 const r=born(),other=born(),q=validate(route()),l=begin(q,0,0,0,tags)
 l.session='a';l.s.owner=r.incarnation
 expect(recordLife(other,q.arc_id,l)).toBe(false)
 expect(recordLife(r,q.arc_id,l)).toBe(true)
 const n=attempt(q,l,options(q,l,tags)[0],tags,1)
 expect(recordLife(r,q.arc_id,n,l)).toBe(true)
 const last=attempt(q,n,options(q,n,tags)[0],tags,20)
 const count=()=>r.inventory.find(x=>x.defId==='hoang_long_dan')?.qty??0
 const before=count()
 expect(recordLife(r,q.arc_id,last,n)).toBe(true)
 expect(recordLife(JSON.parse(JSON.stringify(r)),q.arc_id,last,n)).toBe(false)
 l.session='b';expect(recordLife(r,q.arc_id,l)).toBe(true)
 const next=attempt(q,l,options(q,l,tags)[0],tags,1)
 recordLife(r,q.arc_id,next,l);recordLife(r,q.arc_id,attempt(q,next,options(q,next,tags)[0],tags,20),next)
 expect(count()).toBe(before+1)
 expect(compatible({...q,version:'v1.1'},last)?.id).toBe('safe')
 expect(compatible({...q,version:'v2.0'},last)).toBeUndefined()
})
it('real death mid-story persists without killing the main character',()=>{
 const r=born(),q=validate(route('ben_song_khong_ten'))
 let l=begin(q,0,0,0,tags);l.session='family';l.s.owner=r.incarnation
 recordLife(r,q.arc_id,l)
 for(let i=0;i<30&&l.s.pc_alive;i++){
 const next=attempt(q,l,options(q,l,tags)[0],tags,10)
 expect(recordLife(r,q.arc_id,next,l)).toBe(true)
 l=next
 }
 const reload=JSON.parse(JSON.stringify(r))
 expect(reload.books[q.arc_id].s.pc_alive).toBe(false)
 expect(reload.books[q.arc_id].s.pc_death_year).toBeDefined()
 expect(reload.ending).toBeFalsy()
})
it('expiry, old choices and a locked location cannot bypass the scene gate',()=>{
 const q=validate(route()),l=begin(q,0,0,0,tags),c=options(q,l,tags)[0]
 expect(()=>attempt(q,l,c,tags,0)).toThrow()
 l.s.location='wrong';expect(options(q,l,tags)).toHaveLength(0)
 l.s.location='gia_nguyen';l.s.abs_year=2
 expect(options(q,l,tags)).toHaveLength(0)
})
it('war aid is unique, investigation and long retreat consume exact days',()=>{
 const r=born();r.maxAge=100;r.locationId='gia_nguyen'
 r.year=3;r.seasonIdx=3;advanceSeason(r)
 expect(task(r,'escort')).toBe(true);expect(task(r,'escort')).toBe(false)
 const start=absolute(r)
 for(let i=0;i<3;i++)expect(task(r,'trace')).toBe(true)
 expect(task(r,'trace')).toBe(false)
 expect(absolute(r)-start).toBe(15)
 expect(task(r,'interlude')).toBe(true)
 expect(task(r,'interlude')).toBe(false)
 const now=absolute(r)
 expect(passDays(r,7300)).toBe(true)
 expect(absolute(r)-now).toBe(7300);expect(dateOf(r)).toContain('Giao Thời')
})
it('two linked arcs stay separate and a stale write cannot roll either back',()=>{
 const r=born()
 for(const id of ['ben_song_khong_ten','ben_nuoc_cuoi_dong']){
 const q=validate(route(id)),l=begin(q,0,0,0,tags);l.s.owner=r.incarnation;l.session=id
 expect(recordLife(r,id,l)).toBe(true)
 const next=attempt(q,l,options(q,l,tags)[0],tags,10)
 expect(recordLife(r,id,next,l)).toBe(true)
 expect(recordLife(r,id,next,l)).toBe(false)
 }
 expect(Object.keys(r.books!)).toHaveLength(2)
})
