import { useState } from 'react';
import {
  ALCHEMY_RECIPES,
  FORGE_RECIPES,
  ITEMS_CATALOG,
  getItemInfo,
} from '../../data/items';
import { QUALITY_COLORS } from '../../data/palette';
import {
  CALC_CONSTANTS,
  STD_SUB_LEVEL_CALC,
  getRealmDisplayName,
  getSubLayerExpRequired,
  isMajorTribulationBreakthrough,
} from '../../data/realms';
import { countInventoryItem } from '../../engine/crafting';
import { getHouseEnergyUpgradeCost } from '../../engine/cultivation';
import {
  calcBreakthroughChance,
  getAlchemyRankInfo,
  getForgeRankInfo,
} from '../../engine/formulas';
import { gameStore } from '../../engine/useGameStore';
import type { GameEvent } from '../../types/events';
import type {
  CultivationPath,
  DerivedStats,
  DongPhuSubTab,
  GameState,
} from '../../types/game';
import { CombatStageCanvas } from '../canvas/CombatStageCanvas';
import { InkCard, QualityBadge, RealmBadge, formatXianxiaNumber } from '../common/UiPrimitives';
import {
  AshramPavilionSvg,
  CauldronSvg,
  ForgeAnvilSvg,
  HerbPlotSvg,
} from '../svg/XianxiaArt';

export interface DongPhuTabProps {
  state: GameState;
  derived: DerivedStats;
  subTab: DongPhuSubTab;
  events: GameEvent[];
  onSelectSubTab: (sub: DongPhuSubTab) => void;
}

const SUB_TABS: Array<{ id: DongPhuSubTab; label: string }> = [
  { id: 'ashram', label: 'Phòng Tu Luyện' },
  { id: 'drug', label: 'Luyện đan' },
  { id: 'forge', label: 'Luyện Khí' },
  { id: 'plant', label: 'Vườn Thuốc' },
  { id: 'energy', label: 'Tụ Linh Trận' },
];

const SEED_IDS = [64901, 64902, 64903] as const;

export function DongPhuTab({
  state,
  derived,
  subTab,
  events,
  onSelectSubTab,
}: DongPhuTabProps) {
  const [selectedPath, setSelectedPath] = useState<CultivationPath>(state.cultivation.primaryPath);
  const [selectedSeedId, setSelectedSeedId] = useState<number>(64901);

  const nowMs = gameStore.nowMs();
  const activePath: CultivationPath = state.cultivation.dualPathUnlocked
    ? selectedPath
    : state.cultivation.primaryPath;
  const pathState = state.cultivation[activePath];
  const reqExp = getSubLayerExpRequired(pathState.level, pathState.subLayer);
  const expPct = reqExp > 0 ? Math.min(100, (pathState.exp / reqExp) * 100) : 100;
  const subCurve = STD_SUB_LEVEL_CALC[pathState.level];
  const isSubLayerNext = Boolean(subCurve && pathState.subLayer < subCurve.subLevelNum - 1);
  const isTribulationNext =
    !isSubLayerNext &&
    (isMajorTribulationBreakthrough(pathState.level) ||
      (pathState.level >= CALC_CONSTANTS.maxMortalLevel && !state.cultivation.ascended));

  const chanceInfo = calcBreakthroughChance(
    activePath,
    pathState.level,
    pathState.failStreak,
    pathState.breakthroughPillsQueued,
  );
  const pillCountInBag = chanceInfo.pillId
    ? countInventoryItem(state.inventory, chanceInfo.pillId)
    : 0;
  const pillInfo = chanceInfo.pillId ? getItemInfo(chanceInfo.pillId) : null;

  const isPunished = nowMs < pathState.punishUntil;
  const punishRemSec = isPunished ? Math.ceil((pathState.punishUntil - nowMs) / 1000) : 0;

  const expPerSec = activePath === 'ti' ? derived.ti_exp_per_sec : derived.fa_exp_per_sec;
  const energyUpgradeCost = getHouseEnergyUpgradeCost(state.house.energyLevel);

  const alchemyRank = getAlchemyRankInfo(state.craft.alchemyLevel);
  const forgeRank = getForgeRankInfo(state.craft.forgeLevel);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="dong-phu-tab">
      <div className="subtab-strip" role="tablist" aria-label="Phòng ban Động Phủ">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={subTab === t.id}
            data-testid={`dongphu-sub-${t.id}`}
            className={`subtab-btn${subTab === t.id ? ' active' : ''}`}
            onClick={() => onSelectSubTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'ashram' && (
        <div className="xianxia-grid-2">
          <InkCard
            title="Phòng Tu Luyện"
            extra={<RealmBadge path={activePath} level={pathState.level} subLayer={pathState.subLayer} />}
          >
            {state.cultivation.dualPathUnlocked ? (
              <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                <button
                  type="button"
                  data-testid="select-path-ti"
                  className={`xianxia-btn ${activePath === 'ti' ? '' : 'xianxia-btn-ink'}`}
                  onClick={() => setSelectedPath('ti')}
                  style={{ flex: 1, fontSize: '0.78rem', padding: '5px 8px' }}
                >
                  Luyện Thể (Lv {state.cultivation.ti.level})
                </button>
                <button
                  type="button"
                  data-testid="select-path-fa"
                  className={`xianxia-btn ${activePath === 'fa' ? 'xianxia-btn-jade' : 'xianxia-btn-ink'}`}
                  onClick={() => setSelectedPath('fa')}
                  style={{ flex: 1, fontSize: '0.78rem', padding: '5px 8px' }}
                >
                  Tu Pháp (Lv {state.cultivation.fa.level})
                </button>
              </div>
            ) : (
              <div style={{ fontSize: '0.76rem', color: '#e2d4b0', marginBottom: '8px' }}>
                Đạt cảnh giới cấp 15 sẽ mở khóa <strong>Thể Pháp Song Tu</strong>.
              </div>
            )}

            <div style={{ width: '100%', overflow: 'hidden', borderRadius: '8px', border: '1px solid rgba(214, 166, 79, 0.45)' }}>
              <CombatStageCanvas
                mode="dong_phu"
                path={activePath}
                gender={state.gender}
                playerLevel={pathState.level}
                events={events}
                width={520}
                height={220}
              />
            </div>

            <div style={{ marginTop: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span>
                  Tu Vi ({getRealmDisplayName(activePath, pathState.level, pathState.subLayer)})
                </span>
                <strong data-testid="cultivation-exp-text">
                  {formatXianxiaNumber(pathState.exp)} / {formatXianxiaNumber(reqExp)}
                </strong>
              </div>
              <div className="qi-bar-track">
                <div
                  className="qi-bar-fill"
                  style={{
                    width: `${expPct}%`,
                    background:
                      activePath === 'ti'
                        ? 'linear-gradient(90deg, #c69237, #ebc046)'
                        : 'linear-gradient(90deg, #3d836d, #81c156)',
                  }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#e2d4b0', marginTop: '4px' }}>
                <span>Tốc độ hấp thu: +{formatXianxiaNumber(expPerSec)} Tu Vi/giây</span>
                {subCurve && subCurve.subLevelNum > 0 && (
                  <span>
                    Tiểu tầng: {pathState.subLayer}/{subCurve.subLevelNum}
                  </span>
                )}
              </div>
              {isPunished && (
                <div style={{ marginTop: '4px', fontSize: '0.76rem', color: '#f87171' }}>
                  Đang suy yếu sau đột phá thất bại (-50% tốc độ, còn {punishRemSec}s).
                </div>
              )}
            </div>
          </InkCard>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <InkCard title="Thổ Nạp & Đột Phá">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    background: 'rgba(16, 23, 30, 0.72)',
                    border: '1px solid rgba(214, 166, 79, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div style={{ fontSize: '0.78rem' }}>
                    <div>
                      Lần trước bạo kích: <strong style={{ color: '#ebc046' }}>{state.cultivation.lastYunqiMult}×</strong>
                    </div>
                    <div style={{ color: '#bababa', fontSize: '0.72rem' }}>
                      Tỷ lệ bạo kích: 1× (60%) · 2× (30%) · 5× (8%) · 10× (2%)
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="yunqi-btn"
                    className="xianxia-btn"
                    onClick={() => gameStore.triggerYunqi()}
                  >
                    Thổ Nạp
                  </button>
                </div>

                <div
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    background: 'rgba(16, 23, 30, 0.72)',
                    border: '1px solid rgba(214, 166, 79, 0.3)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                    <span>
                      {isSubLayerNext
                        ? 'Đột phá tiểu tầng'
                        : isTribulationNext
                          ? 'Đột phá đại cảnh giới (Độ Kiếp)'
                          : 'Tỷ lệ Đột Phá'}
                    </span>
                    <strong style={{ color: '#81c156' }}>
                      {isSubLayerNext
                        ? '100%'
                        : isTribulationNext
                          ? '9 Đạo Thiên Lôi'
                          : `${chanceInfo.chancePct}%`}
                    </strong>
                  </div>

                  {!isSubLayerNext && !isTribulationNext && (
                    <div style={{ fontSize: '0.74rem', color: '#e2d4b0', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Đan trợ lực đã nạp: {pathState.breakthroughPillsQueued}</span>
                      <span>
                        Bảo hiểm thất bại: {pathState.failStreak}/{chanceInfo.pityCap}
                      </span>
                    </div>
                  )}

                  {chanceInfo.pillId && !isSubLayerNext && !isTribulationNext && (
                    <button
                      type="button"
                      data-testid="queue-pill-btn"
                      className="xianxia-btn xianxia-btn-ink"
                      disabled={pillCountInBag <= 0 || chanceInfo.chancePct >= chanceInfo.maxRate}
                      onClick={() => gameStore.queueBreakthroughPill(activePath)}
                      style={{ fontSize: '0.78rem' }}
                    >
                      Dùng {pillInfo?.name ?? 'Đan Đột Phá'} (+{chanceInfo.addRate}%, Túi: {pillCountInBag})
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="breakthrough-btn"
                    className={`xianxia-btn ${isTribulationNext ? 'xianxia-btn-crimson' : 'xianxia-btn-jade'}`}
                    disabled={pathState.exp < reqExp}
                    onClick={() => gameStore.attemptBreakthrough(activePath)}
                    style={{ width: '100%', padding: '9px' }}
                  >
                    {isTribulationNext ? 'Độ Kiếp' : 'Đột Phá'}
                  </button>
                </div>
              </div>
            </InkCard>

            <InkCard title="Tụ Linh Trận" extra={`Cấp ${state.house.energyLevel}`}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ fontSize: '0.78rem' }}>
                  <div>
                    Linh khí Động Phủ: <strong style={{ color: '#8fd3be' }}>{state.house.houseEnergy}</strong>
                  </div>
                  <div style={{ color: '#bababa', fontSize: '0.72rem' }}>
                    Hấp thu: {state.house.absorbPct}% · Cộng hưởng Công Pháp: +{derived.exp_rate_bonus_pct}%
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="upgrade-energy-quick-btn"
                  className="xianxia-btn"
                  disabled={state.currencies.linhThach < energyUpgradeCost}
                  onClick={() => gameStore.upgradeHouseEnergy()}
                  style={{ fontSize: '0.76rem', whiteSpace: 'nowrap' }}
                >
                  Nâng Cấp ({formatXianxiaNumber(energyUpgradeCost)} LT)
                </button>
              </div>
            </InkCard>
          </div>
        </div>
      )}

      {subTab === 'drug' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="alchemy-panel">
          <InkCard
            title="Phòng Luyện Đan"
            extra={<span style={{ color: '#81c156', fontSize: '0.82rem' }}>Luyện Đan Cấp {alchemyRank.level} (+{alchemyRank.rateUp}% Tỷ Lệ)</span>}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <CauldronSvg active={true} size={86} />
              <div style={{ flex: 1, minWidth: '200px' }}>
                <div style={{ fontSize: '0.8rem', marginBottom: '4px' }}>
                  Kinh nghiệm Luyện Đan: <strong>{state.craft.alchemyExp} / {alchemyRank.expReq}</strong>
                </div>
                <div className="qi-bar-track">
                  <div
                    className="qi-bar-fill"
                    style={{
                      width: `${Math.min(100, (state.craft.alchemyExp / alchemyRank.expReq) * 100)}%`,
                      background: '#81c156',
                    }}
                  />
                </div>
                <div style={{ fontSize: '0.74rem', color: '#e2d4b0', marginTop: '4px' }}>
                  Đã luyện thành công: {state.craft.totalPillsCrafted} lò đan
                </div>
              </div>
            </div>
          </InkCard>

          <div className="xianxia-grid-2">
            {ALCHEMY_RECIPES.map((recipe) => {
              const effFail = Math.max(0, recipe.failRatePct - alchemyRank.rateUp);
              const hasMaterials = recipe.materials.every(
                (m) => countInventoryItem(state.inventory, m.itemId) >= m.count,
              );
              const canCraft = hasMaterials && state.currencies.linhThach >= recipe.linhThachCost;

              return (
                <InkCard
                  key={recipe.id}
                  title={
                    <span style={{ color: QUALITY_COLORS[recipe.quality] }}>{recipe.name}</span>
                  }
                  extra={<QualityBadge quality={recipe.quality} />}
                >
                  <div style={{ fontSize: '0.76rem', color: '#e2d4b0', marginBottom: '6px' }}>
                    {recipe.description}
                  </div>
                  <div style={{ fontSize: '0.75rem', marginBottom: '8px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span>
                      Thành công: <strong style={{ color: '#81c156' }}>{100 - effFail}%</strong> · Phí:{' '}
                      <strong>{formatXianxiaNumber(recipe.linhThachCost)} Linh Thạch</strong>
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {recipe.materials.map((m) => {
                        const have = countInventoryItem(state.inventory, m.itemId);
                        return (
                          <span key={m.itemId} style={{ color: have >= m.count ? '#81c156' : '#f87171' }}>
                            {getItemInfo(m.itemId).name}: {have}/{m.count}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`craft-pill-${recipe.id}`}
                    className="xianxia-btn xianxia-btn-jade"
                    disabled={!canCraft}
                    onClick={() => gameStore.craftAlchemy(recipe.id)}
                    style={{ width: '100%', fontSize: '0.8rem' }}
                  >
                    Chế luyện
                  </button>
                </InkCard>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'forge' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="forge-panel">
          <InkCard
            title="Phòng Luyện Khí"
            extra={<span style={{ color: '#64b0dc', fontSize: '0.82rem' }}>Luyện Khí Cấp {forgeRank.level} (+{forgeRank.rateUp}% Phẩm Chất)</span>}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <ForgeAnvilSvg active={true} size={86} />
              <div style={{ flex: 1, minWidth: '200px' }}>
                <div style={{ fontSize: '0.8rem', marginBottom: '4px' }}>
                  Kinh nghiệm Luyện Khí: <strong>{state.craft.forgeExp} / {forgeRank.expReq}</strong>
                </div>
                <div className="qi-bar-track">
                  <div
                    className="qi-bar-fill"
                    style={{
                      width: `${Math.min(100, (state.craft.forgeExp / forgeRank.expReq) * 100)}%`,
                      background: '#64b0dc',
                    }}
                  />
                </div>
                <div style={{ fontSize: '0.74rem', color: '#e2d4b0', marginTop: '4px' }}>
                  10% Đốn Ngộ (×2 EXP) · 10% Hoàn Nguyên Liệu · Đã rèn: {state.craft.totalItemsForged} món
                </div>
              </div>
            </div>
          </InkCard>

          <div className="xianxia-grid-2">
            {FORGE_RECIPES.map((recipe) => {
              const hasMaterials = recipe.materials.every(
                (m) => countInventoryItem(state.inventory, m.itemId) >= m.count,
              );
              const canForge = hasMaterials && state.currencies.linhThach >= recipe.linhThachCost;
              const slotLabel =
                recipe.slotType === 'weapon'
                  ? 'Vũ Khí'
                  : recipe.slotType === 'armor'
                    ? 'Hộ Giáp'
                    : recipe.slotType === 'accessory'
                      ? 'Sức Phẩm'
                      : 'Pháp Bảo';

              return (
                <InkCard
                  key={recipe.recipeId}
                  title={recipe.name}
                  extra={<span className="currency-pill">{slotLabel} · Giai {recipe.rank}</span>}
                >
                  <div style={{ fontSize: '0.76rem', color: '#e2d4b0', marginBottom: '6px' }}>
                    {recipe.description}
                  </div>
                  <div style={{ fontSize: '0.75rem', marginBottom: '8px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span>
                      Chi phí: <strong>{formatXianxiaNumber(recipe.linhThachCost)} Linh Thạch</strong>
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {recipe.materials.map((m) => {
                        const have = countInventoryItem(state.inventory, m.itemId);
                        return (
                          <span key={m.itemId} style={{ color: have >= m.count ? '#81c156' : '#f87171' }}>
                            {getItemInfo(m.itemId).name}: {have}/{m.count}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`forge-equip-${recipe.recipeId}`}
                    className="xianxia-btn"
                    disabled={!canForge}
                    onClick={() => gameStore.forgeEquip(recipe.recipeId)}
                    style={{ width: '100%', fontSize: '0.8rem' }}
                  >
                    Chế luyện
                  </button>
                </InkCard>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'plant' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="garden-panel">
          <InkCard title="Vườn Thuốc — Chọn Hạt Giống">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {SEED_IDS.map((sid) => {
                const seedDef = ITEMS_CATALOG[sid];
                const count = countInventoryItem(state.inventory, sid);
                const selected = selectedSeedId === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    data-testid={`select-seed-${sid}`}
                    className={`xianxia-btn ${selected ? '' : 'xianxia-btn-ink'}`}
                    onClick={() => setSelectedSeedId(sid)}
                    style={{ fontSize: '0.78rem' }}
                  >
                    {seedDef?.name} ({seedDef?.growTimeSec}s) · Túi: {count}
                  </button>
                );
              })}
            </div>
          </InkCard>

          <div className="xianxia-grid-3">
            {state.house.plots.map((plot) => {
              const status: 'locked' | 'empty' | 'growing' | 'ready' = !plot.unlocked
                ? 'locked'
                : plot.seedId === null
                  ? 'empty'
                  : plot.ready
                    ? 'ready'
                    : 'growing';

              const elapsedMs =
                plot.plantedAt !== null ? Math.max(0, nowMs - plot.plantedAt + plot.acceleratedMs) : 0;
              const progressPct =
                plot.durationMs > 0 ? Math.min(100, (elapsedMs / plot.durationMs) * 100) : 0;
              const remSec =
                plot.durationMs > 0 ? Math.max(0, Math.ceil((plot.durationMs - elapsedMs) / 1000)) : 0;
              const seedInfo = plot.seedId ? ITEMS_CATALOG[plot.seedId] : null;
              const unlockCost = plot.index * 300;

              return (
                <InkCard
                  key={plot.index}
                  title={`Ô Linh Điền #${plot.index + 1}`}
                  extra={
                    status === 'ready' ? (
                      <span style={{ color: '#81c156', fontWeight: 700, fontSize: '0.76rem' }}>Chín Muồi</span>
                    ) : status === 'growing' ? (
                      <span style={{ color: '#64b0dc', fontSize: '0.76rem' }}>{remSec}s</span>
                    ) : null
                  }
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <HerbPlotSvg status={status} progressPct={progressPct} seedId={plot.seedId} size={82} />

                    {status === 'locked' && (
                      <button
                        type="button"
                        data-testid={`unlock-plot-${plot.index}`}
                        className="xianxia-btn"
                        disabled={state.currencies.linhThach < unlockCost}
                        onClick={() => gameStore.unlockGardenPlot(plot.index)}
                        style={{ width: '100%', fontSize: '0.78rem' }}
                      >
                        Khai Mở ({unlockCost} LT)
                      </button>
                    )}

                    {status === 'empty' && (
                      <button
                        type="button"
                        data-testid={`plant-plot-${plot.index}`}
                        className="xianxia-btn xianxia-btn-jade"
                        disabled={countInventoryItem(state.inventory, selectedSeedId) < 1}
                        onClick={() => gameStore.plantSeed(plot.index, selectedSeedId)}
                        style={{ width: '100%', fontSize: '0.78rem' }}
                      >
                        Gieo Hạt
                      </button>
                    )}

                    {status === 'growing' && (
                      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ fontSize: '0.74rem', textAlign: 'center', color: '#e2d4b0' }}>
                          {seedInfo?.name} ({Math.round(progressPct)}%)
                        </div>
                        <div className="qi-bar-track">
                          <div className="qi-bar-fill" style={{ width: `${progressPct}%`, background: '#81c156' }} />
                        </div>
                        <button
                          type="button"
                          data-testid={`water-plot-${plot.index}`}
                          className="xianxia-btn xianxia-btn-ink"
                          onClick={() => gameStore.waterPlot(plot.index)}
                          style={{ width: '100%', fontSize: '0.76rem' }}
                        >
                          Tưới Linh Thủy (-15s)
                        </button>
                      </div>
                    )}

                    {status === 'ready' && (
                      <button
                        type="button"
                        data-testid={`harvest-plot-${plot.index}`}
                        className="xianxia-btn"
                        onClick={() => gameStore.harvestPlot(plot.index)}
                        style={{ width: '100%', fontSize: '0.8rem' }}
                      >
                        Thu Hoạch
                      </button>
                    )}
                  </div>
                </InkCard>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'energy' && (
        <InkCard title="Tụ Linh Trận — Động Phủ Địa Mạch" extra={`Cấp ${state.house.energyLevel}`}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '16px' }}>
            <AshramPavilionSvg energyLevel={state.house.energyLevel} path={activePath} size={240} />
            <div style={{ flex: 1, minWidth: '220px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '0.85rem' }}>
                Mật độ Linh Khí hiện tại:{' '}
                <strong style={{ color: '#8fd3be' }} data-testid="house-energy-value">
                  {state.house.houseEnergy}
                </strong>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#e2d4b0' }}>
                Hiệu suất hấp thu: <strong>{state.house.absorbPct}%</strong> · Cộng hưởng tổng:{' '}
                <strong>+{derived.exp_rate_bonus_pct}%</strong>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#e2d4b0' }}>
                Nâng cấp kế tiếp tăng +45 Linh Khí Động Phủ, giúp tăng trực tiếp tốc độ Thổ Nạp và treo máy.
              </div>
              <button
                type="button"
                data-testid="upgrade-energy-btn"
                className="xianxia-btn"
                disabled={state.currencies.linhThach < energyUpgradeCost}
                onClick={() => gameStore.upgradeHouseEnergy()}
                style={{ alignSelf: 'flex-start' }}
              >
                Nâng Cấp Tụ Linh Trận ({formatXianxiaNumber(energyUpgradeCost)} Linh Thạch)
              </button>
            </div>
          </div>
        </InkCard>
      )}
    </div>
  );
}
