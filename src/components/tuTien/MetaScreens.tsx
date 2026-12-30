import {Afterlife} from './Kin';
import words from '../../../public/story/text/MetaScreens.json';
import {afterword} from '../../tuTien/dao';
import { BACKGROUNDS, ENDINGS, REALM_NAMES, TALENTS } from '../../tuTien/data';
import { getRealmLabel } from '../../tuTien/engine';
import type { MetaProgress, PlayerRun } from '../../tuTien/types';

export function EndingScreen({
  run,
  meta,
  onReincarnate,
  onTitle,
}: {
  run: PlayerRun;
  meta: MetaProgress;
  onReincarnate: () => void;
  onTitle: () => void;
}) {
  const def = ENDINGS.find((e) => e.id === run.ending?.endingId);
  return (
    <div className="tm-body" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', paddingBottom: 24 }}>
      <div className="tm-paper" data-testid="screen-ending">
        <div style={{ textAlign: 'center' }}>
          <span className="tm-seal-solid">{words.t001}</span>
          <h2 className="tm-paper-title" style={{ marginTop: 10 }}>{def?.title ?? words.t002}</h2>
          <div style={{ fontSize: '0.78rem', color: 'var(--tm-ink-muted)', marginBottom: 8 }}>
            {def?.subtitle} · {run.name} · {run.age} {words.t003} {getRealmLabel(run.stage, run.subLayer)}
          </div>
          <div className="tm-brush-rule" />
          <p className="tm-event-text">{def?.text}</p>
          <Afterlife r={run}/>
          {afterword(run) && <blockquote><b>{words.t004}</b><p>{afterword(run)}</p></blockquote>}
          <div className="tm-outcome-card crit" style={{ textAlign: 'center' }}>
            <b>{words.t005}{run.ending?.legacyGain ?? 0}</b>
            {run.ending?.isNew && <div style={{ fontSize: '0.78rem', color: '#7b4c0d', marginTop: 2 }}>{words.t006}</div>}
            <div style={{ fontSize: '0.74rem', marginTop: 4 }}>{words.t007} <b>{meta.legacy}</b></div>
          </div>
          {def?.gate && (
            <div style={{ fontSize: '0.76rem', color: '#1f4c3f', fontWeight: 700, marginBottom: 10 }}>
              {words.t008} {def.gate === 'nghich' ? words.t009 : words.t010}!
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            <button type="button" className="tm-cta-btn tm-cta-cinnabar" onClick={onReincarnate}>
              {words.t011}
            </button>
            <button type="button" className="tm-btn" style={{ color: '#2b2219', background: 'rgba(255,250,240,0.65)' }} onClick={onTitle}>
              {words.t012}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ArchiveScreen({
  meta,
  onBack,
}: {
  meta: MetaProgress;
  onBack: () => void;
}) {
  return (
    <div className="tm-create">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, color: 'var(--tm-gold-bright)' }}>{words.t013}</h2>
        <button type="button" className="tm-btn" onClick={onBack}>{words.t014}</button>
      </div>
      <div className="tm-dark-panel">
        <p>{words.t015} <b>{meta.endings.length}/{ENDINGS.length}</b> {words.t016} <b>{REALM_NAMES[meta.bestStage]}</b> {words.t017} <b>{meta.totalRuns}</b></p>
      </div>
      {ENDINGS.map((e) => {
        const got = meta.endings.includes(e.id);
        return (
          <div key={e.id} className={`tm-pick-card${got ? ' sel' : ' locked'}`}>
            <b>{got ? e.title : words.t018}</b>
            <p>{got ? e.text : words.t019}</p>
            <small>{e.subtitle}</small>
          </div>
        );
      })}
    </div>
  );
}

export function ReincarnationScreen({
  meta,
  onUnlockBackground,
  onUnlockTalent,
  onBack,
}: {
  meta: MetaProgress;
  onUnlockBackground: (id: string) => void;
  onUnlockTalent: (id: string) => void;
  onBack: () => void;
}) {
  return (
    <div className="tm-create">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, color: 'var(--tm-gold-bright)' }}>{words.t020}</h2>
        <button type="button" className="tm-btn" onClick={onBack}>{words.t021}</button>
      </div>
      <div className="tm-dark-panel">
        <h3>{words.t022} {meta.legacy}</h3>
        <p>{words.t023}</p>
      </div>
      <h4 style={{ margin: '4px 0', color: 'var(--tm-gold)' }}>{words.t024}</h4>
      {BACKGROUNDS.filter((b) => b.cost > 0).map((b) => {
        const owned = meta.unlockedBackgrounds.includes(b.id);
        return (
          <div key={b.id} className="tm-pick-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div><b>{b.name}</b><p>{b.desc}</p></div>
            {owned ? <small>{words.t025}</small> : (
              <button type="button" className="tm-btn tm-btn-gold" disabled={meta.legacy < b.cost} onClick={() => onUnlockBackground(b.id)}>
                {b.cost}
              </button>
            )}
          </div>
        );
      })}
      <h4 style={{ margin: '6px 0 4px', color: 'var(--tm-gold)' }}>{words.t026}</h4>
      {TALENTS.filter((t) => t.cost > 0).map((t) => {
        const owned = meta.unlockedTalents.includes(t.id);
        return (
          <div key={t.id} className="tm-pick-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div><b>{t.name}</b><p>{t.desc}</p></div>
            {owned ? <small>{words.t027}</small> : (
              <button type="button" className="tm-btn tm-btn-gold" disabled={meta.legacy < t.cost} onClick={() => onUnlockTalent(t.id)}>
                {t.cost}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
