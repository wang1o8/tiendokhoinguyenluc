import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {createNewRun,advanceSeason,fieldEvents,openStoryEvent,resolveChoiceWithRoll,commitDiceOutcome,registerExternalEvents,reqMet,getEventById} from '../../src/tuTien/engine'
import {CULTIVATION_PATHS,type PlayerRun,type CultivationPathId} from '../../src/tuTien/types'
import {archive,inherit} from '../../src/tuTien/kin'
import {convertExternalPack} from '../../src/tuTien/packLoader'
import {LOCATIONS} from '../../src/tuTien/data'
const read=(p:string)=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const born=(pathId?:CultivationPathId)=>{
 const r=createNewRun({name:'Liên',mode:'custom',gender:'female',pathId,backgroundId:'duoc_dong',talentIds:[],rootSeed:12,stats:{can_co:8,nhuc_than:8,than_thuc:8,khi_van:8,ngo_tinh:8,than_phap:8},thienTuPct:0})
 r.rngState=7
 return r
}
const files:string[]=read('public/story/manifest.json').packs
const events=files.flatMap(file=>convertExternalPack(read('public'+file),CULTIVATION_PATHS.find(x=>file.includes('/'+x.id+'/'))?.id))
import {catalog,order,post,count} from '../../src/tuTien/frontier'
import {volumes,due,unlocked,chapter} from '../../src/tuTien/pathSaga'
registerExternalEvents(events)
function resolve(r:PlayerRun,id:string,side=0,die=20){
 const e=getEventById(id)!
 openStoryEvent(r,e)
 const choices=e.choices.filter(c=>!c.req?.some(q=>!reqMet(r,q)))
 const c=choices[side%choices.length]
 expect(c,id).toBeDefined()
 resolveChoiceWithRoll(r,c,e.choices.indexOf(c),die)
 commitDiceOutcome(r)
 const after=JSON.stringify(r)
 commitDiceOutcome(r)
 expect(JSON.stringify(r)).toBe(after)
 if(r.activeEvent?.dieEndingId)finishRunInPlace(r,r.activeEvent.dieEndingId)
 else r.activeEvent=null
}
test('8 paths, alternate lives, seasonal dispatch without repeat or early encounter',()=>{
 for(const p of CULTIVATION_PATHS)for(const seed of [7,23,42]){
  const r=born(p.id)
  r.rngState=seed
  const seen=new Set<string>()
  for(let turn=0;turn<24&&!r.ending;turn++){
   const e=fieldEvents(r).find(x=>x.eventType!=='threshold')
   if(e){
    expect(seen.has(e.id)).toBe(false)
    seen.add(e.id)
    resolve(r,e.id,seed+turn,seed===7?1:20)
    for(const q of r.queuedEvents??[])if(!due(r,q))expect(fieldEvents(r).some(x=>x.id===q.id)).toBe(false)
   }
   advanceSeason(r)
  }
  expect(seen.size).toBeGreaterThan(1)
 }
},30000)
test.each(Object.keys(volumes))('three EX chapters, finale and descendant %s',k=>{
 const list=events.filter(e=>e.packId===k)
 const r=born(list[0].requirePaths![0])
 const end=getEventById(volumes[k][1])!
 expect(unlocked(r,end)).toBe(false)
 for(const n of [1,2,3,4]){
  const candidate=(n===4?[end]:list.filter(e=>chapter(e)===n&&e!==end)).find(e=>{
   r.stage=e.minStage??1
   r.age=e.exactAge??Math.max(18,e.minAge??0)
   r.locationId=e.locations?.[0]??'that_huyen'
   return LOCATIONS.some(l=>l.id===r.locationId&&l.minStage<=r.stage)&&fieldEvents(r).includes(e)
  })
  expect(candidate,k+'/'+n).toBeDefined()
  resolve(r,candidate!.id)
  advanceSeason(r,2)
 }
 expect(r.sagas?.[k].end).toBeTruthy()
 r.kin={child:{name:'Lan',birth:r.year},history:{lives:[],used:[]},trust:[0,0,0],start:1,ranks:{}}
 r.ending={endingId:'test'} as never
 const m={chronicle:archive(r,{} as never)} as Parameters<typeof inherit>[1]
 const child=born(),stranger=born()
 inherit(child,m,true);inherit(stranger,m,false)
 expect(child.sagaLegacy).toContain(k)
 expect(stranger.sagaLegacy).toBeUndefined()
 expect(child.sagas).toBeUndefined()
})
test.each([1,20])('four seasons even across reload, old queue, no missing flag on survival %i',die=>{
 const r=born('ma_tu')
 r.stage=2
 resolve(r,'pham_ma_tu_ch0110_uong_mau_ken_ken',die===1?0:1,die)
 const id='pham_ma_tu_ch0113_thieu_nien_bon_chuong'
 const next=getEventById(id)!
 expect(r.flags).toContain('ma_nam_than_song_sot')
 advanceSeason(r,3)
 const copy=JSON.parse(JSON.stringify(r))
 expect(fieldEvents(copy)).not.toContain(next)
 advanceSeason(copy)
 expect(fieldEvents(copy)).toContain(next)
 copy.queuedEvents=[{id,turnsLeft:1}]
 expect(fieldEvents(copy)).not.toContain(next)
})
test('all recipes, both site choices, repeated action rejected',()=>{
 for(const x of catalog){
  const r=born()
  r.locationId=post(x)
  r.linhThach=50
  if(x.id==='bat_mbtm_dem_cong_tam_nhip_nam_0'){
   expect(order(r,x).blocked).toBeTruthy()
   advanceSeason(r,48)
  }
  if(x.inputs.length)expect(order(r,x).blocked).toBeTruthy()
  for(const input of x.inputs){
   const v=catalog.find(d=>d.id===input.id)!
   r.locationId=post(v)
   while(count(r,input.id)<input.qty){
    expect(order(r,v).run()).toBeTruthy()
    advanceSeason(r,4)
   }
  }
  r.locationId=post(x)
  const act=order(r,x)
  expect(act.run(),x.id).toBeTruthy()
  expect(act.run()).toBeUndefined()
  if(r.supply?.marks[x.id]==='scout'){
   advanceSeason(r)
   const copy=structuredClone(r)
   expect(order(r,x).run()).toBeTruthy()
   expect(order(copy,x,true).run()).toBeTruthy()
   expect(order(copy,x).run()).toBeUndefined()
  }
 }
})
import {restoreSaga,decline,recordSaga} from '../../src/tuTien/pathSaga'
import {finishRunInPlace} from '../../src/tuTien/engine'
test('ordinary outcome without survival flag stays locked, critical opens and can be declined',()=>{
 const r=born('ma_tu')
 r.stage=2
 const id='pham_ma_tu_ch0110_uong_mau_ken_ken'
 const next='pham_ma_tu_ch0113_thieu_nien_bon_chuong'
 const e=getEventById(id)!
 openStoryEvent(r,e)
 recordSaga(r,e,e.choices[1].pass,getEventById)
 r.activeEvent=null
 expect(r.flags).not.toContain('ma_nam_than_song_sot')
 expect(r.sagas?.ma_tu.missed).toContain(next)
 expect(fieldEvents(r).map(x=>x.id)).not.toContain(next)
 const other=born('ma_tu')
 other.stage=2
 resolve(other,id,1,20)
 expect(decline(other,next,getEventById)).toBeUndefined()
 advanceSeason(other,4)
 expect(decline(other,next,getEventById)).toBeTruthy()
 expect(decline(other,next,getEventById)).toBeUndefined()
 expect(fieldEvents(other).map(x=>x.id)).not.toContain(next)
 delete other.sagas
 restoreSaga(other,getEventById)
 restoreSaga(other,getEventById)
 expect(other.sagas).toEqual({ma_tu:{marks:['1/'+id],missed:[]}})
})
test('every authored path transition resolves to a real target or an explicit branch closure',()=>{
 let links=0,closed=0,fast=0
 const targets=new Set<string>()
 for(const e of events){
  if(!e.requirePaths?.length)continue
  for(const c of e.choices)for(const o of [c.pass,c.fail,c.crit,c.fumble]){
   const id=o?.next??o?.queueEvent?.id
   if(!o||!id)continue
   const r=born(e.requirePaths[0])
   r.flags=[...(e.needFlags??[]),...(o.flags??[]),...(c.req??[]).map(v=>v.flag??'')].filter(f=>!o.removeFlags?.includes(f))
   recordSaga(r,e,o,getEventById)
   const q=r.queuedEvents?.find(v=>v.id===id)
   if(!q){
    if(!o.die&&!Object.values(r.sagas??{}).some(b=>b.missed.includes(id)))throw Error(e.id+' => '+id)
    closed++
   }else if(q.immediate)fast++
   else if(!q.manual&&due(r,q))throw Error(id)
   targets.add(id);links++
  }
 }
 console.log({links,closed,fast,targets:targets.size})
 expect(links).toBeGreaterThanOrEqual(1461)
 expect(fast).toBe(18)
})
test('old age settles each path and no active story survives death',()=>{
 for(const path of CULTIVATION_PATHS){
  const r=born(path.id)
  for(let year=0;year<180&&!r.ending;year++){
   const event=fieldEvents(r).find(e=>e.eventType!=='threshold')
   if(event){
    resolve(r,event.id,year,year%2?1:20)
    if(r.ending)break
   }
   advanceSeason(r,4)
  }
  expect(r.ending).toBeTruthy()
  expect(r.activeEvent).toBeNull()
 }
},30000)
