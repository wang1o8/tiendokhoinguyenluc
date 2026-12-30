import { useState } from 'react';
import { getRealmDisplayName } from '../../data/realms';
import { BACKGROUNDS, ENDINGS, TRAITS, YEAR_MS } from '../../story/content';
import {
  checkChance,
  describeReq,
  effStat,
  getEnding,
  getEvent,
  lifespanOf,
  reqMet,
  type GameCtx,
} from '../../story/engine';
import { useStoryStore } from '../../story/storyStore';
import { STAT_KEYS, STAT_LABELS, type StoryRewards, type StoryRun } from '../../story/types';
import type { DerivedStats, GameState } from '../../types/game';

interface Props {
  state: GameState;
  derived: DerivedStats;
}

function rewardText(r?: StoryRewards): string {
  if (!r) return '';
  const parts: string[] = [];
  if (r.linhThach) parts.push(`${r.linhThach > 0 ? '+' : ''}${r.linhThach} Linh thạch`);
  if (r.coDuyen) parts.push(`${r.coDuyen > 0 ? '+' : ''}${r.coDuyen} Cơ duyên`);
  if (r.thienCoThach) parts.push(`${r.thienCoThach > 0 ? '+' : ''}${r.thienCoThach} Thiên cơ thạch`);
  if (r.congPhapDiem) parts.push(`${r.congPhapDiem > 0 ? '+' : ''}${r.congPhapDiem} Công pháp điểm`);
  return parts.join(' · ');
}

export function NhanSinhTab({ state }: Props) {
  const { meta, run, store } = useStoryStore();
  const ctx = store.ctx();

  return (
    <section className="ns-root" data-testid="tab-nhan-sinh">
      {!run ? (
        <StartScreen meta={meta} store={store} />
      ) : (
        <RunView run={run} ctx={ctx} state={state} meta={meta} store={store} />
      )}
    </section>
  );
}

function StartScreen({
  meta,
  store,
}: {
  meta: ReturnType<typeof useStoryStore>['meta'];
  store: ReturnType<typeof useStoryStore>['store'];
}) {
  const [bg, setBg] = useState('farm');
  const [traits, setTraits] = useState<string[]>([]);

  const toggleTrait = (id: string) =>
    setTraits((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : prev.length < 2 ? [...prev, id] : prev));

  return (
    <div className="ns-start">
      <div className="ns-card ns-hero">
        <h2>Nhân Sinh Phàm Giới</h2>
        <p>
          Một đời người trong thế giới <b>Phàm Nhân Tu Tiên</b>. Chọn xuất thân và đặc điểm, rồi để thời gian trôi.
          Mỗi mốc trên đường sẽ có sự kiện, lựa chọn của ngươi định đoạt kết cục. Hóa Thần viên mãn sẽ mở cánh cổng phá giới.
        </p>
        <div className="ns-meta-row">
          <span>Di sản: <b>{meta.legacy}</b></span>
          <span>Kiếp đã qua: <b>{meta.totalRuns}</b></span>
          <span>Kết cục: <b>{meta.endings.length}/{ENDINGS.length}</b></span>
          {meta.gates.length > 0 && <span>Cổng đã mở: <b>{meta.gates.length}/2</b></span>}
        </div>
      </div>

      <h3 className="ns-h">Xuất thân</h3>
      <div className="ns-grid">
        {BACKGROUNDS.map((b) => {
          const owned = meta.backgrounds.includes(b.id);
          return (
            <div
              key={b.id}
              className={`ns-card ns-pick${bg === b.id ? ' sel' : ''}${owned ? '' : ' locked'}`}
              onClick={() => owned && setBg(b.id)}
            >
              <b>{b.name}</b>
              <p>{b.desc}</p>
              <small>
                {Object.entries(b.stats)
                  .map(([k, v]) => `${STAT_LABELS[k as keyof typeof STAT_LABELS]} ${(v ?? 0) > 0 ? '+' : ''}${v}`)
                  .join(', ')}
                {b.rewards ? ` · ${rewardText(b.rewards)}` : ''}
              </small>
              {!owned && (
                <button
                  type="button"
                  className="ns-btn"
                  disabled={meta.legacy < b.cost}
                  onClick={(e) => {
                    e.stopPropagation();
                    store.buyUnlock('background', b.id);
                  }}
                >
                  Mở khóa ({b.cost} di sản)
                </button>
              )}
            </div>
          );
        })}
      </div>

      <h3 className="ns-h">Đặc điểm (chọn tối đa 2)</h3>
      <div className="ns-grid">
        {TRAITS.map((t) => {
          const owned = meta.traits.includes(t.id);
          const sel = traits.includes(t.id);
          return (
            <div
              key={t.id}
              className={`ns-card ns-pick${sel ? ' sel' : ''}${owned ? '' : ' locked'}`}
              onClick={() => owned && toggleTrait(t.id)}
            >
              <b>{t.name}</b>
              <p>{t.desc}</p>
              {!owned && (
                <button
                  type="button"
                  className="ns-btn"
                  disabled={meta.legacy < t.cost}
                  onClick={(e) => {
                    e.stopPropagation();
                    store.buyUnlock('trait', t.id);
                  }}
                >
                  Mở khóa ({t.cost} di sản)
                </button>
              )}
            </div>
          );
        })}
      </div>

      <h3 className="ns-h">Kết cục đã thu thập</h3>
      <div className="ns-endings">
        {ENDINGS.map((e) => (
          <span key={e.id} className={`ns-ending${meta.endings.includes(e.id) ? ' got' : ''}`}>
            {meta.endings.includes(e.id) ? e.title : '???'}
          </span>
        ))}
      </div>

      <button
        type="button"
        className="ns-btn ns-big"
        data-testid="ns-start"
        onClick={() => store.startRun(bg, traits)}
      >
        Bắt đầu nhân sinh
      </button>
    </div>
  );
}

function RunView({
  run,
  ctx,
  state,
  meta,
  store,
}: {
  run: StoryRun;
  ctx: GameCtx;
  state: GameState;
  meta: ReturnType<typeof useStoryStore>['meta'];
  store: ReturnType<typeof useStoryStore>['store'];
}) {
  const path = state.cultivation.primaryPath;
  const pc = state.cultivation[path];
  const realm = getRealmDisplayName(path, pc.level, pc.subLayer);
  const lifespan = lifespanOf(run, ctx.stage);
  const agePct = Math.min(100, (run.age / lifespan) * 100);
  const yearPct = Math.min(100, (run.yearProgressMs / YEAR_MS) * 100);
  const ev = run.pending ? getEvent(run.pending.eventId) : null;
  const ending = run.ended ? getEnding(run.ended.endingId) : null;

  return (
    <div className="ns-run">
      <div className="ns-card ns-head">
        <div>
          <b className="ns-name">{run.name}</b> · Tuổi <b>{run.age}</b> / {lifespan} · <span className="ns-realm">{realm}</span>
        </div>
        <div className="ns-bar" title="Thọ nguyên">
          <i style={{ width: `${agePct}%` }} />
        </div>
        {!run.ended && (
          <div className="ns-controls">
            <div className="ns-bar ns-year" title="Tiến độ năm">
              <i style={{ width: `${yearPct}%` }} />
            </div>
            <button type="button" className="ns-btn" onClick={() => store.togglePause()}>
              {run.paused ? 'Tiếp tục' : 'Tạm dừng'}
            </button>
            {([1, 3, 10] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`ns-btn${run.speed === s ? ' on' : ''}`}
                onClick={() => store.setSpeed(s)}
              >
                x{s}
              </button>
            ))}
            <button type="button" className="ns-btn" disabled={!!run.pending} onClick={() => store.advanceYear()}>
              Qua một năm
            </button>
          </div>
        )}
      </div>

      <div className="ns-cols">
        <div className="ns-card ns-stats">
          <h3 className="ns-h">Chỉ số</h3>
          {STAT_KEYS.map((k) => {
            const eff = effStat(run, k, ctx);
            const bonus = eff - run.stats[k];
            return (
              <div key={k} className="ns-stat">
                <span>{STAT_LABELS[k]}</span>
                <b>
                  {run.stats[k]}
                  {bonus > 0 && <em> +{bonus}</em>}
                </b>
              </div>
            );
          })}
          <div className="ns-stat"><span>Nhân quả</span><b>{run.karma}</b></div>
          <small className="ns-note">Thể chất và Thần thức được cộng thêm theo cảnh giới tu luyện.</small>
        </div>

        <div className="ns-main">
          {run.ended && ending ? (
            <div className="ns-card ns-event" data-testid="ns-ending">
              <h2>{ending.title}</h2>
              <p>{ending.text}</p>
              <p className="ns-legacy">
                Di sản nhận được: <b>+{run.ended.legacyGain}</b>
                {run.ended.newEnding && <span className="ns-new"> · Kết cục mới!</span>}
                {ending.gate && <span> · Cổng giới diện đã ghi nhận (tuyến này sẽ mở ở bản sau)</span>}
              </p>
              <p className="ns-note">Tổng di sản: {meta.legacy}</p>
              <button type="button" className="ns-btn ns-big" onClick={() => store.reincarnate()}>
                Luân hồi
              </button>
            </div>
          ) : ev && run.pending ? (
            <div
              className="ns-card ns-event"
              data-testid="ns-event"
              style={ev.bg ? { backgroundImage: `linear-gradient(rgba(12,16,22,.82), rgba(12,16,22,.92)), url(${ev.bg})` } : undefined}
            >
              <div className="ns-event-top">
                {ev.npc && <img className="ns-npc" src={ev.npc} alt={ev.npcName ?? ''} />}
                <div>
                  <h2>{ev.title}</h2>
                  {ev.npcName && <small className="ns-note">{ev.npcName}</small>}
                </div>
              </div>
              <p>{ev.text}</p>
              {run.pending.result ? (
                <>
                  <div className={`ns-result ${run.pending.result.passed === false ? 'bad' : 'good'}`}>
                    {run.pending.result.chance !== null && (
                      <small>
                        {run.pending.result.passed ? 'Thành công' : 'Thất bại'} (tỉ lệ {Math.round(run.pending.result.chance * 100)}%)
                      </small>
                    )}
                    <p>{run.pending.result.text}</p>
                  </div>
                  <button type="button" className="ns-btn ns-big" data-testid="ns-continue" onClick={() => store.proceed()}>
                    Tiếp tục
                  </button>
                </>
              ) : (
                <div className="ns-choices">
                  {ev.choices.map((c, i) => {
                    const unmet = c.req?.filter((r) => !reqMet(run, r, ctx)) ?? [];
                    const chance = c.check ? checkChance(run, c.check, ctx) : null;
                    return (
                      <button
                        key={i}
                        type="button"
                        className="ns-choice"
                        data-testid={`ns-choice-${i}`}
                        disabled={unmet.length > 0}
                        onClick={() => store.choose(i)}
                      >
                        <span>{c.text}</span>
                        {chance !== null && c.check && (
                          <small>
                            Thử {STAT_LABELS[c.check.stat]} (cần {c.check.dc}) · {Math.round(chance * 100)}%
                          </small>
                        )}
                        {unmet.length > 0 && <small className="ns-need">Cần: {unmet.map(describeReq).join('; ')}</small>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="ns-card ns-idle">
              <p>
                {run.paused
                  ? 'Thời gian đang tạm dừng.'
                  : 'Năm tháng trôi qua... Tiếp tục tu luyện, sự kiện tiếp theo sẽ tự tìm đến.'}
              </p>
            </div>
          )}

          <div className="ns-card ns-log">
            <h3 className="ns-h">Nhật ký</h3>
            <ul>
              {[...run.log].reverse().slice(0, 30).map((l, i) => (
                <li key={`${i}-${l.age}`} className={`k-${l.kind}`}>
                  <b>[{l.age}]</b> {l.text}
                </li>
              ))}
            </ul>
            {!run.ended && (
              <button type="button" className="ns-btn ns-danger" onClick={() => window.confirm('Buông tay kiếp này?') && store.abandon()}>
                Buông tay kiếp này
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
