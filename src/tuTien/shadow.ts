import words from '../../public/story/text/shadow.json';
import raw_shadowNames from '../../public/story/catalog/shadownames.json';
import {REALM_NAMES} from './data';
import type {PlayerRun,EnemyDef,CombatState} from './types';

export const shadowNames= raw_shadowNames;
export const sealOf=(r:PlayerRun)=>'shadow_win_'+r.stage;
export function mirror(r:PlayerRun):EnemyDef{
 const tier=r.stage-6;
 const scale=[9.5,14,21,32][tier];
 return {
   id:'mirror_'+r.stage,name:shadowNames[r.stage],realmLabel:REALM_NAMES[r.stage],
   hp:Math.round(scale*(280+45*tier)),atk:Math.round(scale*(60+6*tier)),
   def:Math.round(scale*(18+2*tier)),dodgePct:0,
   avatar:'/assets/npcs/2008001.webp',rewardLinhThach:r.stage*12,
   rewardTuVi:Math.ceil(r.tuViMax*.10),onWinFlags:[sealOf(r)],
   onWinText:words.t001
 };
}
export function intent(c:CombatState){
 if(!c.enemy.id.startsWith('mirror_'))return (['drain','normal','heavy','open'] as const)[c.turn%4];
 const phase=(c.turn+Number(c.enemy.id.slice(-1)))%4;
 return phase===0?'heavy':phase===1?'open':phase===2?'drain':'normal';
}
export const tells={
 heavy:words.t002,
 open:words.t003,
 drain:words.t004,
 normal:words.t005
};
