import {Arts} from './Arts'
import {Ring,RainGate} from './Ring'
import {Leads} from './Leads'
import {dateOf,daysLeft} from '../../tuTien/heaven'
import {River} from './River';
import type {Stroke} from '../../tuTien/river';
import riverWords from '../../../public/story/text/River.json';
import {ArrayTrial} from './Duel';
import {Illustration} from './Illustration';
import {field} from '../../tuTien/duel';
import duelText from '../../../public/story/text/Duel.json';
import {Workshop} from './Workshop';
import type {Trade} from '../../tuTien/workshop';
import {renderWords} from '../../../src/words';
import words from '../../../public/story/text/JournalView.json';
import {NavGlyph} from './Roadmap';
import {forecast,retreat} from '../../tuTien/balance';
import {Crest} from './Crest';
import {sealOf,shadowNames} from '../../tuTien/shadow';
import type {Ritual} from '../../tuTien/ritual';
import {marketPrice,marketPct} from '../../tuTien/world';
import atlasText from '../../../public/story/text/WorldAtlas.json';
import {WorldNotice} from './WorldAtlas';
import {Flow} from './FirstJourney';
import { Trial } from './Trial';
import { REALM_MAX_SUB } from '../../tuTien/data';
import { useEffect, useState } from 'react';
import { ITEMS, PETS, QUALITY_COLOR } from '../../tuTien/data';
import {
  canBreakthrough,
  getEventById,
  getLocationById,
  getRealmLabel,
  getSuccessPct,
  reqMet,
} from '../../tuTien/engine';
import type { JournalSubMode, TuTienSnapshot } from '../../tuTien/store';
import { SIX_STAT_LABELS, type PlayerRun } from '../../tuTien/types';

interface JournalViewProps {
  run: PlayerRun;
  subMode: JournalSubMode;
  onSetSubMode: (mode: JournalSubMode) => void;
  store: {
    calendar:(kind:import('../../tuTien/heaven').Task)=>void;
    explore: () => void;
    challengeShadow:()=>void;
    blockShadow:()=>void;
    seclude: (seasons: number, picks?:number[]) => void;
    attemptBreakthrough: (ritual?:Ritual) => void;
    chooseEventOption: (idx: number) => void;
    rerollDice: () => void;
    confirmDiceOutcome: () => void;
    closeEventOutcome: () => void;
    job:(i:Trade,upgrade:boolean)=>void;
    spar:()=>void;
    ferry:(id:string,steps:Stroke[],oath:boolean)=>void;
    castSeal:(id:string,steps:number[])=>void;
    solveArray:(steps:number[])=>void;
    combatAttack: (useSkill?: boolean,special?:boolean,guard?:boolean) => void;
    combatHeal: () => void;
    combatFlee: () => void;
    closeCombat: () => void;
    craftPill: (recipe: 'hoang_long_dan' | 'kim_tuy_dan' | 'truc_co_dan') => void;
    buyItem: (id: string) => void;
    adoptPet: (id: string) => void;
    setActivePet: (id: string) => void;
    setTab: (tab: TuTienSnapshot['ui']['tab']) => void;
  };
}

export function JournalView({ run, subMode, onSetSubMode, store }: JournalViewProps) {
  const loc = getLocationById(run.locationId);
  const season = dateOf(run).split(' · Năm')[0];
  const leftDays=daysLeft(run)
  const wait=360-run.seasonIdx*90-(run.heaven?.day??0)
  const yearsLeft = Math.max(0, run.maxAge - run.age);
  const [spinKey, setSpinKey] = useState(0);

  useEffect(() => {
    if (run.activeEvent?.dice) {
      setSpinKey((k) => k + 1);
    }
  }, [run.activeEvent?.dice?.die, run.activeEvent?.dice?.rerollsUsed]);

  // ── Combat Mode inside Xuan Paper ──
  if(run.arts?.game)return <Arts r={run}/>
  if (run.activeCombat)return <Ring r={run}/>
  // ── Story Event Mode inside Xuan Paper ──
  if (run.activeEvent) {
    const ae = run.activeEvent;
    const ev = getEventById(ae.eventId,run);
    if (!ev) return null;
    const typeLabel: Record<string, string> = {
      one_off: words.t027,
      chain: words.t028,
      threshold: words.t029,
      milestone: words.t030,
      hidden: words.t031,
      variant: words.t032,
    };

    return (
      <div className="tm-paper" data-testid="event-card">
        <div className="tm-paper-head">
          <div className="tm-paper-meta">
            <span>◆ {ev.eventType ? typeLabel[ev.eventType] ?? ev.eventType : ev.arc === 'main' ? words.t033 : words.t034}</span>
            <span>{words.t035} {run.year} {words.t036} {season}</span>
          </div>
          <span className="tm-seal">{loc.region}</span>
        </div>

        {ev.id.startsWith('dao_') && <div className="story-banner"><Crest path={run.pathId}/><span>{words.t037} {Number(ev.id.slice(-1))+1}<strong>{ev.title}</strong></span></div>}
        {!ev.id.startsWith('dao_')&&<h2 className="tm-paper-title">{ev.title}</h2>}
        <div className="tm-brush-rule" />

        {ev.npcName && (
          <div className="tm-event-npc">
            {ev.npcImg && <img src={ev.npcImg} alt={ev.npcName} />}
            <div>
              <b style={{ fontSize: '0.88rem', color: '#2e2217' }}>{ev.npcName}</b>
              <div style={{ fontSize: '0.72rem', color: 'var(--tm-ink-muted)' }}>{words.t038}</div>
            </div>
          </div>
        )}

        <div className="story-view" data-season={run.seasonIdx} aria-hidden="true"/>
        <p className="tm-event-text">{ev.text}</p>

        {/* d20 Roll Result & Reroll Prompt */}
        {ae.dice && !ae.outcomeText && (
          <div className="tm-dice-box" data-testid="dice-panel">
            <div style={{ fontSize: '0.72rem', color: 'var(--tm-gold)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              {words.t039} {SIX_STAT_LABELS[ae.dice.stat]} {words.t040} {ae.dice.dc})
            </div>
            <div
              key={spinKey}
              className={`tm-dice-die rolling${ae.dice.isCrit ? ' crit' : ae.dice.isFumble ? ' fumble' : ''}`}
            >
              {ae.dice.die}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--tm-light-muted)' }}>
              {words.t041}{ae.dice.die}) + {SIX_STAT_LABELS[ae.dice.stat]} ({ae.dice.statMod})
              {ae.dice.bonus > 0 ? ` + Buff (${ae.dice.bonus})` : ''} ={' '}
              <b style={{ color: 'var(--tm-gold-bright)', fontSize: '0.96rem' }}>{ae.dice.total}</b>
            </div>
            <div
              style={{
                marginTop: 6,
                fontWeight: 700,
                fontSize: '0.96rem',
                color: ae.dice.isCrit
                  ? '#f2d06b'
                  : ae.dice.isFumble
                    ? '#f07167'
                    : ae.dice.passed
                      ? '#87ccb1'
                      : '#e3908b',
              }}
            >
              {ae.dice.isCrit
                ? words.t042
                : ae.dice.isFumble
                  ? words.t043
                  : ae.dice.passed
                    ? words.t044
                    : words.t045}
            </div>
            <div className="tm-grid-2" style={{ marginTop: 12 }}>
              <button
                type="button"
                className="tm-btn tm-btn-gold"
                disabled={run.rerollTokens <= 0}
                onClick={() => store.rerollDice()}
              >
                {words.t046}{run.rerollTokens} {words.t047}
              </button>
              <button
                type="button"
                className="tm-btn tm-btn-jade"
                data-testid="btn-dice-confirm"
                onClick={() => store.confirmDiceOutcome()}
              >
                {words.t048}
              </button>
            </div>
          </div>
        )}

        {/* Outcome text */}
        {ae.outcomeText && (
          <div>
            <div className={`tm-outcome-card ${ae.outcomeTone}`}>
              <p style={{ margin: 0 }}>{ae.outcomeText}</p>
              {ae.outcomeEffects.length > 0 && (
                <div className="tm-fx-chips">
                  {ae.outcomeEffects.map((fx, i) => (
                    <span key={i} className="tm-fx-chip">{fx}</span>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              className="tm-cta-btn tm-cta-cinnabar"
              data-testid="btn-event-close"
              onClick={() => store.closeEventOutcome()}
            >
              {ae.triggerCombat ? words.t049 : ae.dieEndingId ? words.t050 : words.t051}
            </button>
          </div>
        )}

        {/* Choices */}
        {!ae.dice && !ae.outcomeText && (
          <div>
            {ev.choices.map((c, idx) => {
              const unmet = c.req?.filter((r) => !reqMet(run, r)) ?? [];
              const pct = c.check ? getSuccessPct(run, c.check.stat, c.check.dc) : null;
              return (
                <button
                  key={idx}
                  type="button"
                  className="tm-choice-btn"
                  data-testid={`event-choice-${idx}`}
                  disabled={unmet.length > 0}
                  onClick={() => store.chooseEventOption(idx)}
                >
                  <div className="tm-choice-main">
                    <b>{c.text}</b>
                    {c.subText && <small>{c.subText}</small>}
                    {unmet.length > 0 && (
                      <small style={{ color: 'var(--tm-cinnabar)', fontWeight: 700 }}>
                        {words.t052} {unmet.map((u) => u.label ?? words.t053).join(', ')}
                      </small>
                    )}
                  </div>
                  {pct !== null && c.check && (
                    <span className="tm-d20-badge">
                      {words.t054} {pct}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ── Normal Journal Hub + Sub-menus (Tĩnh Thất, Chế Tác, Giang Hồ Sự, Linh Thú Viên) ──
  const readyBreak = canBreakthrough(run);
  const rest=retreat(run,1);
  const minor=forecast(run);

  return (
    <div className="tm-paper" data-testid="journal-hub">
      <div className="tm-paper-head">
        <div className="tm-paper-meta">
          <span>{words.t055}</span>
          <span>{words.t056} {run.year} {words.t057} {yearsLeft} {words.t058} {season}</span>
        </div>
        <span className="tm-seal">{loc.name}</span>
      </div>

      {subMode === 'menu' && (
        <>
          <WorldNotice run={run} open={()=>store.setTab('world')}/>
          <div className="ink-panorama"><small>{season} {words.t059} {run.year}</small><h2>{loc.name}</h2><span>{getRealmLabel(run.stage,run.subLayer)} · {run.tuVi}/{run.tuViMax} {words.t060}</span></div>
          <River r={run} land={(id,s,o)=>store.ferry(id,s,o)} seal={(id,s)=>store.castSeal(id,s)}/>
          <div className="tm-menu-list">
            <button type="button" className="tm-action-btn" data-testid="btn-explore" onClick={() => store.explore()}>
              <NavGlyph id="world"/><div>
                <b>{words.t061}</b>
                <small>{words.t062}</small>
              </div>
              <span className="tm-action-arrow">›</span>
            </button>

            <button type="button" className="tm-action-btn" data-testid="rest-entry" onClick={() => onSetSubMode('seclude')}>
              <NavGlyph id="skills"/><div>
                <b>{words.t063}</b>
                <small>{words.t064} {readyBreak ? '✦' : ''}</small>
              </div>
              <span className="tm-action-arrow">›</span>
            </button>

            <button type="button" className="tm-action-btn" data-testid="craft-entry" onClick={() => onSetSubMode('craft')}>
              <NavGlyph id="artifacts"/><div>
                <b>{words.t065}</b>
                <small>{words.t066}</small>
              </div>
              <span className="tm-action-arrow">›</span>
            </button>

            <button type="button" className="tm-action-btn" onClick={() => onSetSubMode('market')}>
              <NavGlyph id="bag"/><div>
                <b>{words.t067}</b>
                <small>{words.t068}</small>
              </div>
              <span className="tm-action-arrow">›</span>
            </button>

            {run.stage>=6 && <button className="tm-action-btn shadow" disabled={run.flags.includes(sealOf(run))} onClick={()=>store.challengeShadow()}>
              <NavGlyph id="reputation"/><div><b>{shadowNames[run.stage]}</b><small>{run.flags.includes(sealOf(run))?words.t069:words.t070}</small></div>
              <span className="tm-action-arrow">›</span></button>}
            <button type="button" className="tm-action-btn" onClick={() => onSetSubMode('pets')}>
              <NavGlyph id="sect"/><div>
                <b>{words.t071}</b>
                <small>
                  {run.activePetId
                    ? renderWords(words.t072, PETS.find((p) => p.id === run.activePetId)?.name ?? '')
                    : words.t073}
                </small>
              </div>
              <span className="tm-action-arrow">›</span>
            </button>
          </div>
          <Arts r={run}/><RainGate/><Leads r={run}/>
          {run.rumors.length > 0 && (
            <div className="tm-rumor-box">
              <h4>{words.t074}</h4>
              <ul>
                {run.rumors.slice(0, 3).map((r) => (
                  <li key={r.id}>{r.icon} {r.text}</li>
                ))}
              </ul>
            </div>
          )}

        </>
      )}

      {subMode === 'seclude' && (
        <>
          <h2 className="tm-paper-title">{words.t075}</h2>
          <p className="tm-paper-hint">{dateOf(run)} · {run.age} / {run.maxAge} tuổi</p>
          <div className="tm-menu-list">
            <button className="tm-action-btn" disabled={leftDays<=30} onClick={()=>store.calendar('month')}><div><b>Tĩnh tọa · 30 ngày</b><small>+{5*run.stage} tu vi</small></div></button>
            {wait>0&&<button className="tm-action-btn" disabled={leftDays<=wait} onClick={()=>store.calendar('interlude')}><div><b>Đợi đến Giao Thời · {wait} ngày</b><small>Năm ngày cuối năm, trước khi sang xuân</small></div></button>}
            {[5,20].map(y=><button key={y} className="tm-action-btn" disabled={yearsLeft<=y} onClick={()=>{if(confirm('Tuổi tăng '+y+' năm. Mùa vụ và chiến sự vẫn tiếp diễn. Bế quan?'))store.seclude(y*4)}}><div><b>Bế quan {y} năm</b><small>Tuổi khi xuất quan · {run.age+y} · +{retreat(run,y*4).gain} tu vi</small></div></button>)}
          </div>
          {run.heaven?.news[0]&&<p className="tm-paper-hint" role="status">{run.heaven.news[0]}</p>}
          {run.river?.gift==='lotus'&&<small>{riverWords.lotus} · {riverWords.lotusHint}</small>}
          <Arts r={run}/><ArrayTrial key={run.stage+'-'+run.rngState} r={run} submit={steps=>store.solveArray(steps)}/>
          {rest.gain>0 && run.tuVi<run.tuViMax && <Flow key={run.year+'-'+run.seasonIdx} run={run} submit={p=>store.seclude(1,p)}/>}
          <div className="tm-brush-rule" />
          <p className="tm-paper-hint">
            {yearsLeft<=10 && <strong>{words.t076} </strong>}{words.t077} {run.thienTuPct}{words.t078} <b>{run.tuVi}/{run.tuViMax}</b>
          </p>
          <div className="tm-menu-list">
            <button type="button" className="tm-action-btn" disabled={Math.floor((run.seasonIdx+1)/4)>=yearsLeft} onClick={() => store.seclude(1)}>
              <div>
                <b>{words.t079}</b>
                <small>+{rest.gain} {words.t080}</small>
              </div>
              <span className="tm-action-arrow">›</span>
            </button>
            <button type="button" className="tm-action-btn" disabled={yearsLeft<=1} onClick={() => store.seclude(4)}>
              <div>
                <b>{words.t081}</b>
                <small>+{retreat(run,4).gain} {words.t082}</small>
              </div>
              <span className="tm-action-arrow">›</span>
            </button>
            {run.stage>=5 && <button className="tm-action-btn" disabled={yearsLeft<=10} onClick={()=>store.seclude(40)}>{words.t083}{retreat(run,40).gain} {words.t084}</button>}
            {run.stage>=6 && rest.needed>0 && <button className="tm-action-btn" disabled={Math.floor((run.seasonIdx+rest.needed)/4)>=yearsLeft} onClick={()=>store.seclude(rest.needed)}>
              <div><b>{words.t085} {rest.needed} {words.t086}</b><small>{words.t087} {run.age+Math.floor((run.seasonIdx+rest.needed)/4)} / {run.maxAge} {words.t088}</small></div>
            </button>}
              {readyBreak && run.subLayer >= REALM_MAX_SUB[run.stage] ?
              <Trial key={[run.rngState,run.stage,run.subLayer].join('-')} run={run} finish={score=>store.attemptBreakthrough(score)} /> :
              <button
              type="button"
              className="tm-action-btn"
              disabled={!readyBreak}
              onClick={() => store.attemptBreakthrough()}
              style={readyBreak ? { borderColor: 'var(--tm-cinnabar)', background: 'rgba(185,56,50,0.08)' } : undefined}
            >
              <div>
                <b>{words.t089}</b>
                <small>{readyBreak ? renderWords(words.t090, minor.win, minor.retry) : run.tuVi>=run.tuViMax&&field(run).blocked?duelText.blocked:words.t091}</small>
              </div>
              <span className="tm-action-arrow">›</span>
            </button>}
            <button type="button" className="tm-action-btn" onClick={() => onSetSubMode('menu')}>
              <div><b>{words.t092}</b></div>
            </button>
          </div>
        </>
      )}

      {subMode === 'craft' && (
        <>
          <p className="tm-paper-hint">{dateOf(run)} · {run.linhThach} linh thạch</p>
          <button className="tm-action-btn" disabled={leftDays<=2||run.heaven?.seeded!=null||run.linhThach<3} onClick={()=>store.calendar('plant')}><div><b>{run.heaven?.seeded!=null?'Vườn thuốc đã gieo':'Gieo hạt · 3 linh thạch · 2 ngày'}</b><small>Dược sư đổi một Hoàng Long Đan khi đến kỳ thu hoạch sau 90 ngày.</small></div></button>
          <Arts r={run}/><Workshop r={run} job={(i,u)=>store.job(i,u)} spar={()=>store.spar()}/>
          <h2 className="tm-paper-title">{words.t093}</h2>
          <div className="tm-brush-rule" />
          <div className="tm-menu-list">
            {([
              { id: 'kim_tuy_dan', cost: 30, note: words.t094 },
              { id: 'hoang_long_dan', cost: 30, note: '+55 Tu vi (DC 8)' },
              { id: 'truc_co_dan', cost: 110, note: words.t095 },
            ] as const).map((r) => (
              <button
                key={r.id}
                type="button"
                className="tm-action-btn"
                disabled={run.linhThach < r.cost||leftDays<=3}
                onClick={() => store.craftPill(r.id)}
              >
                <div>
                  <b>{words.t096} {ITEMS[r.id].name}</b>
                  <small>{r.note} {words.t097} {r.cost} {words.t098} · 3 ngày</small>
                </div>
                <span className="tm-action-arrow">›</span>
              </button>
            ))}
            <button type="button" className="tm-action-btn" onClick={() => store.setTab('artifacts')}>
              <div>
                <b>{words.t099}</b>
                <small>{words.t100}</small>
              </div>
              <span className="tm-action-arrow">›</span>
            </button>
            <button type="button" className="tm-action-btn" onClick={() => onSetSubMode('menu')}>
              <div><b>{words.t101}</b></div>
            </button>
          </div>
        </>
      )}

      {subMode === 'market' && (
        <>
          <h2 className="tm-paper-title">{words.t102} {loc.name}</h2>
          <p>{atlasText.discount} · {marketPct(run)}%</p>
          <div className="tm-brush-rule" />
          <div className="tm-paper-hint">{words.t103} <b>{run.linhThach}</b></div>
          <div className="tm-menu-list">
            {['thien_menh_phu', 'hoang_long_dan', 'kim_tuy_dan', 'truc_co_dan', 'dinh_nhan_dan', 'huyen_thiet_dao', 'noi_giap_ngan', 'ngoc_boi_an_than'].map((id) => {
              const item = ITEMS[id];
              return (
                <button
                  key={id}
                  type="button"
                  className="tm-action-btn"
                  disabled={run.linhThach < marketPrice(run,item.price)}
                  onClick={() => store.buyItem(id)}
                >
                  <div>
                    <b style={{ color: QUALITY_COLOR[item.quality] === '#b8b2a6' ? '#2c2016' : '#4a2b1c' }}>
                      <Illustration id={item.id} kind={item.kind}/>{item.name}
                    </b>
                    <small>{item.desc}</small>
                  </div>
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--tm-cinnabar)', whiteSpace: 'nowrap' }}>
                    {marketPrice(run,item.price)} 💎
                  </span>
                </button>
              );
            })}
            <button type="button" className="tm-action-btn" onClick={() => onSetSubMode('menu')}>
              <div><b>{words.t104}</b></div>
            </button>
          </div>
        </>
      )}

      {subMode === 'pets' && (
        <>
          <h2 className="tm-paper-title">{words.t105}</h2>
          <div className="tm-brush-rule" />
          <div className="tm-menu-list">
            {PETS.map((pet) => {
              const owned = run.ownedPets.includes(pet.id);
              const active = run.activePetId === pet.id;
              return (
                <button
                  key={pet.id}
                  type="button"
                  className="tm-action-btn"
                  disabled={!owned && run.linhThach < pet.price}
                  onClick={() => (owned ? store.setActivePet(pet.id) : store.adoptPet(pet.id))}
                >
                  <div>
                    <b>{pet.name} {active ? words.t106 : ''}</b>
                    <small>{pet.desc} (+{pet.atk} {words.t107}{pet.def} {words.t108}{pet.tuViPct}{words.t109}</small>
                  </div>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--tm-cinnabar)' }}>
                    {owned ? (active ? words.t110 : words.t111) : `${pet.price} 💎`}
                  </span>
                </button>
              );
            })}
            <button type="button" className="tm-action-btn" onClick={() => onSetSubMode('menu')}>
              <div><b>{words.t112}</b></div>
            </button>
          </div>
        </>
      )}

      <div className="tm-log-mini">
        <h4>{words.t113}</h4>
        <ul>
          {run.journal.slice(0, 6).map((j, i) => (
            <li key={i}>
              <b>{words.t114}{j.year} {j.season}]</b> {j.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}