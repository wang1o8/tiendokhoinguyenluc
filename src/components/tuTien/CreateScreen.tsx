import {LegacyChoice} from './Kin';
import {renderWords} from '../../../src/words';
import {Compass,Resonance} from './FirstJourney';
import w from '../../../public/story/text/FirstJourney.json';
import words from '../../../public/story/text/CreateScreen.json';
import {drawRoot} from '../../tuTien/lineage';
import { useState } from 'react';
import { BACKGROUNDS, QUALITY_COLOR, TALENTS } from '../../tuTien/data';
import { getThienTuTitle, randomDaoName, rollBaseStats, rollInitialStats } from '../../tuTien/engine';
import {

  SIX_STAT_KEYS,
  SIX_STAT_LABELS,
  type CultivationPathId,
  type Gender,
  type MetaProgress,
  type SixStatBlock,
} from '../../tuTien/types';
import { RadarChart } from './RadarChart';

interface CreateScreenProps {
  meta: MetaProgress;
  onBack: () => void;
  onUnlockBackground: (id: string) => void;
  onUnlockTalent: (id: string) => void;
  onConfirm: (params: {
    descendant?:boolean;
    name: string;
    gender: Gender;
    mode: 'custom' | 'fate';
    rootSeed?: number;
    pathId?: CultivationPathId;
    backgroundId: string;
    talentIds: string[];
    stats: SixStatBlock;
    thienTuPct: number;
  }) => void;
}

const STEP_LABELS = [words.t001, words.t002, words.t003, words.t004];

export function CreateScreen({
  meta,
  onBack,
  onUnlockBackground,
  onUnlockTalent,
  onConfirm,
}: CreateScreenProps) {
  const [descendant,choose]=useState(false);
  const [search,filter] = useState('');
  const [free,onlyFree] = useState(true);
  const [customSeed,newSeed] = useState(()=>Math.floor(Math.random()*1e9));

  const [step, setStep] = useState(0);
  const [name, setName] = useState(words.t005);
  const [gender, setGender] = useState<Gender>('male');
  const [mode, setMode] = useState<'custom' | 'fate'>('custom');

  const [customBg, setBgId] = useState('son_thon');
  const [customTalents, setTalentIds] = useState<string[]>(['can_than']);
  const [customBase,setBase]=useState(rollBaseStats);
  const [kept,keep]=useState<{base:SixStatBlock;rootSeed:number}|null>(null);
  const [fated,setFated]=useState<{bg:string;ids:string[];base:SixStatBlock;seed:number}|null>(null);
  const fate=mode==='fate'?fated:null;
  const bgId=fate?.bg??customBg, talentIds=fate?.ids??customTalents;
  const rootSeed=fate?.seed??customSeed, base=fate?.base??customBase;
  const root=drawRoot(rootSeed);
  const rolled=rollInitialStats(bgId,talentIds,base);
  const saved=kept && rollInitialStats(bgId,talentIds,kept.base);
  const [rerollsLeft, setRerollsLeft] = useState(5);

  const rerollStats = () => {
    if (rerollsLeft <= 0) return;
    setBase(rollBaseStats());
    newSeed(Math.floor(Math.random()*1e9));
    setRerollsLeft((n) => n - 1);
  };

  const handleToggleTalent = (id: string) => {
    setTalentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 2 ? [...prev, id] : prev,
    );
  };

  const catalog = step===1 ? BACKGROUNDS : TALENTS;
  const ownedIds = step===1 ? meta.unlockedBackgrounds : meta.unlockedTalents;
  const normalize=(str:string)=>str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
  const matches = (entry:{name:string;desc:string;id:string}) => (!free || ownedIds.includes(entry.id)) &&
    normalize(entry.name+' '+entry.desc).includes(normalize(search.trim()));
  const nextStep=(n:number)=>{filter('');onlyFree(true);setStep(n);window.scrollTo(0,0)};
  const handleNext = () => {
    if (step === 0 && mode === 'fate') {
      // Thuận Theo Thiên Ý: randomize everything once!
      const bgs = BACKGROUNDS.filter((b) => meta.unlockedBackgrounds.includes(b.id));
      const tals = TALENTS.filter((t) => meta.unlockedTalents.includes(t.id));
      const randBg = bgs[Math.floor(Math.random() * bgs.length)] ?? BACKGROUNDS[0];
      const shuffled = [...tals].sort(() => Math.random() - 0.5).slice(0, Math.min(2, tals.length));
      const fate=fated??{bg:randBg.id,ids:shuffled.map(t=>t.id),base:rollBaseStats(),seed:Math.floor(Math.random()*1e9)};
      setFated(fate);
      nextStep(3);
      return;
    }
    if (step < 3) nextStep(step + 1);
    else {
      onConfirm({
        descendant,
        name: name.trim() || words.t006,
        gender,
        mode,

        rootSeed,backgroundId: bgId,
        talentIds,
        stats: rolled.stats,
        thienTuPct: rolled.thienTuPct,
      });
    }
  };

  const thienTuInfo = getThienTuTitle(rolled.thienTuPct);

  return (
    <div className="tm-create" data-testid="screen-create" data-step={step}>
      <div className="create-caption" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '0.68rem', letterSpacing: '0.24em', color: 'var(--tm-light-muted)' }}>
          {words.t007}
        </div>
        <h2 style={{ margin: '2px 0 8px', color: 'var(--tm-gold-bright)', letterSpacing: '0.14em' }}>
          {words.t008}
        </h2>
      </div>

      <div className="tm-stepper">
        {STEP_LABELS.map((label, idx) => (
          <div key={label} className={`tm-step${idx === step ? ' active' : idx < step ? ' done' : ''}`}>
            <i>{idx < step ? '✓' : idx + 1}</i>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {step === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <LegacyChoice meta={meta} value={descendant} choose={choose}/>
          <div className="birth-art">
            <img
              src={gender === 'male' ? '/assets/player/combat_1001.webp' : '/assets/player/combat_2001.webp'}
              alt={words.t009}
              style={{
                width: 96,
                height: 96,
                objectFit: 'contain',
                borderRadius: '50%',
                border: '1.5px solid var(--tm-gold)',
                background: 'rgba(214,180,114,0.08)',
                padding: 4,
              }}
            />
          </div>

          <div className="tm-dark-panel">
            <h3>{words.t010}</h3>
            <div style={{ display: 'flex', gap: 6 }}>
              <input aria-label={words.t001}
                className="tm-input"
                value={name}
                maxLength={20}
                onChange={(e) => setName(e.target.value)}
                placeholder={words.t011}
              />
              <button type="button" className="tm-btn" onClick={() => setName(randomDaoName())}>
                {words.t012}
              </button>
            </div>
            <div className="tm-grid-2" style={{ marginTop: 8 }}>
              <button
                type="button"
                className={`tm-btn${gender === 'male' ? ' tm-btn-gold' : ''}`}
                onClick={() => setGender('male')}
              >
                {words.t013}
              </button>
              <button
                type="button"
                className={`tm-btn${gender === 'female' ? ' tm-btn-gold' : ''}`}
                onClick={() => setGender('female')}
              >
                {words.t014}
              </button>
            </div>
          </div>

          <div className="tm-dark-panel">
            <h3>{words.t015}</h3><p>{words.t016}</p></div><div className="tm-dark-panel"><h3>{words.t017}</h3>
            <div
              className={`tm-pick-card${mode === 'custom' ? ' sel' : ''}`}
              role="button" tabIndex={0} aria-pressed={mode==='custom'} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setMode('custom')}}} onClick={() => setMode('custom')}
            >
              <b>{words.t018}</b>
              <p>{words.t019}</p>
              <small>{words.t020}</small>
            </div>
            <div
              className={`tm-pick-card${mode === 'fate' ? ' sel' : ''}`}
              role="button" tabIndex={0} aria-pressed={mode==='fate'} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setMode('fate')}}} onClick={() => setMode('fate')}
            >
              <b>{words.t021}</b>
              <p>{words.t022}</p>
            </div>
          </div>
        </div>
      )}

      {(step===1||step===2) && <div className="catalog">
        <input className="tm-input" aria-label={words.t023} placeholder={words.t024} value={search} onChange={e=>filter(e.target.value)}/>
        <label><input type="checkbox" checked={free} onChange={e=>onlyFree(e.target.checked)}/> {words.t025}</label>
        <small>{catalog.filter(matches).length}/{catalog.length}</small>
        <div>{step===1?BACKGROUNDS.find(b=>b.id===bgId)?.name:talentIds.map(id=>TALENTS.find(t=>t.id===id)?.name).join(' • ')||words.t026}</div>
      </div>}
      {(step===1||step===2)&&catalog.filter(matches).length===0 && <div className="tm-dark-panel">{w.empty} <button className="tm-btn" onClick={()=>{filter('');onlyFree(false)}}>{w.show}</button></div>}
      {step===2 && talentIds.length===2 && <div className="pick-limit">{w.full} <button className="tm-btn" onClick={()=>setTalentIds([])}>{w.clear}</button></div>}
      {step === 1 && (
        <div>
          <div style={{ fontSize: '0.74rem', color: 'var(--tm-gold)', marginBottom: 8, textAlign: 'right' }}>
            {words.t027} <b>{meta.legacy}</b>
          </div>
          {BACKGROUNDS.filter(matches).map((b) => {
            const owned = meta.unlockedBackgrounds.includes(b.id);
            return (
              <div
                key={b.id} aria-pressed={owned?bgId===b.id:undefined} tabIndex={owned?0:-1} role={owned?"button":undefined} onKeyDown={e=>{if(owned&&(e.key==="Enter"||e.key===" ")){e.preventDefault();setBgId(b.id)}}}
                className={`tm-pick-card${bgId === b.id ? ' sel' : ''}${owned ? '' : ' locked'}`}
                onClick={() => owned && setBgId(b.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b>{b.name}</b>
                  {!owned && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-gold"
                      disabled={meta.legacy < b.cost}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnlockBackground(b.id);
                      }}
                    >
                      {words.t028}{b.cost})
                    </button>
                  )}
                </div>
                <p>{b.desc}</p>
                <small>
                  {Object.entries(b.stats)
                    .map(([k, v]) => `${SIX_STAT_LABELS[k as keyof typeof SIX_STAT_LABELS]} +${v}`)
                    .join(' · ')}
                  {renderWords(words.t029, b.linhThach)}
                </small>
              </div>
            );
          })}
        </div>
      )}

      {step === 2 && (
        <div>
          <div style={{ fontSize: '0.74rem', color: 'var(--tm-light-muted)', marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
            <span>{words.t030}{talentIds.length}/2)</span>
            <span style={{ color: 'var(--tm-gold)' }}>{words.t031} <b>{meta.legacy}</b></span>
          </div>
          {TALENTS.filter(matches).map((t) => {
            const owned = meta.unlockedTalents.includes(t.id);
            const sel = talentIds.includes(t.id);
            return (
              <div
                key={t.id} aria-pressed={owned?sel:undefined} aria-disabled={owned&&!sel&&talentIds.length>=2} tabIndex={owned?0:-1} role={owned?"button":undefined} onKeyDown={e=>{if(owned&&(e.key==="Enter"||e.key===" ")){e.preventDefault();handleToggleTalent(t.id)}}}
                className={`tm-pick-card${sel ? ' sel' : ''}${owned ? '' : ' locked'}`}
                onClick={() => owned && handleToggleTalent(t.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b style={{ color: QUALITY_COLOR[t.quality] }}>{t.name}</b>
                  {!owned && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-gold"
                      disabled={meta.legacy < t.cost}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnlockTalent(t.id);
                      }}
                    >
                      {words.t032}{t.cost})
                    </button>
                  )}
                </div>
                <p>{t.desc}</p>
              </div>
            );
          })}
        </div>
      )}

      {step === 3 && (
        <div>
          <section className="lineage qi-body"><Compass root={root.name}/><div><h3>{root.name}</h3>
            {BACKGROUNDS.find(b=>b.id===bgId)?.name} {words.t033} {root.rate>=0?'+':''}{root.rate}%
            <p>{talentIds.map(id=>TALENTS.find(t=>t.id===id)?.name).join(' • ')}</p>
          <Resonance name={root.name}/>
          </div></section><RadarChart stats={rolled.stats} />

          <div className="tm-grid-2" style={{ marginBottom: 10 }}>
            {SIX_STAT_KEYS.map((k) => (
              <div
                key={k}
                style={{
                  background: 'rgba(20, 26, 32, 0.85)',
                  border: '1px solid var(--tm-ink-line)',
                  borderRadius: 7,
                  padding: '5px 10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.78rem',
                }}
              >
                <span style={{ color: 'var(--tm-light-muted)' }}>{SIX_STAT_LABELS[k]}</span>
                <b>{rolled.stats[k]} {saved&&!fate&&<small>({w.kept} {saved.stats[k]})</small>}</b>
              </div>
            ))}
          </div>

          <div className="tm-dark-panel" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div
              style={{
                width: 62,
                height: 62,
                borderRadius: '50%',
                border: '3px solid var(--tm-jade)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <b style={{ fontSize: '1.05rem', color: 'var(--tm-jade-soft)' }}>{rolled.thienTuPct}%</b>
              <small style={{ fontSize: '0.58rem', color: 'var(--tm-light-muted)' }}>{words.t034}</small>
            </div>
            <div>
              <h3 style={{ margin: 0 }}>{thienTuInfo.label}</h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.72rem' }}>{thienTuInfo.desc}</p>
            </div>
          </div>

          {!fate && <div className="roll-actions">
            {kept&&saved && <p>{w.kept} · {drawRoot(kept.rootSeed).name} · {saved.thienTuPct}%</p>}
            <small>{w.keepHint}</small>
            <button className="tm-btn" disabled={kept?.base===base} onClick={()=>{
              keep({base,rootSeed});
              if(kept){setBase(kept.base);newSeed(kept.rootSeed)}
            }}>{kept?w.swap:w.keep}</button>
          <button type="button" className="tm-btn"
            disabled={rerollsLeft <= 0}
            onClick={rerollStats}
          >
            {words.t035}{rerollsLeft}{words.t036}
          </button></div>}
        </div>
      )}

      <div className="tm-create-foot">
        <button
          type="button"
          className="tm-btn"
          onClick={() => (step === 0 ? onBack() : nextStep(fate?0:step - 1))}
        >
          {words.t037}
        </button>
        <button
          type="button"
          className="tm-cta-btn tm-cta-cinnabar"
          data-testid="btn-create-next"
          onClick={handleNext}
        >
          {step === 0
            ? mode === 'fate'
              ? words.t038
              : words.t039
            : step === 1
              ? words.t040
              : step === 2
                ? words.t041
                : words.t042}
        </button>
      </div>
    </div>
  );
}
