import type {UiState} from './store';
import type {PlayerRun} from './types';

export const cues={
  major:'SFX_datupo',minor:'SFX_xiaotupo',fail:'SFX_tupofail_fb',
  win:'UI_RewardBig_Pop',loss:'SFX_tupofail_fb',miss:'Battle_Dodge',
  journey:'SFX_Cloud',shield:'UI_ItemEquip_fb',strike:'sfx_skill_normalAttack',
  critical:'sfx_skill_fireball_hit',forge:'UI_forgeNormal_fb',bond:'UI_SkillUp_fb',
  cultivate:'SFX_yunqi_fb',gift:'UI_RewardBig_Pop'
};
export type Pulse={kind:keyof typeof cues;detail:string};
export function pulse(kind:Pulse['kind'],detail=''){
  if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent<Pulse>('khoi:pulse',{detail:{kind,detail}}));
}
export function scene(ui:UiState,r:PlayerRun|null){
  if(ui.screen==='create'||ui.screen==='title')return ['BGM_BenVang','Amb_Garden_loop'];
  if(ui.screen==='ending')return ['BGM_BenVang','Amb_Garden_loop'];
  if(r?.activeCombat&&!r.activeCombat.finished)return [r.activeCombat.enemy.id.startsWith('mirror_')?'BGM_BattleBoss':'BGM_BattleMonsters_loop','Amb_mijin_loop'];
  if(ui.tab==='world')return ['BGM_BenVang','Amb_mijin_loop'];
  if(ui.tab==='sect')return ['BGM_BenVang','Amb_Garden_loop'];
  if(ui.tab==='journal'&&!r?.activeEvent){
    if(ui.subMode==='craft')return ['BGM_BenVang','Amb_liandan_loop'];
    if(ui.subMode==='pets')return ['BGM_BenVang','Amb_lingshou_loop'];
    if(ui.subMode==='seclude')return ['BGM_BenVang',r&&r.tuVi>=r.tuViMax?'Amb_dujie_loop':'Amb_dongfu_loop'];
  }
  return ['BGM_BenVang','Amb_City_loop'];
}
export function preferences(){
  const defaults={music:28,effects:55,motion:false};
  try{
    const v=JSON.parse(localStorage.getItem('khoi.media.v1')??'{}');
    for(const k of ['music','effects'] as const)if(Number.isFinite(v[k]))defaults[k]=Math.min(100,Math.max(0,v[k]));
    defaults.motion=v.motion===true;
  }catch{/* storage optional */}
  return defaults;
}

