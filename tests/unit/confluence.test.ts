import {test,expect} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
import {createNewRun,advanceSeason,fieldEvents,openStoryEvent,resolveChoiceWithRoll,commitDiceOutcome,registerExternalEvents,canOpenStory,getEventById} from '../../src/tuTien/engine'
import {CULTIVATION_PATHS,type PlayerRun,type CultivationPathId} from '../../src/tuTien/types'
import {begin,options,validate,type Route} from '../../src/tuTien/orchestra'
import {era,river,bell,war,move,saveLocal,revisit,windowAt,sceneAt} from '../../src/tuTien/confluence'
import {examine,conclude,review,pending} from '../../src/tuTien/dossier'
import {archive,inherit} from '../../src/tuTien/kin'
import {convertExternalPack} from '../../src/tuTien/packLoader'
import {investigate,reports} from '../../src/tuTien/fieldwork'
import {LOCATIONS} from '../../src/tuTien/data'
const read=(p:string)=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const tags={catastrophe:false,mature:false,gore:false}
const root='public/orchestra/releases/'+read('public/orchestra/manifest.json').release+'/'
const load=(id:string):Route=>validate(read(root+id+'.json'))
const born=(pathId?:CultivationPathId)=>{
 const r=createNewRun({name:'Liên',mode:'custom',gender:'female',pathId,backgroundId:'duoc_dong',talentIds:[],rootSeed:12,stats:{can_co:8,nhuc_than:8,than_thuc:8,khi_van:8,ngo_tinh:8,than_phap:8},thienTuPct:0})
 r.rngState=7
 return r
}
const files:string[]=read('public/story/manifest.json').packs
const events=files.flatMap(file=>convertExternalPack(read('public'+file),CULTIVATION_PATHS.find(x=>file.includes('/'+x.id+'/'))?.id))
test('manifest, all EX files, location gates, chain targets and item effects',()=>{
 registerExternalEvents(events)
 const disk=readdirSync('public/story/packs',{recursive:true,encoding:'utf8'}).filter(x=>x.endsWith('.json')).map(x=>'/story/packs/'+x.replaceAll('\\','/'))
 expect([...files].sort()).toEqual(disk.sort())
 expect(new Set(events.map(x=>x.id)).size).toBe(events.length)
 let ex=0
 for(const e of events){
 if(e.packId?.includes('_ex'))ex++
 if(getEventById(e.id)!==e)throw Error(e.id)
 if(e.locations?.length&&!LOCATIONS.some(l=>e.locations?.includes(l.id)&&l.minStage<=(e.maxStage??9)))throw Error(e.id)
 for(const c of e.choices)for(const o of [c.pass,c.fail,c.crit,c.fumble])for(const k of [o?.next,o?.queueEvent?.id])if(k&&!getEventById(k))throw Error(k)
 }
 console.log('packs',files.length,'events',events.length,'EX',ex)
 expect(ex).toBeGreaterThanOrEqual(473)
})
test('every registered path event passes runtime gates with its declared prerequisites',()=>{
 const run=born(),bad:string[]=[]
 for(const e of events){
 const t=e.condition?.match(/^([a-z_]+)\s*(>=|<=|>|<|==)\s*(-?\d+)$/)
 const location=LOCATIONS.filter(l=>(!e.world||l.worldId===e.world)&&(!e.locations?.length||e.locations.includes(l.id))).sort((a,b)=>a.minStage-b.minStage)[0]
 if(!location){bad.push(e.id);continue}
 const r={...run,age:e.exactAge??Math.max(18,e.minAge??0),stage:Math.max(location.minStage,e.minStage??1),locationId:location.id,pathId:e.requirePaths?.[0],flags:[...new Set([...(e.needFlags??[]),...e.choices.flatMap(c=>c.req?.map(x=>x.flag??'')??[])])],gauges:t?{[t[1]]:Number(t[3])+(t[2]==='>'?1:t[2]==='<'?-1:0)}:{}} as PlayerRun
 if(!canOpenStory(r,e))bad.push(e.id)
 }
 expect(bad).toEqual([])
})
test('eight paths, queue cannot leak into random leads, double commit is inert',()=>{
 registerExternalEvents(events)
 for(const path of CULTIVATION_PATHS){
 const r=born(path.id)
 r.stage=2
 const e=fieldEvents(r).find(x=>x.choices.some(c=>c.check))!
 expect(e).toBeDefined()
 r.queuedEvents=[{id:e.id,turnsLeft:2}]
 expect(fieldEvents(r)).not.toContain(e)
 r.queuedEvents[0].turnsLeft=0
 expect(fieldEvents(r)[0]).toBe(e)
 openStoryEvent(r,e)
 const i=e.choices.findIndex(c=>c.check)
 resolveChoiceWithRoll(r,e.choices[i],i,20)
 commitDiceOutcome(r)
 const after=structuredClone(r)
 commitDiceOutcome(r)
 expect(r).toEqual(after)
 expect(r.queuedEvents).toHaveLength(0)
 }
})
test('year gates and map gate precede arrival',()=>{
 const r=born()
 expect(era(r)).toBe(-12)
 expect(windowAt(r,river).ready).toBe(true)
 for(const [id,y,site] of [[bell,12,'van_tan'],[war,17,'thai_nhac']] as const){
 const q=load(id)
 r.locationId=site
 advanceSeason(r,(y-1-r.year)*4)
 expect(()=>sceneAt(r,q,tags)).toThrow()
 advanceSeason(r,4)
 const l=sceneAt(r,q,tags)
 expect(l.s.abs_year).toBe(y-13)
 r.locationId='gia_nguyen'
 expect(saveLocal(r,q,l)).toBe(false)
 }
})
test('same character witnesses both generations, choices never advance the world',()=>{
 const q=load(river),r=born(),who=r.incarnation
 for(let i=0;i<50;i++){
 const w=windowAt(r,river)
 if(w.done)break
 if(w.start>r.year)advanceSeason(r,4*(w.start-r.year))
 const old=r.books?.[river],l=revisit(r,q,tags)
 const before=r.year
 let next=l
 if(old&&l.revision===old.revision){
 if(pending(l))next=review(l,'publish')
 else if(l.id==='bskt_y0_mortal_03'&&l.verdict==null){
 const ids=['duty','tide','tracing']
 const k=ids.find(id=>!l.draft?.found.includes(id)||!l.draft.slots.includes(id))
 next=k?examine(l,k,l.draft?.found.includes(k)):conclude(l)
 }else{
 const cs=options(q,l,tags)
 next=move(r,q,l,cs[l.id==='bskt_child_mortal_02'?1:0],tags)
 }
 }
 expect(saveLocal(r,q,next,old)).toBe(true)
 expect(saveLocal(r,q,next,old)).toBe(false)
 expect(r.year).toBe(before)
 expect(r.age).toBe(r.year+9)
 expect(r.incarnation).toBe(who)
 expect(r.ending).toBeFalsy()
 }
 expect(r.books?.[river].world?.done).toBe(true)
 expect(r.books?.[river].layers?.review).toBe('publish')
 expect(r.journey?.claims).toEqual([river])
})
test('legacy and actual child inherit evidence without old receipt or impersonation',()=>{
 const r=born(),q=load(river)
 const l=begin(q,0,0,0,tags)
 l.session='before';l.s.owner=r.incarnation;r.books={[river]:l}
 expect(saveLocal(r,q,revisit(r,q,tags),l)).toBe(true)
 r.kin={trust:[0,0,0],ranks:{},start:1,history:{lives:[],used:[]},child:{name:'An',birth:20}}
 advanceSeason(r,4*65)
 expect(r.ending).toBeTruthy()
 const m={chronicle:archive(r,{} as never)} as Parameters<typeof inherit>[1]
 const child=born()
 inherit(child,m,true)
 expect(child.books?.[river].s.owner).toBe(child.incarnation)
 expect(child.books?.[river].session).not.toBe('before')
 const stranger=born()
 inherit(stranger,m,false)
 expect(stranger.books).toBeUndefined()
})
test('field research charges once and cannot run while occupied',()=>{
 const r=born(),x=reports(r)[0]
 const before=r.spirit
 expect(investigate(r,x.id,'watch')).toBeTruthy()
 expect(investigate(r,x.id,'watch')).toBeUndefined()
 expect(r.spirit).toBe(before-4)
})

test('long retreat bypasses an expired childhood scene instead of replaying it',()=>{
 const r=born(),q=load(river)
 const start=revisit(r,q,tags)
 expect(saveLocal(r,q,start)).toBe(true)
 advanceSeason(r,80)
 const next=revisit(r,q,tags)
 expect(next.id).not.toBe(start.id)
 expect(next.history.some(h=>h.text===q.nodes[0].if_missed.summary)).toBe(true)
 expect(saveLocal(r,q,next,start)).toBe(true)
 expect(r.year).toBe(21)
})
test('EX paths link across flags, no dependency on another lineage',()=>{
 for(const p of CULTIVATION_PATHS){
 const group=events.filter(e=>e.requirePaths?.includes(p.id))
 const flags=new Set<string>()
 let size=-1
 while(size!==flags.size){
 size=flags.size
 for(const e of group){
 if(e.needFlags?.some(k=>!flags.has(k)))continue
 for(const c of e.choices){
 if(c.req?.some(q=>q.flag&&!flags.has(q.flag)))continue
 for(const out of [c.pass,c.fail,c.crit,c.fumble])for(const f of out?.flags??[])flags.add(f)
 }
 }
 }
 expect(group.filter(e=>e.needFlags?.some(k=>!flags.has(k))).map(e=>e.id)).toEqual([])
 }
})
test('all four bell perspectives and all three war perspectives through the normal calendar',()=>{
 const seen=new Set<string>()
 for(const [arc,y,loc,paths] of [[bell,12,'van_tan',['kiem_tu','ngu_thu_tu','merchant',undefined]],[war,17,'thai_nhac',['phap_tu','quy_tu',undefined]]] as const){
 for(const p of paths){
 const r=born(p==='merchant'?undefined:p)
 if(p==='merchant')r.backgroundId='gia_nguyen_thuong'
 const q=load(arc)
 advanceSeason(r,(y-1)*4)
 r.locationId=loc
 for(let i=0;i<40;i++){
 const w=windowAt(r,arc)
 if(w.done)break
 if(w.start>r.year)advanceSeason(r,(w.start-r.year)*4)
 if(r.ending)break
 r.locationId=w.site
 const prev=r.books?.[arc],l=revisit(r,q,tags)
 if(!prev)seen.add(l.id)
 const next=prev&&l.revision===prev.revision?move(r,q,l,options(q,l,tags)[0],tags):l
 expect(saveLocal(r,q,next,prev)).toBe(true)
 }
 expect(r.books?.[arc].world?.done||!!r.ending).toBe(true)
 console.log(arc,p,r.year,r.books?.[arc].id,r.ending?.endingId)
 }
 }
 expect(seen.size).toBe(7)
})

test('scheduled evidence, scene ID and reward stay sealed until the actual meeting',()=>{
 const r=born(),q=load(river)
 const first=revisit(r,q,tags)
 expect(saveLocal(r,q,first)).toBe(true)
 const next=move(r,q,first,options(q,first,tags)[0],tags)
 const saved=r.tuVi
 expect(saveLocal(r,q,next,first)).toBe(true)
 const waiting=r.books![river]
 expect(waiting.id).toBe(first.id)
 expect(waiting.s.exhibits).toEqual(first.s.exhibits)
 expect(r.tuVi).toBe(saved)
 expect(()=>revisit(r,q,tags)).toThrow()
 advanceSeason(r,24)
 const active=revisit(r,q,tags)
 expect(active.id).toBe('bskt_child_mortal_02')
 expect(saveLocal(r,q,active,waiting)).toBe(true)
 expect(r.tuVi).toBe(saved+2)
 expect(saveLocal(r,q,active,waiting)).toBe(false)
})
