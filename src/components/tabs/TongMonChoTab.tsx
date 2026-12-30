import {
  DAILY_QUESTS,
  SECT_LEVELS,
  SECT_SHOP_ITEMS,
  getItemInfo,
} from '../../data/items';
import { QUALITY_COLORS } from '../../data/palette';
import { gameStore } from '../../engine/useGameStore';
import type { GameState, TongMonSubTab } from '../../types/game';
import { InkCard, QualityBadge, formatXianxiaNumber } from '../common/UiPrimitives';
import { ItemIconSvg } from '../svg/XianxiaArt';

export interface TongMonChoTabProps {
  state: GameState;
  subTab: TongMonSubTab;
  onSelectSubTab: (sub: TongMonSubTab) => void;
}

const SUB_TABS: Array<{ id: TongMonSubTab; label: string }> = [
  { id: 'gang', label: 'Tông Môn' },
  { id: 'quest', label: 'Nhiệm Vụ' },
  { id: 'shop', label: 'Khu Chợ' },
];

export function TongMonChoTab({ state, subTab, onSelectSubTab }: TongMonChoTabProps) {
  const sectDef = SECT_LEVELS.find((s) => s.level === state.sect.sectLevel) ?? SECT_LEVELS[0];
  const refreshCost = state.market.refreshCount === 0 ? 0 : 50;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="tong-mon-tab">
      <div className="subtab-strip" role="tablist" aria-label="Tông Môn và Khu Chợ">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={subTab === t.id}
            data-testid={`tongmon-sub-${t.id}`}
            className={`subtab-btn${subTab === t.id ? ' active' : ''}`}
            onClick={() => onSelectSubTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'gang' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="sect-panel">
          <InkCard
            title={sectDef.name}
            extra={<span style={{ color: '#ebc046', fontSize: '0.82rem' }}>Tông Môn Cấp {sectDef.level}/10</span>}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '0.8rem' }}>
                Kinh nghiệm Tông Môn: <strong>{state.sect.sectExp} / {sectDef.expRequired}</strong>
              </div>
              <div className="qi-bar-track">
                <div
                  className="qi-bar-fill"
                  style={{
                    width: `${Math.min(100, (state.sect.sectExp / sectDef.expRequired) * 100)}%`,
                    background: '#ebc046',
                  }}
                />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.78rem', color: '#e2d4b0' }}>
                <span>Phúc lợi Tông Môn: <strong style={{ color: '#81c156' }}>+{sectDef.qiBonusPct}% Tu Luyện · +{sectDef.attackBonusPct}% Công Kích</strong></span>
                <span>Cống Hiến: <strong style={{ color: '#ebc046' }}>{state.currencies.sectContribution}</strong></span>
                <span>Sự Vụ Lệnh: <strong style={{ color: '#8fd3be' }}>{state.currencies.suVuLenh}</strong></span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                <button
                  type="button"
                  data-testid="donate-lt-btn"
                  className="xianxia-btn"
                  disabled={state.currencies.linhThach < 200}
                  onClick={() => gameStore.donateSect('lt')}
                  style={{ fontSize: '0.78rem' }}
                >
                  Đóng góp 200 Linh Thạch (+30 Cống Hiến, +1 Lệnh)
                </button>
                <button
                  type="button"
                  data-testid="donate-cd-btn"
                  className="xianxia-btn xianxia-btn-jade"
                  disabled={state.currencies.coDuyen < 20}
                  onClick={() => gameStore.donateSect('cd')}
                  style={{ fontSize: '0.78rem' }}
                >
                  Đóng góp 20 Cơ Duyên (+100 Cống Hiến, +2 Lệnh)
                </button>
              </div>
            </div>
          </InkCard>

          <InkCard title="Tàng Kinh Các — Đổi Bảo Vật Tông Môn">
            <div className="xianxia-grid-2">
              {SECT_SHOP_ITEMS.map((item) => {
                const canBuy =
                  state.sect.sectLevel >= item.reqSectLevel &&
                  state.currencies.sectContribution >= item.costContribution &&
                  state.currencies.suVuLenh >= item.costSuVuLenh;
                return (
                  <div
                    key={item.id}
                    style={{
                      padding: '10px',
                      borderRadius: '8px',
                      background: 'rgba(16, 23, 30, 0.78)',
                      border: `1px solid ${QUALITY_COLORS[item.quality]}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ color: QUALITY_COLORS[item.quality], fontSize: '0.84rem' }}>
                        {item.name} ×{item.quantity}
                      </strong>
                      <QualityBadge quality={item.quality} />
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#e2d4b0' }}>{item.description}</div>
                    <div style={{ fontSize: '0.73rem', color: '#bababa' }}>
                      Giá: {item.costContribution} Cống Hiến
                      {item.costSuVuLenh > 0 ? ` + ${item.costSuVuLenh} Sự Vụ Lệnh` : ''} · Yêu cầu Tông Môn Cấp{' '}
                      {item.reqSectLevel}
                    </div>
                    <button
                      type="button"
                      data-testid={`buy-sect-${item.id}`}
                      className="xianxia-btn"
                      disabled={!canBuy}
                      onClick={() => gameStore.buySectShopItem(item.id)}
                      style={{ fontSize: '0.76rem' }}
                    >
                      Đổi Bảo Vật
                    </button>
                  </div>
                );
              })}
            </div>
          </InkCard>
        </div>
      )}

      {subTab === 'quest' && (
        <InkCard title="Nhiệm Vụ Hằng Ngày" data-testid="quest-panel">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {DAILY_QUESTS.map((q) => {
              const progress = state.quests[q.metric];
              const claimed = state.quests.claimedIds.includes(q.id);
              const done = progress >= q.target;

              return (
                <div
                  key={q.id}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    background: 'rgba(16, 23, 30, 0.78)',
                    border: '1px solid rgba(214, 166, 79, 0.3)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#efe5cc' }}>{q.title}</div>
                    <div style={{ fontSize: '0.74rem', color: '#e2d4b0', marginTop: '2px' }}>
                      Tiến độ: <strong>{Math.min(progress, q.target)} / {q.target}</strong> · Thưởng:{' '}
                      {q.rewardLinhThach} LT, {q.rewardCoDuyen} Cơ Duyên, {q.rewardCongPhapDiem} Công Pháp Điểm
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`claim-quest-${q.id}`}
                    className="xianxia-btn xianxia-btn-jade"
                    disabled={!done || claimed}
                    onClick={() => gameStore.claimQuest(q.id)}
                    style={{ fontSize: '0.76rem' }}
                  >
                    {claimed ? 'Đã Nhận' : done ? 'Nhận Thưởng' : 'Chưa Xong'}
                  </button>
                </div>
              );
            })}
          </div>
        </InkCard>
      )}

      {subTab === 'shop' && (
        <InkCard
          title="Khu Chợ — Phường Thị & Thiên Cơ Các"
          extra={
            <button
              type="button"
              data-testid="refresh-market-btn"
              className="xianxia-btn"
              disabled={state.currencies.linhThach < refreshCost}
              onClick={() => gameStore.refreshMarket()}
              style={{ fontSize: '0.76rem', padding: '4px 10px' }}
            >
              Làm mới ({refreshCost === 0 ? 'Miễn Phí' : `${refreshCost} LT`})
            </button>
          }
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.78rem', marginBottom: '10px', color: '#e2d4b0' }}>
            <span>Linh Thạch: <strong style={{ color: '#64b0dc' }}>{formatXianxiaNumber(state.currencies.linhThach)}</strong></span>
            <span>Cơ Duyên: <strong style={{ color: '#ebc046' }}>{formatXianxiaNumber(state.currencies.coDuyen)}</strong></span>
            <span>Thiên Cơ Thạch: <strong style={{ color: '#b86efb' }}>{state.currencies.thienCoThach}</strong></span>
          </div>

          <div className="xianxia-grid-2" data-testid="market-deals-grid">
            {state.market.deals.map((deal) => {
              const dealInfo = getItemInfo(deal.itemId);
              const currLabel =
                deal.currency === 'linh_thach'
                  ? 'Linh Thạch'
                  : deal.currency === 'co_duyen'
                    ? 'Cơ Duyên'
                    : 'Thiên Cơ Thạch';

              return (
                <div
                  key={deal.id}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    background: 'rgba(16, 23, 30, 0.78)',
                    border: `1px solid ${QUALITY_COLORS[deal.quality]}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    opacity: deal.purchased ? 0.55 : 1,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <ItemIconSvg
                      itemId={deal.itemId}
                      category={dealInfo?.category ?? 'material'}
                      quality={deal.quality}
                      size={40}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: QUALITY_COLORS[deal.quality] }}>
                        {deal.name} ×{deal.quantity}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: '#e2d4b0' }}>
                        {deal.price} {currLabel}
                        {deal.discountPct ? ` (-${deal.discountPct}%)` : ''}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid={`buy-deal-${deal.id}`}
                    className="xianxia-btn"
                    disabled={deal.purchased}
                    onClick={() => gameStore.buyMarketDeal(deal.id)}
                    style={{ fontSize: '0.76rem', padding: '5px 10px', whiteSpace: 'nowrap' }}
                  >
                    {deal.purchased ? 'Đã Mua' : 'Mua'}
                  </button>
                </div>
              );
            })}
          </div>
        </InkCard>
      )}
    </div>
  );
}
