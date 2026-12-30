import text from '../../public/story/text/WorldAtlas.json';
import {LOCATIONS,SEASONS} from './data';
import type {PlayerRun,SixStatKey} from './types';
import {renderWords} from '../words';

export type WorldId='pham_gioi'|'linh_gioi';
type Report={at:number;location:string;title:string;body:string;delta:number};
type Entry={id:string;passed?:boolean;finished?:boolean;message:string};
export type AtlasState={
  prosperity:Record<string,number>;
  entries:Partial<Record<WorldId,Entry>>;
  reports:Report[];
};
export const tick=(r:PlayerRun)=>(r.year-1)*4+r.seasonIdx;
export const dateLabel=(t:number)=>SEASONS[t%4]+' · '+text.year+' '+(1+Math.floor(t/4));
export const place=(id:string)=>LOCATIONS.find(l=>l.id===id)!;
export const realmOf=(id:string):WorldId=>place(id)?.worldId==='linh_gioi'?'linh_gioi':'pham_gioi';
export const occupied=(r:PlayerRun)=>!!(r.activeEvent||r.activeCombat||r.ending);
export const enoughTime=(r:PlayerRun,n:number)=>Math.floor((r.seasonIdx+n)/4)<r.maxAge-r.age;
export const prosperity=(r:PlayerRun,id:string)=>r.atlas?.prosperity[id]??0;
export const marketPct=(r:PlayerRun,id=r.locationId)=>100+(r.heaven?.warUntil&&!r.heaven.guarded?15:0)-10*prosperity(r,id)-(r.journey?.town&&id===r.locationId?5*market(r,r.journey.town).supply:0);
export const marketPrice=(r:PlayerRun,base:number)=>Math.max(1,Math.round(base*marketPct(r)/100));
function atlas(r:PlayerRun){
  return r.atlas??={prosperity:{},entries:{},reports:[]};
}
function record(r:PlayerRun,report:Report){
  const a=atlas(r);
  const before=prosperity(r,report.location);
  const after=Math.max(-2,Math.min(2,before+report.delta));
  a.prosperity[report.location]=after;
  a.reports.unshift({...report,delta:after-before});
  a.reports.length=Math.min(a.reports.length,36);
}

// The first year begins in summer. A festival window lasts eight seasons.
export function occurrence(r:PlayerRun,world=realmOf(r.locationId),slot=Math.floor(tick(r)/8)){
  const type=slot%3;
  const high=world==='linh_gioi';
  const index=type+(high?3:0);
  const location=(high?['linh_gioi','tinh_sa','thien_ha']:['gia_nguyen','truc_hai','van_tan'])[type];
  const id=world+'_'+slot;
  const aided=r.flags.includes('atlas_aid_'+world+'_'+((type+2)%3));
  const entry=r.atlas?.entries[world];
  const progress=entry?.id===id?entry:undefined;
  const left=(slot+1)*8-tick(r);
  return {id,world,type,location,story:text.stories[index],start:slot*8,left,progress,
    aided,required:progress?1:2,dc:(high?15:10)-(aided&&!progress?2:0)+type+Number(!!progress)*2};
}

export function advanceAtlas(r:PlayerRun){
  const t=tick(r);
  if(t<=0 || t%8!==0)return;
  for(const world of ['pham_gioi','linh_gioi'] as const){
    const ev=occurrence(r,world,t/8-1);
    if(!ev.progress?.finished){
      const delta=ev.progress?-1:ev.type===1?-1:ev.type===0?1:0;
      record(r,{at:t,location:ev.location,title:ev.story.title,delta,
        body:ev.progress?ev.story.loss:delta<0?text.wave:delta>0?text.truce:ev.story.loss});
    }
    delete atlas(r).entries[world];
  }
  // Local supply recovers or contracts independently of the player's route.
  const towns=LOCATIONS.filter(l=>!['gia_nguyen','truc_hai','van_tan','linh_gioi','tinh_sa','thien_ha'].includes(l.id));
  const n=t/8-1;
  const town=towns[n%towns.length];
  const rise=(n+Math.floor(n/towns.length))%4<2;
  record(r,{at:t,location:town.id,title:town.name,body:rise?text.truce:text.wave,delta:rise?1:-1});
}

export function challenge(r:PlayerRun,side:0|1){
  const ev=occurrence(r);
  const idx=side+(ev.progress?2:0);
  const stat=ev.story.stats[idx] as SixStatKey;
  return {stat,label:ev.story.labels[idx],dc:ev.dc-(ev.progress?.passed?3:0),
    enabled:!occupied(r)&&!ev.progress?.finished&&ev.left>=ev.required&&
      r.locationId===ev.location&&enoughTime(r,ev.required)};
}

export function settleChallenge(r:PlayerRun,id:string,side:0|1,die:number,mod:number){
  const e=occurrence(r);
  const c=challenge(r,side);
  if(id!==e.id||!c.enabled||!Number.isInteger(die)||die<1||die>20)return;
  const won=die===20||(die!==1&&die+mod>=c.dc);
  const note='d20 · '+die+' + '+mod+' / '+c.dc+' · '+(won?text.win:text.fail);
  const a=atlas(r);
  if(!e.progress){
    const message=note+' — '+(won?e.story.pass:e.story.fail);
    a.entries[e.world]={id,passed:won,message};
    return message;
  }
  const money=won?(side===0?18:55)*Math.min(6,r.stage):0;
  const rep=won?(side===0?8:1):0;
  r.linhThach+=money;
  r.rep.giang_ho+=rep;
  const body=won?(side===0?e.story.good:e.story.rich):e.story.loss;
  const message=note+' — '+body+' '+renderWords(text.prize,money,rep);
  a.entries[e.world]={id,finished:true,message};
  record(r,{at:tick(r)+1,location:e.location,title:e.story.title,body:message,delta:won?(side===0?1:0):-1});
  const favor='atlas_aid_'+e.world+'_'+e.type;
  if(won && side===0 && !r.flags.includes(favor))r.flags.push(favor);
  return message;
}

export type Passage='road'|'fly';
export function itinerary(r:PlayerRun,dest:string,mode:Passage='road'){
  const target=place(dest);
  if(!target||dest===r.locationId||r.stage<target.minStage)return null;
  if(mode==='fly')return {ids:[r.locationId,dest],cost:target.travelCost,seasons:4};
  const paths=[[r.locationId]];
  const seen=new Set(paths[0]);
  for(const path of paths){
    const current=place(path[path.length-1]);
    for(const to of current.connections){
      if(seen.has(to)||place(to).minStage>r.stage)continue;
      seen.add(to);
      const ids=[...path,to];
      if(to===dest){
        const cost=ids.slice(1).reduce((sum,id)=>sum+Math.ceil(place(id).travelCost/6),0);
        return {ids,cost,seasons:ids.length-1};
      }
      paths.push(ids);
    }
  }
  return null;
}

import {power,market} from './expedition'
export function employment(r:PlayerRun){
  const loc=place(r.locationId);
  const job=text.jobs[loc.worldId==='linh_gioi'?4:loc.y>70?3:loc.x<25?0:loc.y<45?2:1];
  return {job,pay:Math.max(3,6+3*power(r,"w")+loc.minStage*3+prosperity(r,loc.id)*2)};
}
