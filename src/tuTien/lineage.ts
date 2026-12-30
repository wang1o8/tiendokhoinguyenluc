import raw_powers from '../../public/story/catalog/powers.json';
import raw_seals from '../../public/story/catalog/seals.json';
import raw_gates from '../../public/story/catalog/gates.json';
import raw_manuals from '../../public/story/catalog/manuals.json';
import words from '../../public/story/text/lineage.json';
import type { CultivationPathId, PlayerRun } from './types';

export const manuals: Record<CultivationPathId, [string,string,string,string]> = raw_manuals as unknown as  Record<CultivationPathId, [string,string,string,string]>;
export function lesson(r: PlayerRun) {
  const [name,,words,color] = manuals[r.pathId!];
  const tiles = words.split(' ');
  const n = tiles.length;
  const start = (r.subLayer + r.year + r.stage) % n;
  const order = Array.from({length:Math.min(n,r.stage+1)},(_,i)=>(start+i)%n);
  return {name,color,tiles,order};
}
export const gates = raw_gates;
export const seals = raw_seals;
export function drawRoot(seed:number) {
  const elements=['Kim',words.t070,words.t071,words.t072,words.t073];
  const roll=seed%100;
  if(roll===0)return {name:words.t074,rate:-10};
  if(roll===1)return {name:words.t075,rate:0};
  if(roll===2)return {name:words.t076,rate:18};
  if(roll===3)return {name:words.t077,rate:24};
  if(roll<9)return {name:words.t078+[words.t079,'Phong',words.t080,words.t081,'Quang'][seed%5],rate:22};
  const count=roll<12?1:roll<30?2:roll<60?3:roll<85?4:5;
  let value=Math.floor(seed/100);
  const names=Array.from({length:count},()=>{
    const i=value%elements.length;
    value=Math.floor(value/elements.length);
    return elements.splice(i,1)[0];
  });
  return {name:['',words.t082,'Song','Tam',words.t083,words.t084][count]+words.t085+names.join(' '),rate:5*(6-count)};
}
export const powers = raw_powers;
export function invokePower(r:PlayerRun,stage:number){
  const power=powers[stage];
  const flag='power_'+stage+'_'+r.subLayer;
  if(!power || r.stage!==stage || r.ending || r.activeEvent || r.activeCombat || r.flags.includes(flag) || r.spirit<power.cost)return false;
  if(stage===2 && r.hp>=r.hpMax)return false;
  r.flags.push(flag);
  r.spirit-=power.cost;
  if(stage===2)r.hp=Math.min(r.hpMax,r.hp+Math.ceil(r.hpMax*.15));
  if(stage===3)r.stats.can_co++;
  if(stage===5)r.rerollTokens++;
  if(stage===6)r.stats.ngo_tinh++;
  if(stage===7)r.tuVi+=Math.ceil(r.tuViMax*.12);
  if(stage===8){r.stats.nhuc_than++;r.hp=r.hpMax}
  if(stage===9){r.gauges={...r.gauges,tam_ma:Math.max(0,(r.gauges?.tam_ma??0)-30)};r.rerollTokens++}
  return true;
}
