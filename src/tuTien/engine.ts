import {init as initBout} from './martial'
import {indexSaga,unlocked,due,recordSaga,expire,now} from './pathSaga'
import {foe,field} from './duel';
import {archive} from './kin';
import {level} from './workshop';
import {renderWords} from '../../src/words';
import words from '../../public/story/text/engine.json';
import {episodeId,storyOf,chapters} from './dao';
import { drawRoot } from './lineage';
import {
  ARTIFACTS,
  BACKGROUNDS,
  ENDINGS,
  ITEMS,
  LOCATIONS,
  PETS,
  RANDOM_NAME_PREFIX,
  RANDOM_NAME_SUFFIX,
  RANDOM_RUMORS,
  REALM_LIFESPAN,
  REALM_NAMES,
  REALM_TUVI_BASE,
  SEASONS,
  SECTS,
  SKILLS,
  TALENTS,
} from './data';
import { STORY_EVENTS } from './events';
import {
  SIX_STAT_KEYS,
  SIX_STAT_LABELS,
  type CultivationPathId,
  type EnemyDef,
  type EventChoice,
  type EventOutcome,
  type EventReq,
  type FactionId,
  type GaugeKey,
  type Gender,
  type MetaProgress,
  type PlayerRun,
  type RealmStageId,
  type SixStatBlock,
  type SixStatKey,
  type StoryEventDef,
} from './types';

let externalEvents: StoryEventDef[] = [];
const eventMapCache = new Map<string, StoryEventDef>();
function rebuildEventMap(): void {
  eventMapCache.clear();
  for (const e of STORY_EVENTS) eventMapCache.set(e.id, e);
  for (const e of externalEvents) eventMapCache.set(e.id, e);
}
rebuildEventMap();

export function registerExternalEvents(events: StoryEventDef[]): void {
  externalEvents = events;indexSaga(events);
  rebuildEventMap();
}

export function getAllEvents(): StoryEventDef[] {
  return [...STORY_EVENTS, ...externalEvents];
}

export function getEventById(id: string,run?:PlayerRun): StoryEventDef | undefined {
  if (run?.pathId && id.startsWith('dao_')) {
    const path=run.pathId;
    return storyOf(run, chapters.findIndex((_,i)=>episodeId(path,i)===id));
  }
  return id===quietRoad.id?quietRoad:eventMapCache.get(id);
}

export function evalCondition(run: PlayerRun, cond?: string): boolean {
  if (!cond) return true;
  const m = cond.trim().match(/^([a-z_]+)\s*(>=|<=|>|<|==)\s*(-?\d+)$/);
  if (!m) return false;
  const [, key, op, numStr] = m;
  const target = Number(numStr);
  const val =
    key === 'hp' ? run.hp :
    key === 'spirit' ? run.spirit :
    key === 'linh_thach' ? run.linhThach :
    key === 'age' ? run.age :
    (run.gauges?.[key as GaugeKey] ?? 0);
  if (op === '>=') return val >= target;
  if (op === '<=') return val <= target;
  if (op === '>') return val > target;
  if (op === '<') return val < target;
  return val === target;
}

function randFloat(run: PlayerRun): number {
  run.rngState = (run.rngState + 0x6d2b79f5) | 0;
  let t = run.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function rollD20FromSeed(seed: number) {
  const nextSeed = (seed + 0x6d2b79f5) | 0;
  let t = nextSeed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { die: Math.floor(r * 20) + 1, nextSeed, fraction:r };
}

export function getRealmLabel(stage: RealmStageId, subLayer: number): string {
  const name = REALM_NAMES[stage];
  if (stage === 1 || stage === 9) return name;
  if (stage === 2) return renderWords(words.t001, name, subLayer);
  const phase = subLayer === 1 ? words.t002 : subLayer === 2 ? words.t003 : subLayer === 3 ? words.t004 : words.t005;
  return `${name} · ${phase}`;
}

export function getTuViReq(stage: RealmStageId, subLayer: number): number {
  return Math.round(REALM_TUVI_BASE[stage] * (1 + (subLayer - 1) * 0.45));
}

export function randomDaoName(): string {
  const p = RANDOM_NAME_PREFIX[Math.floor(Math.random() * RANDOM_NAME_PREFIX.length)];
  const s = RANDOM_NAME_SUFFIX[Math.floor(Math.random() * RANDOM_NAME_SUFFIX.length)];
  return `${p} ${s}`;
}

export function rollBaseStats(): SixStatBlock {
  return {
    nhuc_than: 1 + Math.floor(Math.random() * 5),
    than_phap: 1 + Math.floor(Math.random() * 5),
    ngo_tinh: 1 + Math.floor(Math.random() * 5),
    khi_van: 1 + Math.floor(Math.random() * 5),
    can_co: 1 + Math.floor(Math.random() * 5),
    than_thuc: 1 + Math.floor(Math.random() * 5),
  };
}

export function rollInitialStats(bgId: string, talentIds: string[], base?: SixStatBlock): {
  stats: SixStatBlock;
  thienTuPct: number;
} {
  const bg = BACKGROUNDS.find((b) => b.id === bgId) ?? BACKGROUNDS[0];
  const stats: SixStatBlock = base ? {...base} : rollBaseStats();
  for (const k of SIX_STAT_KEYS) stats[k] += bg.stats[k] ?? 0;
  for (const tid of talentIds) {
    const t = TALENTS.find((x) => x.id === tid);
    if (!t?.stats) continue;
    for (const k of SIX_STAT_KEYS) stats[k] += t.stats[k] ?? 0;
  }
  const sum = SIX_STAT_KEYS.reduce((s, k) => s + stats[k], 0);
  const thienTuPct = Math.max(22, Math.min(96, Math.round(28 + (sum - 14) * 3.1 + stats.can_co * 2.2)));
  return { stats, thienTuPct };
}

export function getThienTuTitle(pct: number): { label: string; desc: string } {
  if (pct >= 80) return { label: words.t006, desc: words.t007 };
  if (pct >= 62) return { label: words.t008, desc: words.t009 };
  if (pct >= 46) return { label: words.t010, desc: words.t011 };
  if (pct >= 32) return { label: words.t012, desc: words.t013 };
  return { label: words.t014, desc: words.t015 };
}

export function rootMatches(name:string,path:NonNullable<PlayerRun['pathId']>){
  const affinity={phap_tu:words.t017,kiem_tu:'Kim',the_tu:words.t018,ma_tu:words.t019,co_tu:words.t020,quy_tu:words.t021,dan_phu_tu:words.t022,ngu_thu_tu:'Phong'};
  return name.includes(affinity[path]) || name.includes(words.t023);
}

import {power,trial} from './expedition'
export function computeDerived(run: PlayerRun): {
  stats: SixStatBlock;
  atk: number;
  def: number;
  hpMax: number;
  spiritMax: number;
  critPct: number;
  dodgePct: number;
  tuViRatePct: number;
  checkBonus: number;
} {
  const stats: SixStatBlock = { ...run.stats };
  if (run.flags.includes('awakened')) stats.ngo_tinh+=2;
  if (run.flags.includes('injured_meridians')) stats.can_co=Math.max(1,stats.can_co-2);
  if (run.root?.name.startsWith(words.t016)) stats.nhuc_than+=3;
  let eqAtk = 0;
  let eqDef = 0;
  let eqHp = 0;
  let eqSpirit = 0;
  let critPct = 6;
  let dodgePct = 2;

  const eqIds = [run.equipped.weapon, run.equipped.armor, run.equipped.acc1, run.equipped.acc2];
  for (const id of eqIds) {
    if (!id) continue;
    const item = ITEMS[id];
    if (!item) continue;
    eqAtk += item.atk ?? 0;
    eqDef += item.def ?? 0;
    eqHp += item.hp ?? 0;
    eqSpirit += item.spirit ?? 0;
    critPct += item.critPct ?? 0;
    dodgePct += item.dodgePct ?? 0;
    if (item.statBonus) {
      for (const k of SIX_STAT_KEYS) stats[k] += item.statBonus[k] ?? 0;
    }
  }

  if (run.equipped.artifact) {
    const art = ARTIFACTS.find((a) => a.id === run.equipped.artifact);
    if (art) {
      eqAtk += Math.round(art.atk*(1+.15*level(run,'0_'+art.id)));
      eqDef += Math.round(art.def*(1+.15*level(run,'0_'+art.id)));
      eqHp += art.hp;
      critPct += art.critPct;
    }
  }

  let tuViRatePct = (run.root?.rate ?? 0)+(run.flags.includes('dao_solitude')?20:0);
  if(run.root && run.pathId){
    if(rootMatches(run.root.name,run.pathId)) tuViRatePct+=10;
  }
  let skillAtk = 0;
  let skillDef = 0;
  if (run.activeSkillId) {
    const sk = SKILLS.find((s) => s.id === run.activeSkillId);
    if (sk) {
      skillAtk += sk.atkBonus;
      skillDef += sk.defBonus;
      tuViRatePct += sk.tuViRatePct;
    }
  }

  if (run.activePetId) {
    const pet = PETS.find((p) => p.id === run.activePetId);
    if (pet) {
      eqAtk += Math.round(pet.atk*(1+.20*level(run,'1_'+pet.id)));
      eqDef += Math.round(pet.def*(1+.20*level(run,'1_'+pet.id)));
      tuViRatePct += pet.tuViPct;
    }
  }

  let checkBonus = 0;
  for (const tid of run.talentIds) {
    const t = TALENTS.find((x) => x.id === tid);
    if (!t) continue;
    tuViRatePct += t.tuViPct ?? 0;
    checkBonus += t.checkBonus ?? 0;
  }

  // Faction reputation milestones grant bonus to d20 rolls
  if (run.rep.chinh >= 60) checkBonus += 1;
  if (run.rep.chinh >= 80) checkBonus += 1;
  if (run.rep.ma >= 60) checkBonus += 1;
  if (run.rep.giang_ho >= 60) checkBonus += 1;

  const stageMult = [1, 1.5, 2.4, 3.8, 6, 9.5, 14, 21, 32][run.stage - 1] ?? 1;
  if(run.flags.includes('revived_art'))tuViRatePct+=5
  eqAtk+=5*power(run,'a')
  eqDef+=4*power(run,'d')
  dodgePct+=3*power(run,'v')
  checkBonus+=power(run,'c')+Math.min(2,Math.floor((run.observed?.length??0)/5))
  tuViRatePct+=8*power(run,'r')
  if(run.journey?.active){
    const t=trial(run,run.journey.active)
    if(t.stat)stats[t.stat]+=Math.min(6,t.level)
  }
  const atk = Math.round((10 + stats.nhuc_than * 3 + stats.can_co * 2) * stageMult + eqAtk + skillAtk);
  const def = Math.round((4 + stats.nhuc_than * 1.5 + stats.can_co * 1.5) * stageMult + eqDef + skillDef);
  const hpMax = Math.round((110 + stats.nhuc_than * 14 + stats.can_co * 12) * stageMult + eqHp);
  const spiritMax = Math.round((35 + stats.than_thuc * 6 + stats.ngo_tinh * 4) * (1 + (run.stage - 1) * 0.45) + eqSpirit);
  critPct += Math.min(25, Math.floor(stats.khi_van * 0.9));
  dodgePct += Math.min(25, Math.floor(stats.than_phap * 1.1));

  return { stats, atk, def, hpMax, spiritMax, critPct:Math.min(50,critPct), dodgePct:Math.min(45,dodgePct), tuViRatePct, checkBonus };
}

export function getCheckMod(run: PlayerRun, stat: SixStatKey): { statMod: number; bonus: number } {
  const d = computeDerived(run);
  return { statMod: Math.floor(d.stats[stat] * 0.65), bonus: d.checkBonus };
}

export function getSuccessPct(run: PlayerRun, stat: SixStatKey, dc: number): number {
  const { statMod, bonus } = getCheckMod(run, stat);
  const needRoll = dc - statMod - bonus;
  // Natural 20 always succeeds, natural 1 always fails
  const winningFaces = Math.max(1, Math.min(19, 21 - needRoll));
  return Math.round((winningFaces / 20) * 100);
}

export function addItem(run: PlayerRun, defId: string, qty = 1): void {
  const existing = run.inventory.find((i) => i.defId === defId);
  if (existing) {
    existing.qty += qty;
  } else {
    run.inventory.push({
      uid: `it_${defId}_${Math.random().toString(36).slice(2, 7)}`,
      defId,
      qty,
    });
  }
}

export function removeItem(run: PlayerRun, defId: string, qty = 1): boolean {
  const idx = run.inventory.findIndex((i) => i.defId === defId);
  if (idx === -1 || run.inventory[idx].qty < qty) return false;
  run.inventory[idx].qty -= qty;
  if (run.inventory[idx].qty <= 0) run.inventory.splice(idx, 1);
  return true;
}

export function pushJournal(
  run: PlayerRun,
  text: string,
  tone: 'info' | 'good' | 'bad' | 'event' = 'info',
): void {
  run.journal.unshift({
    year: run.year,
    season: (run.heaven?.day??0)>=90?'Giao Thời':SEASONS[run.seasonIdx] ?? words.t024,
    text,
    tone,
  });
  if (run.journal.length > 60) run.journal.length = 60;
}

import {advanceAtlas} from './world';
import {seasonTurn} from './heaven'
export function advanceSeason(run: PlayerRun, seasons = 1): void {
  for (let i = 0; i < seasons; i++) {
    run.seasonIdx += 1;
    if (run.seasonIdx >= 4) {
      run.seasonIdx = 0;
      run.year += 1;
      run.age += 1;
    }
    if(run.heaven&&run.heaven.day>=90)run.heaven.day-=90
    advanceAtlas(run);
    seasonTurn(run);
    expire(run,getEventById);
    // Regenerate small HP/spirit naturally
    const d = computeDerived(run);
    run.hpMax = d.hpMax;
    run.spiritMax = d.spiritMax;
    run.hp = Math.min(run.hpMax, run.hp + 3*power(run,"h") + Math.round(run.hpMax * 0.06));
    run.spirit = Math.min(run.spiritMax, run.spirit + Math.round(run.spiritMax * 0.1));
  }
  if (run.age >= run.maxAge && !run.ending) {
    finishRunInPlace(run, 'e_old_age');
  }
}

export function pushRumor(run: PlayerRun): void {
  if (Math.random() > 0.65) return;
  const text = RANDOM_RUMORS[Math.floor(randFloat(run) * RANDOM_RUMORS.length)];
  if (run.rumors.some((r) => r.text === text)) return;
  run.rumors.unshift({
    id: `rm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    year: run.year,
    text,
    icon: Math.random() > 0.5 ? '📜' : '✨',
  });
  if (run.rumors.length > 4) run.rumors.length = 4;
}

export function reqMet(run: PlayerRun, req: EventReq): boolean {
  const d = computeDerived(run);
  if (req.stat && d.stats[req.stat] < (req.min ?? 0)) return false;
  if (req.flag && !run.flags.includes(req.flag)) return false;
  if (req.notFlag && run.flags.includes(req.notFlag)) return false;
  if (req.minStage && run.stage < req.minStage) return false;
  if (req.minRep && run.rep[req.minRep.faction] < req.minRep.value) return false;
  if (req.minLinhThach && run.linhThach < req.minLinhThach) return false;
  if (req.requirePaths?.length && (!run.pathId || !req.requirePaths.includes(run.pathId))) return false;
  return true;
}

export function createNewRun(params: {
  rootSeed?:number;
  name: string;
  gender: Gender;
  mode: 'custom' | 'fate';
  pathId?: CultivationPathId;
  backgroundId: string;
  talentIds: string[];
  stats: SixStatBlock;
  thienTuPct: number;
}): PlayerRun {
  const bg = BACKGROUNDS.find((b) => b.id === params.backgroundId) ?? BACKGROUNDS[0];
  let lifespanBonus = 0;
  let rerollTokens = 2;
  for (const tid of params.talentIds) {
    const t = TALENTS.find((x) => x.id === tid);
    if (!t) continue;
    lifespanBonus += t.lifespanBonus ?? 0;
    rerollTokens += t.rerollStart ?? 0;
  }

  const run: PlayerRun = {
    name: params.name.trim() || words.t025,
    gender: params.gender,
    mode: params.mode,
    backgroundId: bg.id,
    talentIds: params.talentIds,
    stats: { ...params.stats },
    thienTuPct: params.thienTuPct,
    stage: 1,
    subLayer: 1,
    tuVi: 0,
    tuViMax: getTuViReq(1, 1),
    age: 10,
    maxAge: REALM_LIFESPAN[1] + lifespanBonus,
    year: 1,
    seasonIdx: 1,
    hp: 150,
    hpMax: 150,
    spirit: 50,
    spiritMax: 50,
    linhThach: bg.linhThach,
    rerollTokens,
    locationId: bg.startLocation,
    visitedLocations: [bg.startLocation],
    sectId: null,
    contribution: 0,
    rep: { chinh: 20, ma: 20, giang_ho: 25 },
    equipped: {
      weapon: null,
      armor: null,
      acc1: null,
      acc2: null,
      artifact: null,
    },
    inventory: [],
    learnedSkills: [],
    activeSkillId: null,
    ownedArtifacts: [],
    ownedPets: [],
    activePetId: null,
    flags: [...(bg.flags ?? []),'origin_'+bg.id],
    doneEvents: [],
    recentEvents: [],
    pathId: params.pathId,
    gauges: { tam_ma: 0 },
    queuedEvents: [],
    rumors: [
      { id: 'r_init_1', year: 1, text: RANDOM_RUMORS[0], icon: '✨' },
      { id: 'r_init_2', year: 1, text: RANDOM_RUMORS[7], icon: '📜' },
    ],
    journal: [],
    activeEvent: null,
    activeCombat: null,
    incarnation: crypto.getRandomValues(new Uint32Array(4)).join('-'),
    rngState: (Math.floor(Math.random() * 2 ** 31) || 123456) | 0,
    ending: null,
  };

  run.root = drawRoot(params.rootSeed ?? run.rngState);
  for (const itemId of bg.startItems ?? []) {
    addItem(run, itemId, 1);
    const def = ITEMS[itemId];
    if (def?.kind === 'weapon' && !run.equipped.weapon) run.equipped.weapon = itemId;
    if (def?.kind === 'armor' && !run.equipped.armor) run.equipped.armor = itemId;
    if (def?.kind === 'accessory' && !run.equipped.acc1) run.equipped.acc1 = itemId;
  }

  const d = computeDerived(run);
  run.hpMax = d.hpMax;
  run.hp = d.hpMax;
  run.spiritMax = d.spiritMax;
  run.spirit = d.spiritMax;

  pushJournal(
    run,
    renderWords(words.t026, run.name, bg.name, LOCATIONS.find((l) => l.id === run.locationId)?.name ?? 'Kính Châu'),
    'event',
  );

  return run;
}

export function initiation(id:CultivationPathId){
  return externalEvents.find(e=>e.initiation===id);
}

import {allowsContent} from './contentSettings';
export function canOpenStory(r:PlayerRun,e:StoryEventDef){
  if(!allowsContent(e.contentTags,r.age))return false;
  if(e.id==='ev_break_world'||((e.initiation||e.once||e.packId&&e.eventType!=='threshold')&&r.doneEvents.includes(e.id)))return false;
  if(e.world && e.world!==(getLocationById(r.locationId).worldId??'pham_gioi'))return false;
  if(e.locations?.length && !e.locations.includes(r.locationId))return false;
  if(e.unaligned && r.pathId)return false;
  if(e.backgrounds?.length && !e.backgrounds.includes(r.backgroundId))return false;
  if(e.talents?.length && !e.talents.some(t=>r.talentIds.includes(t)))return false;
  if(e.exactAge!=null && r.age!==e.exactAge)return false;
  if((e.minAge && r.age<e.minAge)||(e.minStage && r.stage<e.minStage)||(e.maxStage && r.stage>e.maxStage))return false;
  if(e.requirePaths?.length && !(!r.pathId&&r.stage===1&&e.packId&&(e.maxStage===1||e.exactAge===r.age&&e.initiation)) && (!r.pathId||!e.requirePaths.includes(r.pathId)))return false;
  if(e.needFlags?.some(f=>!r.flags.includes(f))||e.notFlags?.some(f=>r.flags.includes(f)))return false;
  return evalCondition(r,e.condition) && e.choices.some(c=>!c.req?.some(q=>!reqMet(r,q)));
}

// One dispatch per explicit action. Listing opportunities never mutates queues or RNG.
export function fieldEvents(r:PlayerRun){
 const waiting=new Map((r.queuedEvents??[]).map(q=>[q.id,due(r,q)?0:1]))
 const score=(e:StoryEventDef)=>waiting.has(e.id)?0:e.exactAge!=null?1:e.eventType==='threshold'?2:e.needFlags?.length?3:e.locations?.length?4:e.eventType==='milestone'?5:6
 return externalEvents.filter(e=>unlocked(r,e)&&(waiting.has(e.id)?waiting.get(e.id)!<=0:!e.queuedOnly&&!r.recentEvents.includes(e.id))&&canOpenStory(r,e))
 .sort((a,b)=>score(a)-score(b))
}
export function pickExploreEvent(run: PlayerRun): StoryEventDef {
  for (const q of run.queuedEvents??[]) q.turnsLeft=q.at==null?Math.max(0,q.turnsLeft-1):Math.max(0,q.at-now(run))
  const all=getAllEvents()
  const eligible=(e:StoryEventDef)=>unlocked(run,e)&&!e.queuedOnly&&!run.queuedEvents?.some(q=>q.id===e.id)&&canOpenStory(run,e)
  for(const q of run.queuedEvents??[]){
    const e=getEventById(q.id)
    if(!q.manual&&due(run,q)&&e&&canOpenStory(run,e))return e
  }
  const personal=STORY_EVENTS.find(e=>(e.id.startsWith('memory_')||e.id.startsWith('echo_')) && eligible(e));
  if(personal)return personal;

  const ageEvent=externalEvents.find(e=>e.exactAge===run.age&&eligible(e)&&!run.recentEvents.includes(e.id))
  if(ageEvent)return ageEvent
  // 2. Threshold events take priority when gauge condition is met
  const thresholds = all.filter(
    (e) => e.eventType === 'threshold' && eligible(e) && !run.recentEvents.includes(e.id) && evalCondition(run, e.condition),
  );
  if (thresholds.length > 0) return thresholds[0];

  // 3. Built-in main arc milestones
  if(run.pathId && run.doneEvents.includes(initiation(run.pathId)?.id??'') && run.doneEvents.length%2===1){
    const chapter=externalEvents.find(e=>e.requirePaths?.includes(run.pathId!) && !run.doneEvents.includes(e.id)
      && !run.recentEvents.includes(e.id) && e.eventType!=='threshold' && eligible(e) && evalCondition(run,e.condition)
);
    if(chapter)return chapter;
  }
  const mains = STORY_EVENTS.filter((e) => e.arc === 'main' && eligible(e));
  if (mains.length > 0) return mains[0];

  // 4. Weighted pool across all loaded external + built-in events
  const pool = all.filter((e) => {
    if (e.eventType === 'threshold') return false;
    if (e.arc === 'main' && STORY_EVENTS.includes(e)) return false;
    if (!eligible(e)) return false;
    if (run.recentEvents.includes(e.id)) return false;
    return true;
  });
  const list = pool.length > 0 ? pool : STORY_EVENTS.filter(e=>e.arc==='explore'&&eligible(e));
  if(!list.length)return quietRoad
  const total = list.reduce((s, e) => s + (e.weight ?? 1), 0);
  let r = randFloat(run) * total;
  for (const e of list) {
    r -= e.weight ?? 1;
    if (r <= 0) return e;
  }
  return list[0];
}

const quietRoad:StoryEventDef={id:'road_quiet_return',arc:'explore',title:'Đường về',text:'Quán nước đã dọn. Chỉ còn vết bánh xe trên đường đất.',choices:[{text:'Trở về',pass:{text:'Ngươi phủi bụi trên áo.'}}]}
export function openStoryEvent(run: PlayerRun, ev: StoryEventDef,continued=false): void {
  run.queuedEvents=run.queuedEvents?.filter(q=>q.id!==ev.id)
  if(ev.packId){
    ;(run.travelLog??=[]).unshift({id:ev.id,title:ev.title,year:run.year,place:run.locationId,choice:''})
    run.travelLog.length=Math.min(80,run.travelLog.length)
  }
  run.activeEvent = {
    eventId: ev.id,
    ...(continued?{continued:true}:{}),
    dice: null,
    outcomeText: null,
    outcomeTone: 'normal',
    outcomeEffects: [],
  };
  if ((ev.once || ev.packId || ev.requirePaths?.length) && !run.doneEvents.includes(ev.id)) run.doneEvents.push(ev.id);
  run.recentEvents.unshift(ev.id);
  if (run.recentEvents.length > 4) run.recentEvents.length = 4;
}

export function applyOutcome(run: PlayerRun, o: EventOutcome): string[] {
  const fx: string[] = [];
  if (o.stats) {
    for (const k of SIX_STAT_KEYS) {
      const d = o.stats[k] ?? 0;
      if (!d) continue;
      run.stats[k] = Math.max(1, run.stats[k] + d);
      fx.push(`${SIX_STAT_LABELS[k]} ${d > 0 ? '+' : ''}${d}`);
    }
  }
  if (o.linhThach) {
    run.linhThach = Math.max(0, run.linhThach + o.linhThach);
    fx.push(renderWords(words.t027, o.linhThach > 0 ? '+' : '', o.linhThach));
  }
  if (o.tuVi) {
    run.tuVi += o.tuVi;
    fx.push(`Tu vi +${o.tuVi}`);
  }
  if (o.hp) {
    run.hp = Math.max(1, Math.min(run.hpMax, run.hp + o.hp));
    fx.push(renderWords(words.t028, o.hp > 0 ? '+' : '', o.hp));
  }
  if (o.spirit) {
    run.spirit = Math.max(0, Math.min(run.spiritMax, run.spirit + o.spirit));
    fx.push(renderWords(words.t029, o.spirit > 0 ? '+' : '', o.spirit));
  }
  if (o.rerollToken) {
    run.rerollTokens += o.rerollToken;
    fx.push(renderWords(words.t030, o.rerollToken));
  }
  if (o.lifespan) {
    run.maxAge += o.lifespan;
    fx.push(renderWords(words.t031, o.lifespan>0?'+':'', o.lifespan));
  }
  if (o.rep) {
    for (const [f, v] of Object.entries(o.rep) as Array<[FactionId, number]>) {
      if (!v) continue;
      run.rep[f] = Math.max(0, Math.min(100, run.rep[f] + v));
      fx.push(renderWords(words.t032, f === 'chinh' ? 'Chính' : f === 'ma' ? 'Ma' : 'Giang Hồ', v > 0 ? '+' : '', v));
    }
  }
  if (o.flags) {
    for (const f of o.flags) if (!run.flags.includes(f)) run.flags.push(f);
  }
  if (o.removeFlags?.length) {
    run.flags = run.flags.filter((f) => !o.removeFlags!.includes(f));
  }
  if (o.gaugeKey && o.gaugeDelta) {
    if (!run.gauges) run.gauges = {};
    const cur = run.gauges[o.gaugeKey] ?? 0;
    const nextVal = Math.max(0, Math.min(100, cur + o.gaugeDelta));
    run.gauges[o.gaugeKey] = nextVal;
    fx.push(`${o.gaugeKey==='tam_ma'?words.t033:o.gaugeKey} ${o.gaugeDelta > 0 ? '+' : ''}${o.gaugeDelta}`);
  }
  const source=run.activeEvent&&getEventById(run.activeEvent.eventId)
  if(source?.packId)recordSaga(run,source,o,getEventById)
  else if (o.queueEvent) {
    if (!run.queuedEvents) run.queuedEvents = [];
    if (!run.queuedEvents.some((q) => q.id === o.queueEvent!.id)) {
      run.queuedEvents.push({ id: o.queueEvent.id, turnsLeft: o.queueEvent.delayTurns });
    }
  }
  if (o.items) {
    for (const id of o.items) {
      addItem(run, id, 1);
      fx.push(renderWords(words.t034, ITEMS[id]?.name ?? id));
    }
  }
  pushJournal(run, o.text, o.die ? 'bad' : fx.length > 0 ? 'good' : 'info');
  return fx;
}

export function resolveChoiceWithRoll(
  run: PlayerRun,
  choice: EventChoice,
  choiceIdx: number,
  forcedDie?: number,
  rerollsUsed = 0,
): void {
  if (!run.activeEvent||run.activeEvent.outcomeText) return;
  const row=run.travelLog?.[0]
  if(row?.id===run.activeEvent.eventId)row.choice=choice.text
  if (!choice.check) {
    const fx = applyOutcome(run, choice.pass);
    run.activeEvent = {
      ...run.activeEvent,
      dice: null,
      outcomeText: choice.pass.text,
      outcomeTone: choice.pass.die ? 'bad' : 'good',
      outcomeEffects: fx,
      nextEventId: choice.pass.next,
      dieEndingId: choice.pass.die,
      triggerCombat: choice.pass.combat,
    };
    return;
  }

  let die = forcedDie;
  if (!die) {
    const res = rollD20FromSeed(run.rngState);
    die = res.die;
    run.rngState = res.nextSeed;
  }
  const { statMod, bonus } = getCheckMod(run, choice.check.stat);
  const total = die + statMod + bonus;
  const isCrit = die === 20;
  const isFumble = die === 1;
  const passed = isCrit || (!isFumble && total >= choice.check.dc);

  // Stop before applying outcome so the player can choose to Reroll!
  run.activeEvent = {
    ...run.activeEvent,
    dice: {
      stat: choice.check.stat,
      dc: choice.check.dc,
      die,
      statMod,
      bonus,
      total,
      isCrit,
      isFumble,
      passed,
      rolling: false,
      choiceIdx,
      rerollsUsed,
    },
    outcomeText: null,
    outcomeEffects: [],
  };
}

export function commitDiceOutcome(run: PlayerRun): void {
  if (!run.activeEvent || run.activeEvent.outcomeText || !run.activeEvent.dice) return;
  const ev = getEventById(run.activeEvent.eventId,run);
  const choice = ev?.choices[run.activeEvent.dice.choiceIdx];
  if (!ev || !choice) return;

  const d = run.activeEvent.dice;
  let outcome: EventOutcome = choice.pass;
  let tone: 'good' | 'crit' | 'bad' | 'fumble' = 'good';
  if (d.isCrit) {
    outcome = choice.crit ?? choice.pass;
    tone = 'crit';
  } else if (d.isFumble) {
    outcome = choice.fumble ?? choice.fail ?? { text: words.t035, hp: -15 };
    tone = 'fumble';
  } else if (!d.passed) {
    outcome = choice.fail ?? { text: words.t036 };
    tone = 'bad';
  }

  const fx = applyOutcome(run, outcome);
  run.activeEvent = {
    ...run.activeEvent,
    outcomeText: outcome.text,
    outcomeTone: tone,
    outcomeEffects: fx,
    nextEventId: outcome.next,
    dieEndingId: outcome.die,
    triggerCombat: outcome.combat,
  };
}

export function startCombat(run: PlayerRun, enemy: EnemyDef): void {
  enemy=foe(enemy,run.stage);
  run.activeCombat = {
    enemy,
    enemyHp: enemy.hp,
    enemyMaxHp: enemy.hp,
    turn: 1,
    log: [renderWords(words.t037, enemy.name, enemy.realmLabel)],
    lastRoll: null,
    finished: null,
  };
  initBout(run.activeCombat,run.rngState)
}

export function finishRunInPlace(run: PlayerRun, endingId: string): void {
  run.activeEvent = null;
  run.activeCombat = null;
  run.ending = { endingId, legacyGain: 0, isNew: false };
}

export function settleEnding(
  run: PlayerRun,
  meta: MetaProgress,
): { run: PlayerRun; meta: MetaProgress } {
  if (!run.ending || run.ending.legacyGain > 0) return { run, meta };
  const def = ENDINGS.find((e) => e.id === run.ending!.endingId);
  const isNew = !meta.endings.includes(run.ending.endingId);
  const gain =
    (def?.bonusLegacy ?? 10) + run.stage * 12 + Math.floor((run.year-(run.kin?.start??1)+1) / 2) + (isNew ? 25 : 0);

  const nextMeta: MetaProgress = {
    ...meta,
    chronicle: archive(run,meta),
    legacy: meta.legacy + gain,
    totalRuns: meta.totalRuns + 1,
    bestStage: Math.max(meta.bestStage, run.stage) as RealmStageId,
    endings: isNew ? [...meta.endings, run.ending.endingId] : meta.endings,
    unlockedBackgrounds: [...meta.unlockedBackgrounds],
    unlockedTalents: [...meta.unlockedTalents],
    openedGates: [...meta.openedGates],
  };

  if (def?.unlockBackground && !nextMeta.unlockedBackgrounds.includes(def.unlockBackground)) {
    nextMeta.unlockedBackgrounds.push(def.unlockBackground);
  }
  if (def?.unlockTalent && !nextMeta.unlockedTalents.includes(def.unlockTalent)) {
    nextMeta.unlockedTalents.push(def.unlockTalent);
  }
  if (def?.gate && !nextMeta.openedGates.includes(def.gate)) {
    nextMeta.openedGates.push(def.gate);
  }

  return {
    meta: nextMeta,
    run: {
      ...run,
      ending: { endingId: run.ending.endingId, legacyGain: gain, isNew },
    },
  };
}

export function canBreakthrough(run: PlayerRun): boolean {
  return run.tuVi >= run.tuViMax && !field(run).blocked;
}

export function getSectById(id: string | null) {
  return SECTS.find((s) => s.id === id) ?? null;
}

export function getLocationById(id: string) {
  return LOCATIONS.find((l) => l.id === id) ?? LOCATIONS[0];
}
