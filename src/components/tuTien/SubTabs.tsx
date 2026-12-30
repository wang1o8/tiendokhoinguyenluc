import {Illustration} from './Illustration';
import {KinPanel} from './Kin';
import type {Deed} from '../../tuTien/kin';
import {renderWords} from '../../../src/words';
import words from '../../../public/story/text/SubTabs.json';
import { useState } from 'react';
import {
  ARTIFACTS,
  FACTION_DESC,
  FACTION_LABELS,
  ITEMS,
  QUALITY_COLOR,
  QUALITY_LABEL,
  REALM_NAMES,
  SECTS,
  SKILLS,
} from '../../tuTien/data';
import { computeDerived, getRealmLabel, getSectById, getThienTuTitle } from '../../tuTien/engine';
import { SIX_STAT_KEYS, SIX_STAT_LABELS, type FactionId, type PlayerRun } from '../../tuTien/types';

interface SubTabProps {
  run: PlayerRun;
  store: {
    useItem: (defId: string) => void;
    buySkill: (id: string, useContrib?: boolean) => void;
    equipSkill: (id: string) => void;
    craftArtifact: (id: string) => void;
    equipArtifact: (id: string) => void;
    relation:(d:Deed)=>void;
    joinSect: (id: string) => void;
    leaveSect: () => void;
    doSectTask: () => void;
    travelTo: (locId: string) => void;
    abandonRun: () => void;
  };
}

export function BagTab({ run, store }: SubTabProps) {
  const [filter, setFilter] = useState<'all' | 'weapon' | 'armor' | 'accessory' | 'pill' | 'material'>('all');
  const d = computeDerived(run);
  const thienTu = getThienTuTitle(run.thienTuPct);

  const items = run.inventory.filter((e) => {
    if (filter === 'all') return true;
    return ITEMS[e.defId]?.kind === filter;
  });

  const slotLabel = (slot: string, id: string | null) => {
    const item = id ? ITEMS[id] : null;
    return (
      <div
        className={`tm-equip-slot${item ? ' filled' : ''}`}
        onClick={() => id && store.useItem(id)}
        title={item ? words.t001 : words.t002}
      >
        <div style={{ fontSize: '0.58rem', opacity: 0.7 }}>{slot}</div>
        {item&&<Illustration id={item.id} kind={item.kind}/>}
        <b>{item ? item.name : words.t003}</b>
      </div>
    );
  };

  return (
    <div data-testid="tab-bag">
      <div className="tm-dark-panel">
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <b style={{ fontSize: '1.05rem', color: 'var(--tm-gold-bright)' }}>{run.name}</b>
          <div style={{ fontSize: '0.72rem', color: 'var(--tm-light-muted)' }}>
            — {getRealmLabel(run.stage, run.subLayer)} —
          </div>
        </div>

        <div className="tm-equip-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {slotLabel(words.t004, run.equipped.weapon)}
            {slotLabel(words.t005, run.equipped.acc1)}
          </div>
          <div style={{ textAlign: 'center' }}>
            <img
              src={run.gender === 'male' ? '/assets/player/combat_1001.webp' : '/assets/player/combat_2001.webp'}
              alt={run.name}
              style={{
                width: 112,
                height: 112,
                objectFit: 'contain',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(214,180,114,0.16) 0%, transparent 72%)',
              }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {slotLabel(words.t006, run.equipped.armor)}
            {slotLabel(words.t007, run.equipped.acc2)}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, textAlign: 'center', padding: '8px 0', borderTop: '1px solid var(--tm-ink-line)', borderBottom: '1px solid var(--tm-ink-line)', marginBottom: 8 }}>
          <div><b style={{ color: 'var(--tm-gold-bright)' }}>{d.atk}</b><div style={{ fontSize: '0.62rem', color: 'var(--tm-light-muted)' }}>{words.t008}</div></div>
          <div><b style={{ color: 'var(--tm-gold-bright)' }}>{d.def}</b><div style={{ fontSize: '0.62rem', color: 'var(--tm-light-muted)' }}>{words.t009}</div></div>
          <div><b style={{ color: 'var(--tm-gold-bright)' }}>{d.critPct}%</b><div style={{ fontSize: '0.62rem', color: 'var(--tm-light-muted)' }}>{words.t010}</div></div>
          <div><b style={{ color: 'var(--tm-gold-bright)' }}>{d.dodgePct}%</b><div style={{ fontSize: '0.62rem', color: 'var(--tm-light-muted)' }}>{words.t011}</div></div>
        </div>

        <div className="tm-grid-2" style={{ fontSize: '0.74rem' }}>
          {SIX_STAT_KEYS.map((k) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 4px' }}>
              <span style={{ color: 'var(--tm-light-muted)' }}>{SIX_STAT_LABELS[k]}</span>
              <b style={{ color: 'var(--tm-gold-bright)' }}>{d.stats[k]}</b>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 8, fontSize: '0.72rem', color: 'var(--tm-jade-soft)', display: 'flex', justifyContent: 'space-between' }}>
          <span>{words.t012} {thienTu.label}</span>
          <b>{run.thienTuPct}%</b>
        </div>
      </div>

      <div className="tm-dark-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <h3 style={{ margin: 0 }}>{words.t013}</h3>
          <small style={{ color: 'var(--tm-light-muted)' }}>{run.inventory.length}{words.t014}</small>
        </div>

        <div className="tm-pill-tabs">
          {([
            ['all', words.t015],
            ['weapon', words.t016],
            ['armor', words.t017],
            ['accessory', words.t018],
            ['pill', words.t019],
            ['material', words.t020],
          ] as const).map(([k, lbl]) => (
            <button key={k} type="button" className={`tm-pill${filter === k ? ' active' : ''}`} onClick={() => setFilter(k)}>
              {lbl}
            </button>
          ))}
        </div>

        {items.length === 0 ? (
          <p>{words.t021}</p>
        ) : (
          items.map((e) => {
            const def = ITEMS[e.defId];
            if (!def) return null;
            const equipped =
              run.equipped.weapon === e.defId ||
              run.equipped.armor === e.defId ||
              run.equipped.acc1 === e.defId ||
              run.equipped.acc2 === e.defId;
            return (
              <div key={e.uid} className="tm-pick-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <Illustration id={def.id} kind={def.kind}/>
                  <b style={{ color: QUALITY_COLOR[def.quality] }}>
                    {def.name} <span style={{ color: 'var(--tm-light-muted)', fontWeight: 400 }}>{words.t022}{e.qty}</span>
                    {equipped && <span style={{ color: 'var(--tm-jade-soft)', marginLeft: 6, fontSize: '0.68rem' }}>{words.t023}</span>}
                  </b>
                  <p>{def.desc}</p>
                </div>
                {(def.kind === 'weapon' || def.kind === 'armor' || def.kind === 'accessory' || def.kind === 'pill' || def.rerollToken) && (
                  <button type="button" className="tm-btn tm-btn-gold" onClick={() => store.useItem(e.defId)}>
                    {equipped ? words.t024 : def.kind === 'pill' || def.rerollToken ? words.t025 : words.t026}
                  </button>
                )}
              </div>
            );
          })
        )}

        <button
          type="button"
          className="tm-btn tm-btn-red"
          style={{ width: '100%', marginTop: 8 }}
          onClick={() => window.confirm(words.t027) && store.abandonRun()}
        >
          {words.t028}
        </button>
      </div>
    </div>
  );
}

export function SkillsTab({ run, store }: SubTabProps) {
  const active = SKILLS.find((s) => s.id === run.activeSkillId);
  return (
    <div data-testid="tab-skills">
      <div className="tm-dark-panel">
        <h3>{words.t029}</h3>
        {active ? (
          <div>
            <b style={{ color: QUALITY_COLOR[active.quality], fontSize: '0.96rem' }}>{active.name}</b>
            <p>{active.desc}</p>
            <small style={{ color: 'var(--tm-jade-soft)' }}>
              {active.path} · +{active.tuViRatePct}{words.t030}{active.atkBonus} {words.t031}{active.defBonus} {words.t032}{active.powerMult}
            </small>
          </div>
        ) : (
          <p>{words.t033}</p>
        )}
      </div>

      <div className="tm-dark-panel">
        <h3>{words.t034}</h3>
        {SKILLS.map((sk) => {
          const learned = run.learnedSkills.includes(sk.id);
          const isActive = run.activeSkillId === sk.id;
          return (
            <div key={sk.id} className={`tm-pick-card${isActive ? ' sel' : ''}`}>
              <Illustration id={sk.id} kind="skill"/>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <b style={{ color: QUALITY_COLOR[sk.quality] }}>{sk.name}</b>
                <span style={{ fontSize: '0.64rem', color: 'var(--tm-light-muted)' }}>{sk.path}</span>
              </div>
              <p>{sk.desc}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, gap: 6 }}>
                <small>+{sk.tuViRatePct}{words.t035}{sk.atkBonus} {words.t036}{sk.powerMult}</small>
                {learned ? (
                  <button type="button" className="tm-btn tm-btn-jade" onClick={() => store.equipSkill(sk.id)}>
                    {isActive ? words.t037 : words.t038}
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="tm-btn tm-btn-gold"
                      disabled={run.linhThach < sk.priceLinhThach}
                      onClick={() => store.buySkill(sk.id, false)}
                    >
                      {sk.priceLinhThach} 💎
                    </button>
                    {run.sectId && (
                      <button
                        type="button"
                        className="tm-btn"
                        disabled={run.contribution < sk.priceContribution}
                        onClick={() => store.buySkill(sk.id, true)}
                      >
                        {sk.priceContribution} {words.t039}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ArtifactsTab({ run, store }: SubTabProps) {
  return (
    <div data-testid="tab-artifacts">
      <div className="tm-dark-panel">
        <h3>{words.t040}</h3>
        <p>{words.t041}</p>
      </div>
      {ARTIFACTS.map((art) => {
        const owned = run.ownedArtifacts.includes(art.id);
        const equipped = run.equipped.artifact === art.id;
        return (
          <div key={art.id} className={`tm-dark-panel${equipped ? ' sel' : ''}`} style={equipped ? { borderColor: 'var(--tm-gold-bright)' } : undefined}>
              <Illustration id={art.id} kind="artifact"/>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ color: QUALITY_COLOR[art.quality], fontSize: '0.96rem' }}>{art.name}</b>
              <span className="tm-seal" style={{ color: QUALITY_COLOR[art.quality], borderColor: QUALITY_COLOR[art.quality] }}>
                {QUALITY_LABEL[art.quality]}
              </span>
            </div>
            <p>{art.desc}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <small style={{ color: 'var(--tm-jade-soft)' }}>
                +{art.atk} {words.t042}{art.def} {words.t043}{art.hp} {words.t044}{art.critPct}{words.t045}
              </small>
              {owned ? (
                <button type="button" className="tm-btn tm-btn-jade" onClick={() => store.equipArtifact(art.id)}>
                  {equipped ? words.t046 : words.t047}
                </button>
              ) : (
                <button
                  type="button"
                  className="tm-btn tm-btn-gold"
                  disabled={run.stage < art.reqStage || run.linhThach < art.recipeCost}
                  onClick={() => store.craftArtifact(art.id)}
                >
                  {run.stage < art.reqStage ? renderWords(words.t048, REALM_NAMES[art.reqStage]) : renderWords(words.t049, art.recipeCost)}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SectTab({ run, store }: SubTabProps) {
  const currentSect = getSectById(run.sectId);
  return (
    <div data-testid="tab-sect">
      <KinPanel r={run} dispatch={d=>store.relation(d)} retire={()=>store.abandonRun()}/>
      <div className="tm-dark-panel">
        {currentSect ? (
          <>
            <h3>{currentSect.name}</h3>
            <p>{currentSect.desc}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, fontSize: '0.78rem' }}>
              <span>{words.t050} <b style={{ color: 'var(--tm-gold-bright)' }}>{run.contribution}</b></span>
              <span>{FACTION_LABELS[currentSect.faction]}</span>
            </div>
            <div className="tm-grid-2" style={{ marginTop: 10 }}>
              <button type="button" className="tm-btn tm-btn-gold" onClick={()=>store.doSectTask()}>
                {words.t051}
              </button>
              <button type="button" className="tm-btn tm-btn-red" onClick={()=>store.leaveSect()}>
                {words.t052}
              </button>
            </div>
          </>
        ) : (
          <>
            <h3>{words.t053}</h3>
            <p>{words.t054}</p>
          </>
        )}
      </div>

      <div className="tm-dark-panel">
        <h3>{words.t055}</h3>
        {SECTS.map((sect) => {
          const canJoin = run.rep[sect.faction] >= sect.minRep;
          const isCur = run.sectId === sect.id;
          return (
            <div key={sect.id} className={`tm-pick-card${isCur ? ' sel' : ''}`}>
              <Illustration id={sect.id} kind="sect"/>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b>{sect.name}</b>
                <span className="tm-seal" style={{ fontSize: '0.6rem' }}>{FACTION_LABELS[sect.faction]}</span>
              </div>
              <p>{sect.desc}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                <small style={{ color: canJoin ? 'var(--tm-jade-soft)' : '#e08b86' }}>
                  {canJoin
                    ? renderWords(words.t056, run.rep[sect.faction], sect.minRep)
                    : renderWords(words.t057, FACTION_LABELS[sect.faction], sect.minRep, run.rep[sect.faction])}
                </small>
                {!isCur && (
                  <button
                    type="button"
                    className="tm-btn tm-btn-gold"
                    disabled={!canJoin||!!currentSect}
                    onClick={() => store.joinSect(sect.id)}
                  >
                    {words.t058}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ReputationTab({ run }: { run: PlayerRun }) {
  const factions: FactionId[] = ['chinh', 'ma', 'giang_ho'];
  return (
    <div data-testid="tab-reputation">
      <div className="tm-dark-panel">
        <h3>{words.t059}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, textAlign: 'center', marginTop: 8 }}>
          {factions.map((f) => (
            <div key={f} style={{ background: 'rgba(12,16,20,0.75)', border: '1px solid var(--tm-ink-line)', borderRadius: 8, padding: 8 }}>
              <b style={{ fontSize: '1.1rem', color: 'var(--tm-gold-bright)' }}>{run.rep[f]}</b>
              <div style={{ fontSize: '0.65rem', color: 'var(--tm-light-muted)' }}>{FACTION_LABELS[f]}</div>
            </div>
          ))}
        </div>
      </div>

      {factions.map((f) => {
        const val = run.rep[f];
        const status = val >= 80 ? words.t060 : val >= 60 ? words.t061 : val >= 30 ? words.t062 : words.t063;
        return (
          <div key={f} className="tm-dark-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>{FACTION_LABELS[f]}</h3>
              <span className="tm-realm-pill">{status}</span>
            </div>
            <p>{FACTION_DESC[f]}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', margin: '6px 0 4px' }}>
              <b>{val} / 100</b>
              <span style={{ color: 'var(--tm-jade-soft)' }}>{words.t064} {val < 30 ? 30 : val < 60 ? 60 : val < 80 ? 80 : 100}</span>
            </div>
            <div className="tm-bar-track" style={{ height: 7 }}>
              <i style={{ width: `${val}%`, background: f === 'ma' ? '#c94e47' : f === 'chinh' ? '#6ba892' : '#d6b26f' }} />
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--tm-light-muted)', marginTop: 8 }}>
              {words.t065}<br />
              {words.t066} <b>+1</b> {words.t067}<br />
              {words.t068} <b>+1</b> {words.t069}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export {WorldTab} from './WorldAtlas';
