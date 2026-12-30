import words from '../../public/story/text/dao.json';
import raw_tales from '../../public/story/catalog/tales.json';
import raw_arts from '../../public/story/catalog/arts.json';
import type {CultivationPathId,PlayerRun,StoryEventDef,EventOutcome} from './types';

interface Tale {
  name:string;
  scene:string;
  protect:[string,string,Omit<EventOutcome,'text'>];
  take:[string,string,Omit<EventOutcome,'text'>];
  echo:[string,string];
  final:string;
  legacy:[string,string];
}
export const tales:Record<CultivationPathId,Tale>= raw_tales as unknown as Record<CultivationPathId,Tale>;

export const chapters=[3,6,8] as const;
export const episodeId=(path:CultivationPathId,i:number)=>'dao_'+path+'_'+i;
export function nextChapter(r:PlayerRun){
  const path=r.pathId;
  if(!path)return -1;
  return chapters.findIndex((_,i)=>!r.doneEvents.includes(episodeId(path,i)));
}
export function afterword(r:PlayerRun){
  if(!r.pathId || !r.flags.includes('dao_complete'))return '';
  return tales[r.pathId].legacy[r.flags.includes('dao_share')?0:1];
}
export function storyOf(r:PlayerRun,i:number):StoryEventDef|undefined{
  const path=r.pathId;
  if(!path||i<0||i>=chapters.length)return;
  const t=tales[path];
  const base={id:episodeId(path,i),eventType:'chain' as const,arc:'sect' as const,once:true,requirePaths:[path],minStage:chapters[i]};
  if(i===0)return {...base,title:t.name,text:t.scene,choices:[t.protect,t.take].map(([text,response,effect],index)=>({
    text,subText:index?words.t001:words.t002,
    pass:{...effect,text:response,flags:[index?'dao_claim':'dao_mercy'],gaugeKey:'tam_ma',gaugeDelta:index?12:-8}
  }))};
  const claim=r.flags.includes('dao_claim');
  if(i===1)return {...base,title:words.t003+t.name,text:t.echo[Number(claim)],choices:[
    {text:claim?words.t004:words.t005,subText:words.t006,req:[{minLinhThach:claim?80:30,label:claim?words.t007:words.t008}],
     pass:{text:words.t009,linhThach:claim?-80:-30,flags:['dao_guard'],gaugeKey:'tam_ma',gaugeDelta:-15}},
    {text:words.t010,subText:words.t011,pass:{text:words.t012,flags:['dao_solitude'],gaugeKey:'tam_ma',gaugeDelta:10}}
  ]};
  return {...base,title:words.t013+t.name,text:(r.flags.includes('dao_guard')?words.t014:words.t015)+t.final,choices:[
    {text:words.t016,subText:words.t017,pass:{text:t.legacy[0],flags:['dao_complete','dao_share'],gaugeKey:'tam_ma',gaugeDelta:-10}},
    {text:words.t018,subText:words.t019,pass:{text:t.legacy[1],flags:['dao_complete','dao_bind'],gaugeKey:'tam_ma',gaugeDelta:20}}
  ]};
}

export const arts:Record<CultivationPathId,[string,string]>= raw_arts as unknown as Record<CultivationPathId,[string,string]>;

export function artBlock(r:PlayerRun){
  if(!r.pathId || r.ending || r.activeEvent || r.activeCombat)return words.t020;
  if((r.insight??0)<2)return words.t021;
  if(r.pathId==='ma_tu' && r.hp<=Math.ceil(r.hpMax/4))return words.t022;
  if(r.pathId==='ngu_thu_tu' && !r.activePetId)return words.t023;
  if(r.pathId==='the_tu' && r.hp===r.hpMax && !r.flags.includes('injured_meridians'))return words.t024;
  if(['phap_tu','ma_tu'].includes(r.pathId) && r.tuVi>=r.tuViMax)return words.t025;
  if(r.flags.includes('art_'+r.pathId))return words.t026;
  return '';
}

export function useArt(r:PlayerRun){
  if(!r.pathId||artBlock(r))return false;
  r.insight=(r.insight??0)-2;
  switch(r.pathId){
    case 'ma_tu':
      r.hp-=Math.ceil(r.hpMax/4);
      r.gauges={...r.gauges,tam_ma:Math.min(100,(r.gauges?.tam_ma??0)+8)};
      r.tuVi+=Math.ceil(r.tuViMax/4);
      break;
    case 'phap_tu':r.tuVi+=Math.ceil(r.tuViMax*.15);break;
    case 'the_tu':r.hp=r.hpMax;r.flags=r.flags.filter(f=>f!=='injured_meridians');break;
    case 'quy_tu':
      r.gauges={...r.gauges,tam_ma:Math.max(0,(r.gauges?.tam_ma??0)-25)};
      r.rerollTokens++;break;
    case 'dan_phu_tu':break; // Inventory is managed by the store.
    default:r.flags.push('art_'+r.pathId);
  }
  return true;
}

