import {Presentation} from './components/tuTien/Presentation';
import {ContentOptions} from './components/tuTien/ContentSettings';
import words from '../public/story/text/App.json';
import {NavGlyph,Roadmap} from './components/tuTien/Roadmap';
import { powers } from './tuTien/lineage';
import { useEffect, useState } from 'react';
import { Lineage } from './components/tuTien/Lineage';
import './styles/khoi.css';
import {Profile} from './components/tuTien/FirstJourney';
import { soundEngine } from './audio/soundEngine';
import { CreateScreen } from './components/tuTien/CreateScreen';
import { JournalView } from './components/tuTien/JournalView';
import { ArchiveScreen, EndingScreen, ReincarnationScreen } from './components/tuTien/MetaScreens';
import {
  ArtifactsTab,
  BagTab,
  ReputationTab,
  SectTab,
  SkillsTab,
  WorldTab,
} from './components/tuTien/SubTabs';
import { TitleScreen } from './components/tuTien/TitleScreen';
import { computeDerived, getRealmLabel } from './tuTien/engine';
import { useTuTienStore } from './tuTien/store';
import {
  CULTIVATION_PATHS,
  SIX_STAT_KEYS,
  SIX_STAT_SHORT,
  type BottomTabId,
} from './tuTien/types';

const NAV_ITEMS: Array<{ id: BottomTabId; label: string }> = [
  { id: 'journal', label: words.t001 },
  { id: 'bag', label: words.t002 },
  { id: 'skills', label: words.t003 },
  { id: 'artifacts', label: words.t004 },
  { id: 'sect', label: words.t005 },
  { id: 'reputation', label: words.t006 },
  { id: 'world', label: words.t007 },
];

export default function App() {
  const { save, ui, store } = useTuTienStore();
  const [visibleToast, setVisibleToast] = useState<{ text: string; tone: 'ok' | 'warn' | 'bad' } | null>(null);

  useEffect(() => {
    if (ui.screen==='ending'||ui.screen==='create') {setVisibleToast(null);return;}
    if (!ui.toast) return;
    setVisibleToast({ text: ui.toast.text, tone: ui.toast.tone });
    const t = window.setTimeout(() => setVisibleToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [ui.toast?.ts,ui.screen]);

  const run = save.run;
  const encounter=!!(run?.activeEvent||run?.activeCombat);
  useEffect(()=>{if(encounter)setVisibleToast(null)},[encounter]);
  const power = run && powers[run.stage];
  const derived = run ? computeDerived(run) : null;

  return (
    <div
      className="tm-shell"
      onPointerDown={() => soundEngine.unlock()}
      onKeyDown={() => soundEngine.unlock()}
    >
      <Presentation ui={ui} run={run} muted={save.muted}/>
      {ui.screen === 'title' && (
        <TitleScreen
          meta={save.meta}
          hasActiveRun={Boolean(run && !run.ending)}
          resume={run?run.name+' · '+getRealmLabel(run.stage,run.subLayer):undefined}
          muted={save.muted}
          onContinue={() => store.setScreen('play')}
          onStartCreate={() => store.setScreen('create')}
          onOpenArchive={() => store.setScreen('archive')}
          onOpenReincarnation={() => store.setScreen('reincarnation')}
          onToggleMute={() => store.toggleMute()}
        />
      )}

      {ui.screen === 'archive' && (
        <ArchiveScreen meta={save.meta} onBack={() => store.setScreen('title')} />
      )}

      {ui.screen === 'reincarnation' && (
        <ReincarnationScreen
          meta={save.meta}
          onUnlockBackground={(id) => store.unlockBackground(id)}
          onUnlockTalent={(id) => store.unlockTalent(id)}
          onBack={() => store.setScreen('title')}
        />
      )}

      {ui.screen === 'create' && (
        <CreateScreen
          meta={save.meta}
          onBack={() => store.setScreen('title')}
          onUnlockBackground={(id) => store.unlockBackground(id)}
          onUnlockTalent={(id) => store.unlockTalent(id)}
          onConfirm={(params) => store.startNewRun(params)}
        />
      )}

      {ui.screen === 'ending' && run && (
        <EndingScreen
          run={run}
          meta={save.meta}
          onReincarnate={() => store.reincarnate()}
          onTitle={() => store.setScreen('title')}
        />
      )}

      {ui.screen === 'play' && run && derived && (
        <>
          <header className="tm-hud" data-testid="top-hud">
            <div className="portrait"><img src={'/assets/player/combat_'+(run.gender==='male'?'1001':'2001')+'.webp'} alt=""/>
            <div><small>{run.locationId==='linh_gioi'?words.t008:words.t009} {words.t010} {run.year}</small>
            <strong>{run.name}</strong><span>{getRealmLabel(run.stage,run.subLayer)}</span></div></div>
            <div className="tm-hud-top">
              <div className="tm-hud-name">
                <b>{run.name}</b>
                <span className="tm-realm-pill">{getRealmLabel(run.stage, run.subLayer)}</span>
              </div>
              <div className="tm-hud-res">
                <span title={words.t011}>💎 {run.linhThach}</span>
                <span title={words.t012}>🎲 {run.rerollTokens}</span>
                <ContentOptions compact/>
                <button type="button" className="tm-icon-btn" onClick={() => store.toggleMute()} title={words.t013}>
                  {save.muted ? '🔇' : '🔊'}
                </button>
                <button type="button" className="tm-icon-btn" onClick={() => store.setScreen('title')} title={words.t014}>
                  ☰
                </button>
              </div>
            </div>

            {run.root && <small style={{color:'var(--tm-jade-soft)'}}>{run.root.name} {words.t015} {run.root.rate>=0?"+":""}{run.root.rate}%</small>}
            <Profile run={run}/>
            <div className="tm-bars">
              {run.flags.includes('injured_meridians') && <small>{words.t016}</small>}
              <div className="tm-bar-row">
                <span>{words.t017}</span>
                <div className="tm-bar-track tm-bar-hp">
                  <i style={{ width: `${Math.min(100, (run.hp / run.hpMax) * 100)}%` }} />
                </div>
                <span style={{ textAlign: 'right' }}>{run.hp}/{run.hpMax}</span>
              </div>
              <div className="tm-bar-row">
                <span>{words.t018}</span>
                <div className="tm-bar-track tm-bar-sp">
                  <i style={{ width: `${Math.min(100, (run.spirit / run.spiritMax) * 100)}%` }} />
                </div>
                <span style={{ textAlign: 'right' }}>{run.spirit}/{run.spiritMax}</span>
              </div>
              <div className="tm-bar-row">
                <span>{words.t019}</span>
                <div className="tm-bar-track tm-bar-tv">
                  <i style={{ width: `${Math.min(100, (run.tuVi / run.tuViMax) * 100)}%` }} />
                </div>
                <span style={{ textAlign: 'right' }}>{run.tuVi}/{run.tuViMax}</span>
              </div>
            </div>

            <div className="tm-stat-strip">
              {SIX_STAT_KEYS.map((k) => (
                <div key={k}>
                  {SIX_STAT_SHORT[k]}
                  <b>{derived.stats[k]}</b>
                </div>
              ))}
              <div>
                {words.t020}<b>{run.year}</b>
              </div>
            </div>

            {(() => {
              const pInfo = CULTIVATION_PATHS.find((c) => c.id === run.pathId) ?? CULTIVATION_PATHS[0];
              const gVal = run.gauges?.[pInfo.gauge] ?? 0;
              const tmVal = run.gauges?.tam_ma ?? 0;
              const qCount = run.queuedEvents?.length ?? 0;
              return (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.63rem', color: 'var(--tm-light-muted)', paddingTop: 3, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <span>
                    <b style={{ color: 'var(--tm-gold)' }}>{run.pathId ? pInfo.name : words.t021}</b>{run.pathId && <> · {pInfo.gaugeName}: <b style={{ color: gVal >= 80 ? '#f07167' : 'var(--tm-jade-soft)' }}>{gVal}/100</b></>}
                  </span>
                  <span>
                    {words.t022} <b style={{ color: tmVal >= 75 ? '#f07167' : 'var(--tm-light-text)' }}>{tmVal}</b>
                    {qCount > 0 && <> {words.t023} <b style={{ color: 'var(--tm-gold-bright)' }}>{qCount}</b></>}
        
                  </span>
                </div>
              );
            })()}
            <Roadmap run={run}/>
            {power && !run.activeEvent && !run.activeCombat &&
              <details className="realm-action">
                <summary>{power.name} {words.t025}</summary>
                {power.effect} {words.t026} {power.cost} {words.t027}
                {run.flags.includes('power_'+run.stage+'_'+run.subLayer) ? <div>{words.t028}</div> :
                <button className="tm-btn" disabled={run.spirit<power.cost || (run.stage===2 && run.hp>=run.hpMax)}
                  onClick={()=>store.realmPower(run.stage)}>{run.stage===2 && run.hp>=run.hpMax ? words.t029 : words.t030}</button>}
              </details>}
          </header>

          <main className="tm-body">
            {ui.tab === 'journal' && !run.activeEvent && !run.activeCombat && run.stage >= 2 && (run.pathId || ui.loadedPackEvents!==0) &&
              <Lineage key={[run.pathId,run.stage,run.subLayer,run.year,run.rngState].join('-')} run={run} choose={(id,choice) => store.chooseLineage(id,choice)} practice={v => store.practice(v)} pursue={()=>store.pursueDao()} perform={()=>store.performArt()} />}
            {ui.tab === 'journal' && (
              <JournalView
                run={run}
                subMode={ui.subMode}
                onSetSubMode={(m) => store.setSubMode(m)}
                store={store}
              />
            )}
            {ui.tab === 'bag' && <BagTab run={run} store={store} />}
            {ui.tab === 'skills' && <SkillsTab run={run} store={store} />}
            {ui.tab === 'artifacts' && <ArtifactsTab run={run} store={store} />}
            {ui.tab === 'sect' && <SectTab run={run} store={store} />}
            {ui.tab === 'reputation' && <ReputationTab run={run} />}
            {ui.tab === 'world' && <WorldTab run={run} store={store} />}
          </main>

          <nav className="tm-bottom-nav" aria-label={words.t031}>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-${item.id}`}
                className={`tm-nav-item${ui.tab === item.id ? ' active' : ''}`}
                onClick={() => store.setTab(item.id)}
              >
                <NavGlyph id={item.id}/>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </>
      )}

      {visibleToast && ui.screen!=='ending' && (
        <div className={`tm-toast ${visibleToast.tone}`}>{visibleToast.text}</div>
      )}
    </div>
  );
}
