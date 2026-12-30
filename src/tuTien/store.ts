import * as fair from './fair'
import {plan} from './arcade/procedural'
import {exchange,init,practice,type Move} from './martial'
import * as nghe from './nghe'
import {restoreSaga,decline} from './pathSaga'
import {byId,order,provision} from './frontier'
import {investigate} from './fieldwork'
import {passDays,daysLeft,task,recordLife,type Task} from './heaven'
import type {Life,Route} from './orchestra'
import {saveLocal} from './confluence'
import {act as expeditionAction,empty,type Order} from './expedition'
import {sail,forgeSeal,type Stroke} from './river';
import rw from '../../public/story/text/River.json';
import {circuit,field,experience} from './duel';
import duelWords from '../../public/story/text/Duel.json';
import {pulse} from './presentation';
import {act,inherit,sectRank,type Deed} from './kin';
import {performJob,rank,sparring,type Trade} from './workshop';
import {renderWords} from '../../src/words';
import {challenge,occurrence,tick,employment,enoughTime,itinerary,marketPrice,occupied,place,settleChallenge,type Passage} from './world';
import worldText from '../../public/story/text/WorldAtlas.json';
import {flowResult} from './flow';
import journey from '../../public/story/text/FirstJourney.json';
import words from '../../public/story/text/store.json';
import {forecast,retreat} from './balance';
import {mirror,sealOf} from './shadow';
import {arts,chapters,nextChapter,storyOf,useArt} from './dao';
import {exercise} from './practice';
import {judge,type Ritual} from './ritual';
import { lesson, invokePower, powers } from './lineage';
import { CULTIVATION_PATHS } from './types';
import { useSyncExternalStore } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  ARTIFACTS,
  BACKGROUNDS,
  ITEMS,
  PETS,
  REALM_LIFESPAN,
  REALM_MAX_SUB,
  SECTS,
  SKILLS,
  TALENTS,
} from './data';
import {
  addItem, getCheckMod,
  advanceSeason,
  commitDiceOutcome,
  computeDerived,
  createNewRun,
  finishRunInPlace,
  getEventById, initiation, fieldEvents,
  getRealmLabel,
  getTuViReq,
  openStoryEvent,
  pickExploreEvent,
  pushJournal,
  pushRumor,
  canOpenStory,
  registerExternalEvents,
  removeItem,
  reqMet,
  resolveChoiceWithRoll,
  rollD20FromSeed,
  settleEnding,
  startCombat,
} from './engine';
import { loadExternalStoryPacks } from './packLoader';
import type {
  AppScreen,
  BottomTabId,
  CultivationPathId,
  Gender,
  MetaProgress,
  PlayerRun,
  RealmStageId,
  SixStatBlock,
  TuTienSave,
} from './types';

export const inLab=typeof location!=='undefined'&&new URLSearchParams(location.search).get('f3')==='1'
const saveStorage=()=>inLab?sessionStorage:localStorage
const SAVE_KEY = inLab?'tien-do.f3.v1':'pham_nhan_tu_tien_lo.v2';

function defaultMeta(): MetaProgress {
  return {
    legacy: 40,
    totalRuns: 0,
    bestStage: 1,
    endings: [],
    unlockedBackgrounds: BACKGROUNDS.filter(b=>!b.cost).map(b=>b.id),
    unlockedTalents: TALENTS.filter(t=>!t.cost).map(t=>t.id),
    openedGates: [],
  };
}

function loadSave(): TuTienSave {
  const fallback: TuTienSave = { version: 2, meta: defaultMeta(), run: null, muted: false };
  if (typeof localStorage === 'undefined') return fallback;
  // A new F3 scenario replaces the previous session before any arcade mounts.
  if(inLab&&new URLSearchParams(location.search).has('try'))return fallback;
  try {
    const raw = saveStorage().getItem(SAVE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<TuTienSave>;
    if (!parsed || parsed.version !== 2 || !parsed.meta) return fallback;
    if(parsed.run&&!parsed.run.incarnation){
      parsed.run.incarnation=crypto.getRandomValues(new Uint32Array(4)).join('-')
      try{saveStorage().setItem(SAVE_KEY,JSON.stringify(parsed))}catch{/* in-memory only */}
    }
    return {
      version: 2,
      meta: { ...defaultMeta(), ...parsed.meta,
        unlockedBackgrounds: [...new Set([...defaultMeta().unlockedBackgrounds,...(parsed.meta.unlockedBackgrounds??[])])],
        unlockedTalents: [...new Set([...defaultMeta().unlockedTalents,...(parsed.meta.unlockedTalents??[])])] },
      run: parsed.run ?? null,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return fallback;
  }
}

export type JournalSubMode = 'menu' | 'seclude' | 'craft' | 'market' | 'pets';

export interface UiState {
  screen: AppScreen;
  tab: BottomTabId;
  subMode: JournalSubMode;
  loadedPackEvents: number;
  toast: { text: string; tone: 'ok' | 'warn' | 'bad'; ts: number } | null;
}

export interface TuTienSnapshot {
  save: TuTienSave;
  ui: UiState;
}

class TuTienStoreManager {
  private save: TuTienSave = loadSave();
  private ui: UiState;
  private snap: TuTienSnapshot;
  private listeners = new Set<() => void>();

  constructor() {
    this.ui = {
      screen: this.save.run ? (this.save.run.ending ? 'ending' : 'play') : 'title',
      tab: 'journal',
      subMode: 'menu',
      loadedPackEvents: 0,
      toast: null,
    };
    soundEngine.setMuted(this.save.muted);
    this.snap = { save: this.save, ui: this.ui };
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      void loadExternalStoryPacks().then((events) => {
        if (events.length > 0) {
          registerExternalEvents(events);
          if(this.save.run)restoreSaga(this.save.run,getEventById)
          this.commit(this.save, { loadedPackEvents: events.length }, false);
        } else {
          this.commit(this.save, {loadedPackEvents:-1},false);
          this.toast(words.t001,'warn');
        }
      });
    }
  }

  getSnapshot = (): TuTienSnapshot => this.snap;

  subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  private sfx(name: 'click' | 'cancel' | 'pop' = 'click'): void {
    soundEngine.unlock();
    if (name === 'click') soundEngine.playSfx('UI_Click_clk');
    else if (name === 'cancel') soundEngine.playSfx('UI_Cancel_clk');
    else soundEngine.playSfx('UI_PopNormal_fb');
  }

  private commit(nextSave: TuTienSave, nextUi?: Partial<UiState>, persist = true): void {
    this.save = nextSave;
    if (nextUi) this.ui = { ...this.ui, ...nextUi };
    if (persist && typeof localStorage !== 'undefined') {
      try {
        saveStorage().setItem(SAVE_KEY, JSON.stringify(nextSave));
      } catch {
        /* ignore quota errors */
      }
    }
    this.snap = { save: this.save, ui: this.ui };
    for (const l of this.listeners) l();
  }

  private toast(text: string, tone: 'ok' | 'warn' | 'bad' = 'ok'): void {
    this.ui = { ...this.ui, toast: { text, tone, ts: Date.now() } };
    this.snap = { save: this.save, ui: this.ui };
    for (const l of this.listeners) l();
  }

  private mutateRun(fn: (run: PlayerRun) => void, nextUi?: Partial<UiState>, arts=false): void {
    if(this.save.run?.arts?.game&&!arts)return
    if (!this.save.run) return;
    const run = structuredClone(this.save.run);
    fn(run);
    const d = computeDerived(run);
    run.hpMax = d.hpMax;
    run.spiritMax = d.spiritMax;
    run.hp = Math.min(run.hp, run.hpMax);
    run.spirit = Math.min(run.spirit, run.spiritMax);

    let nextMeta = this.save.meta;
    let screenOverride = nextUi?.screen;
    if (run.ending) {
      const settled = settleEnding(run, nextMeta);
      nextMeta = settled.meta;
      Object.assign(run, settled.run);
      screenOverride = 'ending';
    }
    this.commit(
      { ...this.save, meta: nextMeta, run },
      { ...nextUi, ...(screenOverride ? { screen: screenOverride,toast:null } : {}) },
    );
  }

  // ── Navigation ──
  setScreen(screen: AppScreen): void {
    this.sfx('click');
    this.commit(this.save, { screen }, false);
  }

  setTab(tab: BottomTabId): void {
    this.sfx('click');
    this.commit(this.save, { tab, ...(tab === 'journal' ? { subMode: 'menu' as const } : {}) }, false);
  }

  setSubMode(subMode: JournalSubMode): void {
    this.sfx('click');
    this.commit(this.save, { subMode, tab: 'journal' }, false);
  }

  toggleMute(): void {
    const muted = !this.save.muted;
    soundEngine.setMuted(muted);
    this.commit({ ...this.save, muted }, undefined, true);
  }

  // ── Meta Unlocks ──
  unlockBackground(id: string): void {
    const bg = BACKGROUNDS.find((b) => b.id === id);
    if (!bg) return;
    if (this.save.meta.unlockedBackgrounds.includes(id) || this.save.meta.legacy < bg.cost) {
      this.sfx('cancel');
      return;
    }
    this.sfx('pop');
    this.commit({
      ...this.save,
      meta: {
        ...this.save.meta,
        legacy: this.save.meta.legacy - bg.cost,
        unlockedBackgrounds: [...this.save.meta.unlockedBackgrounds, id],
      },
    });
    this.toast(renderWords(words.t002, bg.name));
  }

  unlockTalent(id: string): void {
    const t = TALENTS.find((x) => x.id === id);
    if (!t) return;
    if (this.save.meta.unlockedTalents.includes(id) || this.save.meta.legacy < t.cost) {
      this.sfx('cancel');
      return;
    }
    this.sfx('pop');
    this.commit({
      ...this.save,
      meta: {
        ...this.save.meta,
        legacy: this.save.meta.legacy - t.cost,
        unlockedTalents: [...this.save.meta.unlockedTalents, id],
      },
    });
    this.toast(renderWords(words.t003, t.name));
  }

  // ── Character Creation ──
  prepareLab(path:CultivationPathId,seed:number,full:boolean,eventId?:string){
    if(!inLab||!this.save.run)return
    this.mutateRun(r=>{
      r.pathId=path
      r.rngState=seed
      r.linhThach=50000
      r.river={saved:0,shards:8,voyages:0,forged:0,best:0,last:''}
      if(full)r.tuVi=r.tuViMax
      const ev=eventId&&getEventById(eventId,r)
      if(ev)openStoryEvent(r,ev)
    })
  }

  startNewRun(params: {
    descendant?:boolean;
    rootSeed?:number;
    name: string;
    gender: Gender;
    mode: 'custom' | 'fate';
    pathId?: CultivationPathId;
    backgroundId: string;
    talentIds: string[];
    stats: SixStatBlock;
    thienTuPct: number;
  }): void {
    this.sfx('pop');
    const run = createNewRun(params);
    inherit(run,this.save.meta,!!params.descendant);

    this.commit(
      { ...this.save, run },
      { screen: 'play', tab: 'journal', subMode: 'menu' },
    );
  }

  reincarnate(): void {
    this.sfx('click');
    this.commit({ ...this.save, run: null }, { screen: 'create', tab: 'journal', subMode: 'menu' });
  }

  abandonRun(): void {
    this.mutateRun((run) => {
      if(occupied(run))return;
      const id=sectRank(run)===3?'e_head':run.kin?.child&&run.year-run.kin.child.birth<70&&run.kin.house?'e_house':'e_retire';
      finishRunInPlace(run,id);
    });
  }

  // ── Journal Main Actions ──
  research(id:string,method:'watch'|'sponsor'){
    this.mutateRun(r=>{
      const desc=investigate(r,id,method)
      if(!desc)return
      advanceSeason(r)
      pushJournal(r,desc,'event')
    })
  }
  declineLead(id:string,stamp:number){
    this.mutateRun(r=>{
      if(tick(r)!==stamp)return
      const message=decline(r,id,getEventById)
      if(message)pushJournal(r,message,'event')
    })
  }
  fieldOrder(id:string,mode:'main'|'alt'|'sell',stamp:number){
    this.mutateRun(r=>{
      if(tick(r)!==stamp||occupied(r))return
      const x=byId.get(id)
      const msg=mode==='sell'?provision(r,id):x&&order(r,x,mode==='alt').run()
      if(!msg)return
      pushJournal(r,msg,'event')
      advanceSeason(r)
    })
  }
  followLead(id:string,stamp:number){
    const r=this.save.run
    if(!r||occupied(r)||tick(r)!==stamp||r.fieldStamp===stamp)return
    const event=fieldEvents(r).find(e=>e.id===id)
    if(!event)return
    this.mutateRun(run=>{
      run.fieldStamp=stamp
      openStoryEvent(run,event)
    },{tab:'journal',subMode:'menu'})
  }
  explore(): void {
    if(!this.save.run||occupied(this.save.run))return
    this.sfx('click');
    this.mutateRun((run) => {
      advanceSeason(run, 1);
      pushRumor(run);
      if (run.ending) return;
      experience(run,'visit_'+run.stage+'_'+run.locationId);
      const ev = pickExploreEvent(run);
      openStoryEvent(run, ev);
    }, { tab: 'journal', subMode: 'menu' });
  }

  ferry(id:string,steps:Stroke[],oath=false):void {
    this.mutateRun(r=>{
      const prize=sail(r,id,steps,oath);
      if(!prize||!r.river)return;
      r.river.last=rw.saved+' +'+prize.rescued+' · '+rw.shard+' +'+prize.shards+' · '+rw.score+' '+prize.score+(oath?' · '+rw.oathWon:'');
      pushJournal(r,rw.title+' · '+r.river.last,'good');
      advanceSeason(r);
      soundEngine.playSfx('UI_RewardBig_Pop');
    });
  }

  castSeal(id:string,moves:number[]):void {
    this.mutateRun(r=>{
      const gift=forgeSeal(r,id,moves);
      if(!gift||!r.river)return;
      r.river.last=rw.gain+' · '+rw[gift];
      pushJournal(r,r.river.last,'good');
      soundEngine.playSfx('UI_forgeNormal_fb');
    });
  }

  solveArray(steps:number[]):void {
    this.mutateRun(r=>{
      if(occupied(r)||!enoughTime(r,1)||field(r).marks[3]||!circuit(r,steps).won)return;
      experience(r,'array_'+r.stage);
      const gain=Math.max(0,Math.min(Math.ceil(r.tuViMax*.24),r.tuViMax-r.tuVi));
      r.tuVi+=gain;
      r.gauges={...r.gauges,tam_ma:Math.max(0,(r.gauges?.tam_ma??0)-5)};
      advanceSeason(r);
      pushJournal(r,duelWords.solved+' · +'+gain,'good');
      pulse('cultivate','+'+gain);
    });
  }

  seclude(seasons = 1, picks?:number[]): void {
    this.sfx('click');
    this.mutateRun((run) => {
      const d = computeDerived(run);
      if(run.activeCombat||run.activeEvent||run.ending||!Number.isSafeInteger(seasons)||seasons<1||Math.floor((run.seasonIdx+seasons)/4)>=run.maxAge-run.age)return;
      const flow=picks?flowResult(run,picks):null;
      if(picks && (!flow || seasons!==1 || !flow.gain))return;
      const gained=flow?.gain??retreat(run,seasons).gain;
      if(seasons>=4)run.flags=run.flags.filter(f=>f!=='injured_meridians');
      if(flow?.relief)run.gauges={...run.gauges,tam_ma:(run.gauges?.tam_ma??0)-flow.relief};
      if(gained)pulse('cultivate','+'+gained);
      run.stillness=Math.min(4,(run.stillness??0)+Math.min(4,seasons));
      run.tuVi += gained;
      run.hp = Math.min(d.hpMax, run.hp + Math.round(d.hpMax * 0.35));
      run.spirit = Math.min(d.spiritMax, run.spirit + Math.round(d.spiritMax * 0.45));
      if(seasons%4===0)passDays(run,365*(seasons/4))
      else advanceSeason(run, seasons);
      pushRumor(run);
      pushJournal(run, flow ? renderWords(journey.flowLog,gained,flow.relief) : renderWords(words.t004, seasons, gained), 'good');
    });
    this.toast(words.t005);
  }

  realmPower(stage:number): void {
    this.mutateRun(r=>{
      if (!invokePower(r,stage)) return;
      if(stage===4)addItem(r,'hoang_long_dan',2);
      pushJournal(r,powers[stage]!.name+' · '+powers[stage]!.effect,'good');
    });
  }

  chooseLineage(id: CultivationPathId, choiceIndex?:number): void {
    this.mutateRun(r => {
      if (r.pathId || r.stage < 2 || r.activeCombat || r.activeEvent || r.ending) return;
      const path = CULTIVATION_PATHS.find(p => p.id === id);
      if (!path) return;
      const first=initiation(id);
      const story=first&&!r.doneEvents.includes(first.id)?first:undefined;
      const choice=choiceIndex===undefined?undefined:story?.choices[choiceIndex];
      if(story && (!choice || choice.req?.some(req=>!reqMet({...r,pathId:id},req))))return;
      r.pathId = id;
      if(story && choice && choiceIndex!==undefined){
        openStoryEvent(r,story);
        if(!r.doneEvents.includes(story.id))r.doneEvents.push(story.id);
        resolveChoiceWithRoll(r,choice,choiceIndex);
      }
      pushJournal(r, words.t006 + path.name + '.', 'event');
    });
  }

  challengeShadow():void {
    this.mutateRun(r=>{
      if(r.stage<6 || r.activeCombat || r.activeEvent || r.ending || r.flags.includes(sealOf(r)))return;
      advanceSeason(r,1);
      if(!r.ending)startCombat(r,mirror(r));
    },{tab:'journal',subMode:'menu'});
  }

  blockShadow():void { this.combatAttack(false,false,true) }

  pursueDao(): void {
    this.mutateRun(r=>{
      const i=nextChapter(r);
      if(i<0 || r.stage<chapters[i] || r.activeEvent || r.activeCombat || r.ending)return;
      const event=storyOf(r,i);
      if(event)openStoryEvent(r,event);
    },{tab:'journal',subMode:'menu'});
  }

  performArt(): void {
    this.mutateRun(r=>{
      if(!r.pathId || !useArt(r))return;
      if(r.pathId==='dan_phu_tu'){
        addItem(r,'truc_co_dan',1);
        addItem(r,'hoang_long_dan',2);
      }
      pushJournal(r,arts[r.pathId][0]+' · '+arts[r.pathId][1],'good');
      this.toast(arts[r.pathId][0]+words.t008);
    });
  }

  practice(answer: number[]): void {
    this.mutateRun(r => {
      if (!r.pathId || r.practiceBonus || r.activeCombat || r.activeEvent || r.ending || r.spirit < 3) return;
      const task = lesson(r);
      r.spirit -= 3;
      const trial=exercise(r,answer);
      const ok=trial.done && trial.ok;
      if(!ok)r.rngState=rollD20FromSeed(r.rngState).nextSeed;
      r.practiceBonus = ok ? 3 : 0;
      if(ok)r.insight=Math.min(4,(r.insight??0)+1);
      pushJournal(r, task.name + (ok ? words.t009 : words.t010), ok ? 'good' : 'event');
      this.toast(ok ? words.t011 : words.t012, ok ? 'ok' : 'warn');
    });
  }

  attemptBreakthrough(ritual?:Ritual): void {
    this.sfx('pop');
    this.mutateRun((run) => {
      if (run.tuVi < run.tuViMax) {
        this.toast(words.t013, 'warn');
        return;
      }
      const maxSub = REALM_MAX_SUB[run.stage];
      const isMajor = run.subLayer >= maxSub;
      if(field(run).blocked){this.toast(duelWords.blocked,'warn');return}
      if(run.activeEvent||run.activeCombat||run.ending)return;
      const result=isMajor && ritual ? judge(run,ritual) : null;
      if(isMajor && (!result || !ritual)){
        this.toast(words.t014,'warn');
        return;
      }
      const plan=forecast(run,result?.score,result?.shield);
      const {dc,mod}=plan;
      if(isMajor&&(run.river?.gift==='lotus'||run.river?.gift==='both')){
        if(run.river.gift==='both')run.river.gift='blade';else delete run.river.gift;run.river.last=rw.taken+' · '+rw.lotus;
        pushJournal(run,run.river.last,'event');
      }
      if(isMajor)run.flags=run.flags.filter(f=>f!=='art_ngu_thu_tu');
      const cocoon=run.flags.includes('art_co_tu');
      run.flags=run.flags.filter(f=>f!=='art_co_tu');
      if(result && ritual){
        run.linhThach-=result.cost;
        if(ritual.face)run.spirit-=10;
        run.gauges={...run.gauges,tam_ma:Math.max(0,Math.min(100,(run.gauges?.tam_ma??0)+(ritual.face?-12:10)))};
        pushJournal(run,renderWords(words.t015, result.hits, result.shield, result.score),'event');
      }
      const roll=rollD20FromSeed(run.rngState);
      run.rngState=roll.nextSeed;
      const total=roll.die+mod;
      const {ok,fatal,drop}=plan.test(roll.die);
      pulse(ok?(isMajor?'major':'minor'):'fail',total+'/'+dc);
      run.practiceBonus=0;
      run.setbacks??={};
      if(ok)delete run.setbacks[plan.key];
      else run.setbacks[plan.key]=Math.min(2,plan.retry/2+1);

      if (ok) {
        run.tuVi = Math.max(0, run.tuVi - run.tuViMax);
        if(run.stage===9 && isMajor){
          const gate=getEventById('ev_break_world');
          if(gate)openStoryEvent(run,gate);
          return;
        }
        if (isMajor) {
          if(total>=dc+6 && !run.flags.includes('perfect_'+run.stage)){
            run.flags.push('perfect_'+run.stage);
            run.stats.can_co++;
            pushJournal(run,words.t016,'good');
          }else if(total===dc){
            run.gauges={...run.gauges,tam_ma:Math.min(100,(run.gauges?.tam_ma??0)+10)};
            pushJournal(run,words.t017,'bad');
          }
          const nextStage = (run.stage + 1) as RealmStageId;
          const oldLife = REALM_LIFESPAN[run.stage];
          const newLife = REALM_LIFESPAN[nextStage];
          run.stage = nextStage;
          run.stillness=0;
          if(nextStage===3 && run.root?.name.startsWith(words.t018)){
            run.root={name:words.t019,rate:28};
            pushJournal(run,words.t020,'good');
          }
          if(nextStage===4 && !run.flags.includes('awakened')){
            run.flags.push('awakened');
            pushJournal(run,words.t021,'good');
          }
          if(nextStage===7){
            run.locationId='linh_gioi';
            if(!run.visitedLocations.includes(run.locationId))run.visitedLocations.push(run.locationId);
            pushJournal(run,words.t022,'event');
          }
          run.subLayer = 1;
          run.maxAge += Math.max(40, newLife - oldLife);
          pushJournal(
            run,
            renderWords(words.t023, roll.die, mod>=0?'+':'', mod, total, dc, getRealmLabel(run.stage, run.subLayer)),
            'event',
          );
          this.toast(renderWords(words.t024, getRealmLabel(run.stage, run.subLayer)), 'ok');
          // Enter the island storyline on reaching Nguyên Anh.
          if (run.stage === 5) {
            const ev = getEventById('ev_loan_tinh_hai');
            if (ev && !run.doneEvents.includes(ev.id)) openStoryEvent(run, ev);
          }
        } else {
          run.subLayer += 1;
          pushJournal(
            run,
            renderWords(words.t025, roll.die, mod>=0?'+':'', mod, total, dc, getRealmLabel(run.stage, run.subLayer)),
            'good',
          );
          this.toast(renderWords(words.t026, getRealmLabel(run.stage, run.subLayer)), 'ok');
        }
        run.tuViMax = getTuViReq(run.stage, run.subLayer);
        const nd = computeDerived(run);
        run.hp = nd.hpMax;
        run.spirit = nd.spiritMax;
      } else {
        if(fatal){
          finishRunInPlace(run,'e_thunder');
          return;
        }
        if(isMajor && dc-total>=4){
          if(!run.flags.includes('injured_meridians'))run.flags.push('injured_meridians');
          if(drop){
            run.subLayer--;
            run.tuViMax=getTuViReq(run.stage,run.subLayer);
            pushJournal(run,words.t027,'bad');
          }
        }
        const before=run.tuVi;
        const loss = Math.round(run.tuViMax * (isMajor ? .32 : .18)*(cocoon ? .5 : 1));
        run.tuVi = Math.min(run.tuViMax-loss,Math.max(0, run.tuVi - loss));
        run.hp = Math.max(1, Math.round(run.hp * 0.72));
        pushJournal(
          run,
          renderWords(words.t028, roll.die, mod>=0?'+':'', mod, total, dc, before-run.tuVi, drop?'đại kiếp':'tầng này', 2*run.setbacks[plan.key]),
          'bad',
        );
        this.toast(renderWords(words.t029, total, dc), 'bad');
      }
      advanceSeason(run, 1);
    });
  }

  // ── Event Choices & d20 Dice ──
  chooseEventOption(choiceIdx: number): void {
    const run = this.save.run;
    if (!run?.activeEvent || run.activeEvent.outcomeText || run.activeEvent.dice) return;
    const ev = getEventById(run.activeEvent.eventId,run);
    const choice = ev?.choices[choiceIdx];
    if (!ev || !choice) return;
    if (choice.req?.some((r) => !reqMet(run, r))) {
      this.sfx('cancel');
      this.toast(words.t030, 'warn');
      return;
    }
    this.sfx('pop');
    this.mutateRun((r) => {
      resolveChoiceWithRoll(r, choice, choiceIdx);
      if(ev.id.startsWith('dao_')){
        r.insight=Math.min(4,(r.insight??0)+1);
        pushJournal(r,ev.title+' · '+choice.text,'event');
      }
    });
  }

  rerollDice(): void {
    const run = this.save.run;
    if (!run?.activeEvent?.dice || run.activeEvent.outcomeText) return;
    if (run.rerollTokens <= 0) {
      this.sfx('cancel');
      this.toast(words.t031, 'warn');
      return;
    }
    const ev = getEventById(run.activeEvent.eventId,run);
    const choice = ev?.choices[run.activeEvent.dice.choiceIdx];
    if (!ev || !choice) return;
    this.sfx('pop');
    this.mutateRun((r) => {
      r.rerollTokens -= 1;
      const prevUsed = r.activeEvent!.dice!.rerollsUsed;
      resolveChoiceWithRoll(r, choice, r.activeEvent!.dice!.choiceIdx, undefined, prevUsed + 1);
      this.toast(words.t032, 'ok');
    });
  }

  confirmDiceOutcome(): void {
    this.sfx('click');
    this.mutateRun((r) => {
      commitDiceOutcome(r);
    });
  }

  closeEventOutcome(): void {
    this.sfx('click');
    this.mutateRun((r) => {
      const ae = r.activeEvent;
      if (!ae?.outcomeText) return;
      r.activeEvent = null;
      if (ae.dieEndingId) {
        finishRunInPlace(r, ae.dieEndingId);
        return;
      }
      if (ae.triggerCombat) {
        startCombat(r, ae.triggerCombat);
        return;
      }
      const instant=r.queuedEvents?.find(q=>q.immediate&&q.source===ae.eventId)
      if(instant&&!ae.continued){
        const next=getEventById(instant.id)
        if(next&&canOpenStory(r,next)){
          openStoryEvent(r,next,true)
          return
        }
      }
      if (ae.nextEventId) {
        const nxt = getEventById(ae.nextEventId);
        if(nxt?.packId){
            if(r.sagas&&getEventById(ae.eventId)?.packId)return
            const queue=r.queuedEvents??=[]
            if(!queue.some(q=>q.id===nxt.id)&&!r.doneEvents.includes(nxt.id))queue.unshift({id:nxt.id,turnsLeft:0})
          }else if (nxt && canOpenStory(r,nxt)) openStoryEvent(r, nxt);
      }
    });
  }

  // ── Turn-based Combat ──
  job(i:Trade,upgrade:boolean):void {
    this.mutateRun(r=>{
      const result=performJob(r,i,upgrade);
      if(!result)return;
      if(upgrade)pulse(i===0?'forge':'bond');
      advanceSeason(r);
      pushJournal(r,result,'good');
      this.toast(result,'ok');
    });
  }

  spar():void {
    this.mutateRun(r=>{
      if(!r.pathId||occupied(r)||!enoughTime(r,1))return;
      advanceSeason(r);
      const d=computeDerived(r);
      startCombat(r,sparring(r,d.atk,d.def));
    });
  }

  beginArt(id:number,free:boolean,variant?:number,level?:number,seed?:number){this.mutateRun(r=>{
    if(id>=12)return fair.start(r,id,free,level,seed,inLab)
    nghe.open(r,id,free)
    const game=(r.arts as nghe.Arts|undefined)?.game
    if(game)game.plan=plan(r,id,game.key,level,seed,inLab)
    if(inLab&&game&&variant!==undefined&&[0,1,2].includes(variant))game.s=variant
  })}
  fairAction(key:number,turn:number,a:fair.Act){
    this.mutateRun(r=>{
      const note=fair.act(r,key,turn,a)
      if(note){
        pushJournal(r,note,'event')
        advanceSeason(r)
        const book=r.arts?.market
        if(book?.debt&&!occupied(r)){
          book.debt=false
          startCombat(r,practice(r,0,0))
          init(r.activeCombat!,r.rngState,0,0)
          r.activeCombat!.log[0]='Hai người chặn lối ra chợ. “Bà Lan bảo đòi lại tiền hô mồi.”'
        }
      }
    },undefined,true)
  }
  traceArt(k:number,n:number,x:number,p:number){this.mutateRun(r=>nghe.play(r,k,n,x,p),undefined,true)}
  archiveArt(k:number,a:nghe.Game['arc'],quit=false,saveOnly=false){this.mutateRun(r=>{
    const t=r.arts
    if(!t?.game||t.game.key!==k)return
    if(quit){delete t.game;return}
    t.game.arc=structuredClone(a)
    if(a?.done&&!saveOnly){
      const msg=nghe.settle(r,k,a)
      if(msg){pushJournal(r,msg,'event');advanceSeason(r)}
    }
  },undefined,true)}
  endArt(k:number){this.mutateRun(r=>{
    const msg=nghe.settle(r,k)
    if(msg){pushJournal(r,msg,'event');advanceSeason(r)}
  },undefined,true)}
  rain(ai=1,tier=1,kit:Move[]=['heavy','shift','breath']){
    if(!Number.isInteger(ai)||ai<0||ai>7||!Number.isInteger(tier)||tier<0||tier>4)return
    if(tier===3&&(kit.length!==3||new Set(kit).size!==3||!kit.every(m=>['heavy','shift','breath','heal','skill','art','pet','relic'].includes(m))))return
    const run=this.save.run
    if(!run||occupied(run)||!enoughTime(run,1))return
    this.mutateRun(r=>{
      advanceSeason(r)
      startCombat(r,practice(r,ai,tier))
      const b=init(r.activeCombat!,r.rngState,ai,tier)
      if(tier===3){b.kit=kit.slice();b.round=1}
      if(tier===4)r.activeCombat!.log[0]='“Đưa hai đứa nhỏ lên đò trước lúc dây đứt!”'
    },{tab:'journal'})
  }
  combatAttack(useSkill=false,special=false,guard=false){
    this.fight(guard?'guard':special?'art':useSkill?'skill':'hit')
  }
  combatHeal(){this.fight('heal')}
  combatFlee(){this.fight('run')}
  fight(m:Move,late=false,turn=this.save.run?.activeCombat?.turn){
    const old=this.save.run?.activeCombat
    if(!old||old.finished||turn!==old.turn)return
    this.mutateRun(r=>{
      const c=r.activeCombat!
      if(!exchange(r,m,late))return
      if(c.finished==='flee')pushJournal(r,c.log[0],'info')
      if(c.finished==='lose')pushJournal(r,'Thất thủ trước '+c.enemy.name,'bad')
      if(c.finished==='win'){
        const bout=c.bout!
        if(c.enemy.id.startsWith('spar_rain_')){
          if(bout.tier===3&&bout.round!<8){c.rewardSummary='Qua vòng '+bout.round+' · nghỉ hồi 35% máu';return}
          const stamp='rain8_'+bout.tier+'_'+(bout.tier===3?'league':bout.ai)
          const gain=r.flags.includes(stamp)?0:[2,5,12,35,15][bout.tier]
          if(gain){r.flags.push(stamp);r.linhThach+=gain;experience(r,'spar_'+r.stage)}
          c.rewardSummary=gain?'Lần đầu vượt ải · +'+gain+' linh thạch':'Đã nhận thưởng lần đầu'
          pushJournal(r,c.enemy.onWinText+' '+c.rewardSummary,'good')
          return
        }
        if(!c.enemy.id.startsWith('spar_'))experience(r,'victory_'+r.stage);
        r.linhThach += c.enemy.rewardLinhThach;
        r.tuVi += c.enemy.rewardTuVi;
        const notes = [renderWords(words.t038, c.enemy.rewardLinhThach), `+${c.enemy.rewardTuVi} Tu vi`];
        if (c.enemy.rewardItem) {
          addItem(r, c.enemy.rewardItem, 1);
          notes.push(renderWords(words.t039, ITEMS[c.enemy.rewardItem]?.name ?? c.enemy.rewardItem));
        }
        if (c.enemy.rewardRep) {
          for (const [f, v] of Object.entries(c.enemy.rewardRep) as Array<['chinh' | 'ma' | 'giang_ho', number]>) {
            r.rep[f] = Math.max(0, Math.min(100, r.rep[f] + v));
          }
        }
        if (c.enemy.onWinFlags) {
          for (const f of c.enemy.onWinFlags) if (!r.flags.includes(f)) r.flags.push(f);
        }
        c.rewardSummary = notes.join(' · ');
        pushJournal(r, c.enemy.onWinText ?? renderWords(words.t040, c.enemy.name), 'good');
        return;
      }

    })
  }

  closeCombat(): void {
    this.sfx('click');
    this.mutateRun((r) => {
      const c = r.activeCombat;
      if (!c?.finished) return;
      if(c.finished==='win'&&c.bout?.tier===3&&(c.bout.round??8)<8){
        const ai=(c.bout.ai+1)%8
        r.hp=Math.min(r.hpMax,r.hp+Math.ceil(r.hpMax*.35))
        r.spirit=Math.min(r.spiritMax,r.spirit+12)
        startCombat(r,practice(r,ai,3))
        const b=init(r.activeCombat!,r.rngState,ai,3)
        b.round=c.bout.round!+1;b.kit=c.bout.kit
        return
      }
      r.activeCombat = null;
      if (c.finished === 'lose' && c.enemy.onLoseDie) {
        finishRunInPlace(r, c.enemy.onLoseDie);
      }
    });
  }

  // ── Bag & Equipment ──
  useItem(defId: string): void {
    if(this.save.run?.activeCombat)return;
    const def = ITEMS[defId];
    if (!def) return;
    this.sfx('pop');
    this.mutateRun((r) => {
      const entry = r.inventory.find((i) => i.defId === defId);
      if (!entry) return;
      if (def.kind === 'weapon') {
        r.equipped.weapon = r.equipped.weapon === defId ? null : defId;
        this.toast(`${r.equipped.weapon ? words.t049 : words.t050}: ${def.name}`);
      } else if (def.kind === 'armor') {
        r.equipped.armor = r.equipped.armor === defId ? null : defId;
        this.toast(`${r.equipped.armor ? words.t051 : words.t052}: ${def.name}`);
      } else if (def.kind === 'accessory') {
        if (r.equipped.acc1 === defId) r.equipped.acc1 = null;
        else if (r.equipped.acc2 === defId) r.equipped.acc2 = null;
        else if (!r.equipped.acc1) r.equipped.acc1 = defId;
        else r.equipped.acc2 = defId;
        this.toast(renderWords(words.t053, def.name));
      } else if (def.kind === 'pill' || def.rerollToken) {
        if(r.activeCombat){
          if(r.activeCombat.healed||r.activeCombat.finished||!def.healHp)return;
          r.activeCombat.healed=true;
        }
        removeItem(r, defId, 1);
        const d = computeDerived(r);
        if (def.healHp) r.hp = Math.min(d.hpMax, r.hp + def.healHp);
        if (def.healSpirit) r.spirit = Math.min(d.spiritMax, r.spirit + def.healSpirit);
        if (def.tuVi) r.tuVi += def.tuVi;
        if (def.lifespan) r.maxAge += def.lifespan;
        if (def.rerollToken) r.rerollTokens += def.rerollToken;
        if (r.activeCombat) r.activeCombat.log.unshift(renderWords(words.t054, def.name));
        pushJournal(r, renderWords(words.t055, def.name), 'good');
        this.toast(renderWords(words.t056, def.name));
      }
    });
  }

  buyItem(defId: string): void {
    const def = ITEMS[defId];
    if (!def || !def.price) return;
    const run = this.save.run;
    if (!run || run.linhThach < marketPrice(run,def.price)) {
      this.sfx('cancel');
      this.toast(words.t057, 'warn');
      return;
    }
    this.sfx('pop');
    this.mutateRun((r) => {
      r.linhThach -= marketPrice(r,def.price);
      addItem(r, defId, 1);
    });
    this.toast(renderWords(words.t058, def.name));
  }

  craftPill(recipe: 'hoang_long_dan' | 'kim_tuy_dan' | 'truc_co_dan'): void {
    const cost = recipe === 'truc_co_dan' ? 110 : 30;
    const run = this.save.run;
    if (!run || occupied(run)||daysLeft(run)<=3||run.linhThach < cost) {
      this.sfx('cancel');
      this.toast(words.t059, 'warn');
      return;
    }
    this.sfx('pop');
    this.mutateRun((r) => {
      r.linhThach -= cost;
      const roll = rollD20FromSeed(r.rngState);
      r.rngState = roll.nextSeed;
      const d = computeDerived(r);
      const ok = roll.die + rank(r,2) + Math.floor(d.stats.ngo_tinh * 0.5) >= (recipe === 'truc_co_dan' ? 12 : 8);
      if (ok) {
        addItem(r, recipe, 1);
        pushJournal(r, renderWords(words.t060, ITEMS[recipe].name, roll.die), 'good');
        this.toast(renderWords(words.t061, ITEMS[recipe].name), 'ok');
      } else {
        pushJournal(r, renderWords(words.t062, ITEMS[recipe].name, roll.die), 'bad');
        this.toast(words.t063, 'bad');
      }
      passDays(r,3);
    });
  }

  // ── Skills ──
  buySkill(skillId: string, useContribution = false): void {
    const sk = SKILLS.find((s) => s.id === skillId);
    const run = this.save.run;
    if (!sk || !run || run.learnedSkills.includes(skillId)) return;
    if (useContribution) {
      if (run.contribution < sk.priceContribution) {
        this.sfx('cancel');
        this.toast(words.t064, 'warn');
        return;
      }
    } else if (run.linhThach < sk.priceLinhThach) {
      this.sfx('cancel');
      this.toast(words.t065, 'warn');
      return;
    }
    this.sfx('pop');
    this.mutateRun((r) => {
      if (useContribution) r.contribution -= sk.priceContribution;
      else r.linhThach -= sk.priceLinhThach;
      r.learnedSkills.push(skillId);
      if (!r.activeSkillId) r.activeSkillId = skillId;
      pushJournal(r, renderWords(words.t066, sk.name), 'good');
    });
    this.toast(renderWords(words.t067, sk.name));
  }

  equipSkill(skillId: string): void {
    this.sfx('click');
    this.mutateRun((r) => {
      if (!r.learnedSkills.includes(skillId)) return;
      r.activeSkillId = r.activeSkillId === skillId ? null : skillId;
    });
  }

  // ── Artifacts ──
  craftArtifact(artId: string): void {
    const art = ARTIFACTS.find((a) => a.id === artId);
    const run = this.save.run;
    if (!art || !run || run.ownedArtifacts.includes(artId)) return;
    if (run.stage < art.reqStage) {
      this.sfx('cancel');
      this.toast(renderWords(words.t068, art.name), 'warn');
      return;
    }
    if (run.linhThach < art.recipeCost) {
      this.sfx('cancel');
      this.toast(words.t069, 'warn');
      return;
    }
    this.sfx('pop');
    this.mutateRun((r) => {
      r.linhThach -= art.recipeCost;
      r.ownedArtifacts.push(artId);
      r.equipped.artifact = artId;
      pushJournal(r, renderWords(words.t070, art.name), 'event');
    });
    this.toast(renderWords(words.t071, art.name));
  }

  equipArtifact(artId: string): void {
    this.sfx('click');
    this.mutateRun((r) => {
      if (!r.ownedArtifacts.includes(artId)) return;
      r.equipped.artifact = r.equipped.artifact === artId ? null : artId;
    });
  }

  // ── Pets ──
  adoptPet(petId: string): void {
    const pet = PETS.find((p) => p.id === petId);
    const run = this.save.run;
    if (!pet || !run || run.ownedPets.includes(petId)) return;
    if (run.linhThach < pet.price) {
      this.sfx('cancel');
      this.toast(words.t072, 'warn');
      return;
    }
    this.sfx('pop');
    this.mutateRun((r) => {
      r.linhThach -= pet.price;
      r.ownedPets.push(petId);
      r.activePetId = petId;
      pushJournal(r, renderWords(words.t073, pet.name), 'good');
    });
    this.toast(renderWords(words.t074, pet.name));
  }

  setActivePet(petId: string): void {
    this.sfx('click');
    this.mutateRun((r) => {
      if (!r.ownedPets.includes(petId)) return;
      r.activePetId = r.activePetId === petId ? null : petId;
    });
  }

  // ── Sects ──
  relation(d:Deed):void {
    this.mutateRun(r=>{
      const action=act(r,d);
      if(!action)return;
      if(d.kind==='claim'||d.kind==='donate')pulse('gift');
      advanceSeason(r,action.time);
      pushJournal(r,action.message,'event');
      this.toast(action.message.split(' · ')[0],'ok');
    });
  }

  joinSect(sectId: string): void {
    const sect = SECTS.find((s) => s.id === sectId);
    const run = this.save.run;
    if (!sect || !run || occupied(run) || run.sectId) return;
    if (run.rep[sect.faction] < sect.minRep) {
      this.sfx('cancel');
      this.toast(renderWords(words.t075, sect.minRep), 'warn');
      return;
    }
    this.sfx('pop');
    this.mutateRun((r) => {
      r.sectId = sectId;
      pushJournal(r, renderWords(words.t076, sect.name), 'event');
    });
    this.toast(renderWords(words.t077, sect.name));
  }

  leaveSect(): void {
    this.sfx('click');
    this.mutateRun((r) => {
      if (!r.sectId||occupied(r)) return;
      const old = SECTS.find((s) => s.id === r.sectId);
      r.sectId = null;
      pushJournal(r, renderWords(words.t078, old?.name ?? 'tông môn'), 'info');
    });
  }

  doSectTask(): void {
    this.sfx('click');
    this.mutateRun((r) => {
      if (!r.sectId||occupied(r)||!enoughTime(r,1)) return;
      const sect = SECTS.find((s) => s.id === r.sectId);
      if (!sect) return;
      r.contribution += 20;
      r.linhThach += 35+sectRank(r)*5;
      r.rep[sect.faction] = Math.min(100, r.rep[sect.faction] + 4);
      advanceSeason(r, 1);
      pushJournal(r, renderWords(words.t079, sect.name,35+sectRank(r)*5), 'good');
    });
    this.toast(words.t080);
  }

  atlasChoice(id:string,side:0|1,round:number):void {
    this.mutateRun(r=>{
      const c=challenge(r,side);
      if(!c.enabled || round!==(occurrence(r).progress?2:1))return;
      const {die,nextSeed}=rollD20FromSeed(r.rngState);
      const {statMod,bonus}=getCheckMod(r,c.stat);
      const log=settleChallenge(r,id,side,die,statMod+bonus);
      if(!log)return;
      if(round===2)experience(r,'gather_'+r.stage);
      r.rngState=nextSeed;
      advanceSeason(r,1);
      pushJournal(r,log,'event');
      this.toast(log);
    });
  }

  localWork():void {
    this.mutateRun(r=>{
      if(occupied(r)||!enoughTime(r,1))return;
      const {job,pay}=employment(r);
      r.linhThach+=pay;
      advanceSeason(r,1);
      pushJournal(r,renderWords(worldText.workLog,place(r.locationId).name,job,pay),'good');
    });
  }

  expedition(op:Order,id=''){
    const current=this.save.run
    if(!current||occupied(current))return
    this.mutateRun(r=>{
      const roll=rollD20FromSeed(r.rngState)
      const time=expeditionAction(r,op,id,roll.die)
      if(time==null){this.toast('Chưa đủ tài nguyên hoặc thời gian','warn');return}
      if(op==='trial')r.rngState=roll.nextSeed
      advanceSeason(r,time)
      pushJournal(r,r.journey!.message!,'event')
    })
  }
  calendar(kind:Task){
    this.mutateRun(r=>{if(task(r,kind))this.sfx('pop')})
  }
  private persistBook(r:PlayerRun){
    const save={...this.save,run:r}
    try{
      const disk=JSON.parse(saveStorage().getItem(SAVE_KEY)??'null')?.run
      if(disk&&(disk.incarnation!==r.incarnation||JSON.stringify(disk.books)!==JSON.stringify(this.save.run?.books)||JSON.stringify(disk.journey?.claims)!==JSON.stringify(this.save.run?.journey?.claims)))return false
      saveStorage().setItem(SAVE_KEY,JSON.stringify(save))
    }catch{return false}
    this.commit(save,undefined,false)
    return true
  }
  localScene(q:Route,l:Life,prev?:Life){
    const r=structuredClone(this.save.run)
    return !!r&&saveLocal(r,q,l,prev)&&this.persistBook(r)
  }
  pinScene(id:string){
    this.mutateRun(r=>{
      if(!r.books?.[id]||r.books[id].world?.done)return
      const p=r.pins??=[]
      if(p.includes(id))r.pins=p.filter(k=>k!==id)
      else if(p.length<3)p.push(id)
    })
  }
  writeBook(arc:string,l:Life,prev?:Life){
    const r=structuredClone(this.save.run)
    return !!r&&recordLife(r,arc,l,prev)&&this.persistBook(r)
  }
  claimStory(owner:string,arc:string,title:string,count:number,session:string,end:string){
    const run=this.save.run
    if(!run||!owner||run.incarnation!==owner||occupied(run)||run.journey?.claims.includes(arc))return
    const book=run.books?.[arc]
    if(!book||book.session!==session||book.id!==end)return
    const r=structuredClone(run)
    {
      const j=r.journey??=empty()
      j.claims.push(arc)
      r.linhThach+=5+count
      r.tuVi+=10*count
      r.rep.giang_ho+=count
      pushJournal(r,'Kỳ truyện · '+title+' · '+count+' tiểu kết','good')
      if(this.persistBook(r))this.sfx('pop')
      else this.toast('Chưa lưu được di sản. Hãy tải lại.','warn')
    }
  }
  travelTo(locationId:string,mode:Passage='fly'):void {
    const run=this.save.run;
    if(!run||occupied(run))return;
    const trip=itinerary(run,locationId,mode);
    if(!trip||!enoughTime(run,trip.seasons)||run.linhThach<trip.cost)return;
    this.sfx('pop');
    this.mutateRun(r=>{
      r.linhThach-=trip.cost;
      if(r.journey)delete r.journey.town
      r.locationId=locationId;
      pulse('journey',place(locationId).name);
      r.visitedLocations=[...new Set([...r.visitedLocations,...trip.ids])];
      const d=computeDerived(r);
      const gain=mode==='fly'?Math.round((18+r.thienTuPct*.4)*(1+d.tuViRatePct/100)):0;
      r.tuVi+=gain;
      advanceSeason(r,trip.seasons);
      pushRumor(r);
      pushJournal(r,renderWords(worldText.trip,worldText[mode],place(locationId).name,trip.seasons,gain),'event');
    },{tab:'world',subMode:'menu'});
    this.toast(renderWords(words.t084,place(locationId).name));
  }
}

export const tuTienStore = new TuTienStoreManager();

export function useTuTienStore(): TuTienSnapshot & { store: TuTienStoreManager } {
  const snap = useSyncExternalStore(
    tuTienStore.subscribe,
    tuTienStore.getSnapshot,
    tuTienStore.getSnapshot,
  );
  return { ...snap, store: tuTienStore };
}