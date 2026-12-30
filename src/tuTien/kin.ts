import w from '../../public/story/text/Kin.json';
import {allowsContent} from './contentSettings';
import type {PlayerRun,MetaProgress} from './types';
import {place,occupied,enoughTime,advanceAtlas,type AtlasState} from './world';

type Friend=0|1|2;
type Child={name:string;birth:number};
export type Life={name:string;year:number;age:number;parent?:number;partner?:string;child?:Child;house?:string;ending:string;notes:number[]};
export type Chronicle={sagaLegacy?:string[];legacyBooks?:PlayerRun["books"];legacyClaims?:string[];contacts?:PlayerRun["contacts"];lives:Life[];atlas?:AtlasState;used:number[]};
export type Kin={trust:[number,number,number];partner?:Friend;child?:Child;house?:string;parent?:number;start:number;history:Chronicle;ranks:Record<string,number>};
export type Deed={kind:'visit'|'marry';i:Friend}|{kind:'adopt'|'build'|'promote'}|{kind:'claim'|'donate';i:number};
export const friends=[0,1,2] as const;
export const sectRank=(r:PlayerRun)=>r.sectId?r.kin?.ranks[r.sectId]??0:0;
export const trust=(r:PlayerRun,i:Friend)=>r.kin?.trust[i]??0;
export const meeting=(i:Friend)=>['that_huyen','gia_nguyen',''][i];
export const companion=(r:PlayerRun,i:Friend)=>w.names[i]+(r.kin?.history.lives.length?' · '+w.generation+' '+(r.kin.history.lives.length+1):'');
export function kin(r:PlayerRun){
  const k:Kin=r.kin??={trust:[0,0,0],start:1,history:{lives:[],used:[]},ranks:{}};
  return k;
}
export function heir(m:MetaProgress){
  const last=m.chronicle?.lives.at(-1);
  return last?.child&&last.year-last.child.birth<70?last.child:undefined;
}
export function inherit(r:PlayerRun,m:MetaProgress,descendant:boolean){
  const h=m.chronicle,last=h?.lives.at(-1);
  if(!last||!h)return;
  const child=descendant?heir(m):undefined;
  const k=kin(r);
  k.history={lives:h.lives,used:[...h.used]};
  if(child){
    k.parent=h.lives.length-1
    r.sagaLegacy=h.sagaLegacy?.slice()
    r.books=structuredClone(h.legacyBooks)
    r.contacts=structuredClone(h.contacts)
    for(const book of Object.values(r.books??{})){
      book.s.owner=r.incarnation
      book.session=crypto.randomUUID()
      book.revision=0
      delete book.transition
      if(book.scheduled){
        book.scheduled.s.owner=r.incarnation
        book.scheduled.session=book.session
        book.scheduled.revision=0
        delete book.scheduled.transition
      }
    }
    if(h.legacyClaims?.length)r.journey={owned:[],rank:{},claims:[...h.legacyClaims]}
  }
  const year=Math.max(last.year+1,(child?.birth??last.year)+10);
  r.age=year-(child?.birth??last.year);
  r.maxAge=Math.max(r.age+1,r.maxAge);
  r.atlas=structuredClone(h.atlas);
  r.year=last.year;
  r.seasonIdx=0;
  for(;r.year<year;){r.year++;advanceAtlas(r)}
  r.seasonIdx=1;
  k.start=year;
  for(const entry of [...r.journal,...r.rumors])entry.year=year;
}
export function epilogues(r:PlayerRun){
  const k=r.kin;
  const a:number[]=[];
  if(k?.house)a.push(0);
  if(k?.child&&r.year-k.child.birth<70)a.push(1);
  if(sectRank(r)===3)a.push(2);
  if(k?.partner!==undefined)a.push(3);
  if(!a.length&&k?.trust.includes(3))a.push(4);
  if((r.river?.saved??0)>=6)a.push(5);
  return a;
}
export function archive(r:PlayerRun,m:MetaProgress):Chronicle{
  const k=r.kin,h=k?.history??m.chronicle;
  const life:Life={name:r.name,age:r.age,year:r.year,parent:k?.parent,child:k?.child,house:k?.house,
    partner:k?.partner===undefined?undefined:companion(r,k.partner),ending:r.ending!.endingId,notes:epilogues(r)};
  const atlas=structuredClone(r.atlas);
  if(atlas)atlas.entries={};
  return {sagaLegacy:Object.keys(r.sagas??{}).filter(k=>r.sagas![k].end||new Set(r.sagas![k].marks.map(m=>m[0])).size===3),legacyBooks:structuredClone(r.books),legacyClaims:r.journey?.claims.slice(),contacts:structuredClone(r.contacts),lives:[...(h?.lives??[]),life],used:[...(h?.used??[])],atlas};
}
export function offer(r:PlayerRun,d:Deed){
  const k=r.kin;
  let cost=0,credit=0,time=1,allowed=false,label='';
  switch(d.kind){
    case 'visit':
      label=w.talk;
      allowed=trust(r,d.i)<3&&(d.i===2?!!r.sectId:r.locationId===meeting(d.i));
      break;
    case 'marry':
      label=w.love;cost=30;
      allowed=allowsContent(['mature'],r.age)&&trust(r,d.i)===3&&k?.partner===undefined;
      break;
    case 'adopt':
      label=w.adopt;cost=40;
      allowed=!!k?.trust.includes(3)&&!k.child&&r.age>=18;
      break;
    case 'promote':
      label=w.promote;credit=(sectRank(r)+1)*40;
      allowed=!!r.sectId&&sectRank(r)<3;
      break;
    case 'build':
      label=w.build;cost=120;time=4;
      allowed=!k?.house&&r.stage>=2;
      break;
    case 'claim':case 'donate':{
      const l=k?.history.lives[d.i];
      label=d.kind==='claim'?w.claim:w.donate;
      allowed=!!l?.house&&l.house===r.locationId&&!k?.history.used.includes(d.i);
      break;
    }
  }
  const enabled=allowed&&r.linhThach>=cost&&r.contribution>=credit&&!occupied(r)&&enoughTime(r,time);
  return {cost,credit,time,label,enabled};
}
export function act(r:PlayerRun,d:Deed){
  const o=offer(r,d);
  if(!o.enabled)return;
  const k=kin(r);
  r.linhThach-=o.cost;r.contribution-=o.credit;
  let message=o.label;
  switch(d.kind){
    case 'visit':
      message=companion(r,d.i)+' · '+w.people[d.i][k.trust[d.i]++];
      if(k.trust[d.i]===3){
        if(d.i===0)r.rerollTokens++;
        if(d.i===1)r.hp=Math.min(r.hpMax,r.hp+Math.ceil(.3*r.hpMax));
        if(d.i===2)r.gauges={...r.gauges,tam_ma:Math.max(0,(r.gauges?.tam_ma??0)-8)};
        message+=' '+w.benefits[d.i];
      }
      break;
    case 'marry':k.partner=d.i;message+=' · '+companion(r,d.i);break;
    case 'adopt':
      k.child={name:w.children[k.history.lives.length%w.children.length],birth:r.year};
      message+=' · '+k.child.name;break;
    case 'build':k.house=r.locationId;message+=' · '+place(r.locationId).name;break;
    case 'promote':k.ranks[r.sectId!]=sectRank(r)+1;message+=' · '+w.sect[sectRank(r)];break;
    case 'claim':case 'donate':
      k.history.used.push(d.i);
      if(d.kind==='claim'){
        const close=k.parent===d.i;
        r.linhThach+=close?90:45;r.rerollTokens+=close?2:1;
        message=close?w.inherited:w.found;
      }else{
        r.rep.giang_ho=Math.min(100,r.rep.giang_ho+15);
        r.gauges={...r.gauges,tam_ma:Math.max(0,(r.gauges?.tam_ma??0)-10)};
        message=w.school;
      }
  }
  return {time:o.time,message};
}
