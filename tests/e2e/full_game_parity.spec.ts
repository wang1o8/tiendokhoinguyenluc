import { expect, test, type Page } from '@playwright/test';
import type { GameEvent } from '../../src/types/events';

async function getDebugEvents(page: Page): Promise<GameEvent[]> {
  return page.evaluate(() => window.__GAME_DEBUG__?.getEvents() ?? []);
}

async function clearDebugEvents(page: Page): Promise<void> {
  await page.evaluate(() => window.__GAME_DEBUG__?.clearEvents());
}

test.describe('Nhất Niệm Tiêu Dao — Full Web Reconstruction Parity E2E', () => {
  test('exercises full gameplay loop, Vietnamese UI, const.lua palette, canvas VFX, audio cues, Độ Kiếp, offline reload & responsive layouts', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // Clean boot
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // 1. Boot & CreateDaoModal
    await expect(page.getByText('Khai Mở Tiên Lộ — Nhất Niệm Tiêu Dao')).toBeVisible();
    const bootEvents = await getDebugEvents(page);
    expect(bootEvents.some((e) => e.type === 'BGM' && e.cue === 'BGM_CharaCreate')).toBe(true);

    // Check responsive layout on CreateDaoModal
    const overflowBoot = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(overflowBoot).toBe(true);

    await page.getByTestId('dao-name-input').fill('Lâm Phong');
    await page.getByTestId('gender-female-btn').click();
    await page.getByTestId('gender-male-btn').click();
    await page.getByTestId('path-fa-btn').click();
    await page.getByTestId('path-ti-btn').click();

    await clearDebugEvents(page);
    await page.getByTestId('create-dao-confirm').click();

    await expect(page.getByTestId('top-hud')).toBeVisible();
    await expect(page.getByTestId('hud-dao-name')).toHaveText('Lâm Phong');

    const createEvents = await getDebugEvents(page);
    expect(createEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_NameConfirm_fb')).toBe(true);
    expect(createEvents.some((e) => e.type === 'SFX' && e.cue === 'SFX_Cloud')).toBe(true);

    // Official Vietnamese labels check
    await expect(page.getByTestId('dock-dong_phu')).toContainText('Động Phủ');
    await expect(page.getByTestId('dock-bi_canh')).toContainText('Bí Cảnh');
    await expect(page.getByTestId('yunqi-btn')).toContainText('Thổ Nạp');

    // 2. Động Phủ: Phòng Tu Luyện (Thổ Nạp, Đột Phá, Tụ Linh Trận)
    await clearDebugEvents(page);
    await page.getByTestId('yunqi-btn').click();
    const yunqiEvents = await getDebugEvents(page);
    expect(yunqiEvents.some((e) => e.type === 'SFX' && e.cue === 'SFX_yunqi_fb')).toBe(true);
    expect(yunqiEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_tunaCollect')).toBe(true);

    // Advance 3s to ensure Lv 1 exp >= 2 and attempt Stage 1 -> Stage 2 breakthrough (SFX_datupo)
    await page.evaluate(() => window.__GAME_DEBUG__?.advanceTimeMs(3000));
    await clearDebugEvents(page);
    await page.getByTestId('breakthrough-btn').click();
    const btEvents = await getDebugEvents(page);
    expect(btEvents.some((e) => e.type === 'SFX' && e.cue === 'SFX_datupo')).toBe(true);
    expect(btEvents.some((e) => e.type === 'SFX' && e.cue === 'SFX_tupoSuccess_fb')).toBe(true);
    await expect(page.getByTestId('top-hud')).toContainText('Thông Mạch Tầng 1');

    // Advance 8s for Lv 2 -> Lv 3 minor breakthrough (SFX_xiaotupo)
    await page.evaluate(() => window.__GAME_DEBUG__?.advanceTimeMs(8000));
    await clearDebugEvents(page);
    await page.getByTestId('breakthrough-btn').click();
    const bt2Events = await getDebugEvents(page);
    expect(bt2Events.some((e) => e.type === 'SFX' && e.cue === 'SFX_xiaotupo')).toBe(true);
    expect(bt2Events.some((e) => e.type === 'SFX' && e.cue === 'SFX_tupoSuccess_fb')).toBe(true);
    await expect(page.getByTestId('top-hud')).toContainText('Thông Mạch Tầng 2');

    // Tụ Linh Trận upgrade
    await page.getByTestId('dongphu-sub-energy').click();
    await expect(page.getByTestId('house-energy-value')).toHaveText('130');
    await page.getByTestId('upgrade-energy-btn').click();
    await expect(page.getByTestId('house-energy-value')).toHaveText('175');

    // 3. Vườn Thuốc: Plant -> advanceTimeMs(35000) -> Harvest
    await clearDebugEvents(page);
    await page.getByTestId('dongphu-sub-plant').click();
    await expect(page.getByTestId('garden-panel')).toBeVisible();
    const gardenNavEvents = await getDebugEvents(page);
    expect(gardenNavEvents.some((e) => e.type === 'AMB' && e.cue === 'Amb_Garden_loop')).toBe(true);

    await clearDebugEvents(page);
    await page.getByTestId('plant-plot-0').click();
    const plantEvents = await getDebugEvents(page);
    expect(plantEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_Crop_fb')).toBe(true);

    await page.evaluate(() => window.__GAME_DEBUG__?.advanceTimeMs(35000));
    await clearDebugEvents(page);
    await page.getByTestId('harvest-plot-0').click();
    const harvestEvents = await getDebugEvents(page);
    expect(harvestEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_Harvest_fb')).toBe(true);

    // 4. Luyện đan & Luyện Khí + const.lua hex color check
    await page.getByTestId('dongphu-sub-drug').click();
    await expect(page.getByTestId('alchemy-panel')).toBeVisible();

    // Check const.lua quality hex color rendered in DOM (e.g. green #81c156 -> rgb(129, 193, 86))
    const greenColor = await page
      .getByTestId('alchemy-panel')
      .locator('span', { hasText: 'Hồi Linh Đan' })
      .first()
      .evaluate((el) => getComputedStyle(el).color);
    expect(greenColor).toBe('rgb(129, 193, 86)');

    await page.evaluate(() => window.__GAME_DEBUG__?.setSeed(7));
    await clearDebugEvents(page);
    await page.getByTestId('craft-pill-19').click();
    const alchemyEvents = await getDebugEvents(page);
    expect(alchemyEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_liandanNormal_fb')).toBe(true);
    expect(
      alchemyEvents.some((e) => e.type === 'VFX' && e.effect.startsWith('ef_UI_jilian_')),
    ).toBe(true);

    await page.getByTestId('dongphu-sub-forge').click();
    await expect(page.getByTestId('forge-panel')).toBeVisible();
    await clearDebugEvents(page);
    await page.getByTestId('forge-equip-1').click(); // Kiếm Ấn Thú
    await page.getByTestId('forge-equip-3').click(); // Giáp Gấu (to dismantle later)
    const forgeEvents = await getDebugEvents(page);
    expect(forgeEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_forgeNormal_fb')).toBe(true);

    // 5. Nhân Vật: CombatPowerModal, Equip, Thần Thông, Công Pháp, Túi Bí Cảnh
    await page.getByTestId('combat-power-btn').click();
    await expect(page.getByTestId('combat-power-modal')).toBeVisible();
    await expect(page.getByTestId('combat-power-modal')).toContainText('baseCapacity');
    await expect(page.getByTestId('combat-power-modal')).toContainText('levelFixCapacity');
    await expect(page.getByTestId('combat-power-modal')).toContainText('percentCapacity');
    await page.getByRole('button', { name: 'Đóng' }).click();
    await expect(page.getByTestId('combat-power-modal')).toBeHidden();

    await page.getByTestId('dock-nhan_vat').click();
    await page.getByTestId('nhanvat-sub-baggage').click();
    await expect(page.getByTestId('baggage-panel')).toBeVisible();

    // Equip forged Kiếm Ấn Thú (30601)
    await clearDebugEvents(page);
    await page.getByTestId('equip-item-30601').first().click();
    const equipEvents = await getDebugEvents(page);
    expect(equipEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_ItemEquip_fb')).toBe(true);

    // Non-equip material (62097) must NOT have dismantle button; forged equip (30801) DOES
    await expect(page.getByTestId('dismantle-item-62097')).toHaveCount(0);
    await page.getByTestId('dismantle-item-30801').first().click();
    await page.getByTestId('sell-item-62097').first().click();
    // Use Hồi Linh Đan (63801)
    await clearDebugEvents(page);
    await page.getByTestId('use-item-63801').first().click();
    const useEvents = await getDebugEvents(page);
    expect(useEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_TakePill_fb')).toBe(true);

    // Thần Thông: upgrade success (2000) & insufficient-resource fail (3005)
    await page.getByTestId('nhanvat-sub-skill').click();
    await clearDebugEvents(page);
    await page.getByTestId('upgrade-skill-2000').click();
    await page.getByTestId('upgrade-skill-3005').click();
    const skillEvents = await getDebugEvents(page);
    expect(skillEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_SkillUp_fb')).toBe(true);
    expect(skillEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_SkillUpFail')).toBe(true);

    // Công Pháp: learn Trường Sinh Quyết (1001)
    await page.getByTestId('nhanvat-sub-inner_skill').click();
    await clearDebugEvents(page);
    await page.getByTestId('upgrade-inner-1001').click();
    const innerEvents = await getDebugEvents(page);
    expect(innerEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_gongfaLevelUp_1')).toBe(true);
    expect(innerEvents.some((e) => e.type === 'VFX' && e.effect === 'ef_UI_innerskill')).toBe(true);

    // 6. Bí Cảnh: Canvas delta, ANIM/DAMAGE/VFX/SFX, Pill CD, Boss Toggle
    await clearDebugEvents(page);
    await page.getByTestId('dock-bi_canh').click();
    await expect(page.getByTestId('bi-canh-tab')).toBeVisible();
    const mijinNavEvents = await getDebugEvents(page);
    expect(mijinNavEvents.some((e) => e.type === 'BGM' && e.cue === 'BGM_mijinLoop')).toBe(true);
    expect(mijinNavEvents.some((e) => e.type === 'AMB' && e.cue === 'Amb_mijin_loop')).toBe(true);
    expect(mijinNavEvents.some((e) => e.type === 'VFX' && e.effect === 'ef_yun_open')).toBe(true);

    const canvas = page.locator('canvas.bi-canh-canvas');
    await expect(canvas).toBeVisible();
    const frame1 = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
    expect(frame1.length).toBeGreaterThan(200);

    // Cast skill manually & advance simulation so animations + canvas frames update
    await clearDebugEvents(page);
    await page.getByTestId('cast-skill-slot-0').click();
    await page.evaluate(() => window.__GAME_DEBUG__?.advanceTimeMs(5000));
    await page.waitForTimeout(180);
    const frame2 = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
    expect(frame2).not.toBe(frame1);

    const combatEvents = await getDebugEvents(page);
    expect(combatEvents.some((e) => e.type === 'ANIM')).toBe(true);
    expect(combatEvents.some((e) => e.type === 'DAMAGE')).toBe(true);
    expect(
      combatEvents.some(
        (e) =>
          e.type === 'VFX' &&
          ['slash1', 'bullet_fist', 'fireball', 'hit1', 'hit_pong'].includes(e.effect),
      ),
    ).toBe(true);
    expect(
      combatEvents.some((e) => e.type === 'SFX' && e.cue.startsWith('sfx_skill_')),
    ).toBe(true);

    // Combat Pill quick-use & 20s CD
    await clearDebugEvents(page);
    await page.getByTestId('use-combat-pill-btn').click();
    const pillEvents = await getDebugEvents(page);
    expect(pillEvents.some((e) => e.type === 'SFX' && e.cue === 'UI_TakePill_fb')).toBe(true);
    await expect(page.getByTestId('use-combat-pill-btn')).toBeDisabled();

    // Boss toggle
    await clearDebugEvents(page);
    await page.getByTestId('toggle-boss-btn').click();
    const bossEvents = await getDebugEvents(page);
    expect(bossEvents.some((e) => e.type === 'BGM' && e.cue === 'BGM_BattleBoss')).toBe(true);

    // 7. Lịch Luyện: Trấn Yêu Tháp (Clear Floor 1 & Quét), Linh Thú, Cổ Bảo
    await clearDebugEvents(page);
    await page.getByTestId('dock-lich_luyen').click();
    await expect(page.getByTestId('tower-panel')).toBeVisible();
    await page.getByTestId('tower-challenge-btn').click();
    const towerNavEvents = await getDebugEvents(page);
    expect(towerNavEvents.some((e) => e.type === 'BGM' && e.cue === 'BGM_zhenyaota')).toBe(true);

    // Advance combat to clear Floor 1
    await page.evaluate(() => window.__GAME_DEBUG__?.advanceTimeMs(12000));
    const towerClearEvents = await getDebugEvents(page);
    expect(towerClearEvents.some((e) => e.type === 'VFX' && e.effect === 'ef_anim_shengli2')).toBe(
      true,
    );
    await expect(page.getByTestId('tower-panel')).toContainText('Cao nhất: Tầng 1');

    // Sweep
    await page.getByTestId('tower-sweep-btn').click();
    await expect(page.getByTestId('tower-sweep-btn')).toContainText('Đã Quét Hôm Nay');

    // Linh Thú
    await clearDebugEvents(page);
    await page.getByTestId('lichluyen-sub-pet').click();
    await expect(page.getByTestId('pet-panel')).toBeVisible();
    await expect(page.getByTestId('pet-panel')).toContainText('Ngọc Nhãn Hồ');
    const petEvents = await getDebugEvents(page);
    expect(petEvents.some((e) => e.type === 'BGM' && e.cue === 'BGM_lingshou_Main')).toBe(true);
    expect(petEvents.some((e) => e.type === 'AMB' && e.cue === 'Amb_lingshou_loop')).toBe(true);

    await page.getByTestId('unlock-pet-81002').click();
    await page.getByTestId('feed-pet-stone-81002').click();
    await expect(page.getByTestId('pet-panel')).toContainText('Huyền Linh Quy');

    // Cổ Bảo & Tứ Tượng synergy
    await page.getByTestId('lichluyen-sub-gubao').click();
    await expect(page.getByTestId('gubao-panel')).toBeVisible();
    await expect(page.getByTestId('tutuong-synergy-badge')).toContainText('Bộ Tứ Tượng: 0/4');
    await page.getByTestId('acquire-gubao-91006').click(); // 70 Cơ Duyên

    // 8. Tông Môn & Khu Chợ
    await clearDebugEvents(page);
    await page.getByTestId('dock-tong_mon').click();
    await expect(page.getByTestId('sect-panel')).toBeVisible();
    const sectEvents = await getDebugEvents(page);
    expect(sectEvents.some((e) => e.type === 'BGM' && e.cue === 'BGM_TownFirstEnter')).toBe(true);

    await page.getByTestId('donate-lt-btn').click();
    await page.getByTestId('buy-sect-1').click();

    await page.getByTestId('tongmon-sub-quest').click();
    await expect(page.getByText('Nhiệm Vụ Hằng Ngày')).toBeVisible();
    await expect(page.getByTestId('claim-quest-q_harvest')).toBeVisible();
    // Claim any ready quests (grants Linh Thạch, Cơ Duyên, Công Pháp Điểm)
    for (const qId of ['q_harvest', 'q_forge', 'q_craft_pill', 'q_slay', 'q_yunqi']) {
      const qBtn = page.getByTestId(`claim-quest-${qId}`);
      if (await qBtn.isEnabled()) {
        await qBtn.click();
      }
    }

    await page.getByTestId('tongmon-sub-shop').click();
    await page.getByTestId('refresh-market-btn').click();
    const firstDealBtn = page.locator('[data-testid^="buy-deal-"]').first();
    await firstDealBtn.click();

    // 9. Major Lv 15 Độ Kiếp (All 9 Thunder Strikes)
    // Set realm to Lv 14 subLayer 3, clear Tower Floors 2..5 to earn Công Pháp Điểm, level Trường Sinh Quyết (1001) >= Lv 5 so player survives 9 strikes
    await page.evaluate(() => window.__GAME_DEBUG__?.setRealmForTest?.('ti', 14, 3));
    await page.getByTestId('dock-lich_luyen').click();
    await page.getByTestId('lichluyen-sub-tower').click();
    for (let f = 2; f <= 5; f++) {
      await page.getByTestId('tower-floor-input').fill(String(f));
      await page.getByTestId('tower-challenge-btn').click();
      await page.evaluate(() => window.__GAME_DEBUG__?.advanceTimeMs(3000));
    }

    await page.getByTestId('dock-nhan_vat').click();
    await page.getByTestId('nhanvat-sub-inner_skill').click();
    for (let i = 0; i < 6; i++) {
      const btn = page.getByTestId('upgrade-inner-1001');
      if (await btn.isEnabled()) {
        await btn.click();
      }
    }
    // Fill Lv 14 subLayer 3 exp via time chunks (< 600s each so cultivation ticks directly)
    await page.evaluate(() => {
      for (let i = 0; i < 8; i++) {
        window.__GAME_DEBUG__?.advanceTimeMs(500_000);
      }
    });

    await page.getByTestId('dock-dong_phu').click();
    await page.getByTestId('dongphu-sub-ashram').click();
    await expect(page.getByTestId('breakthrough-btn')).toContainText('Độ Kiếp');

    await clearDebugEvents(page);
    await page.getByTestId('breakthrough-btn').click();
    await expect(page.getByTestId('tribulation-modal')).toBeVisible();
    // Verify auto-strike timer advances past the 500ms + 600ms strikes (>= 4 / 9) without being starved by 500ms loop
    await expect(page.getByTestId('tribulation-strike-progress')).toContainText('4 / 9', {
      timeout: 5000,
    });
    await page.getByTestId('tribulation-resolve-btn').click();

    await expect(page.getByTestId('tribulation-strike-progress')).toContainText('9 / 9');
    await expect(page.getByTestId('tribulation-outcome')).toContainText('Độ Kiếp Thành Công');

    const tribEvents = await getDebugEvents(page);
    expect(tribEvents.some((e) => e.type === 'AMB' && e.cue === 'Amb_dujie_loop')).toBe(true);
    for (let s = 1; s <= 9; s++) {
      expect(tribEvents.some((e) => e.type === 'SFX' && e.cue === `SFX_Thunder_fb_${s}`)).toBe(
        true,
      );
    }

    await page.getByTestId('tribulation-dismiss-btn').click();
    await expect(page.getByTestId('tribulation-modal')).toBeHidden();
    await expect(page.getByTestId('top-hud')).toContainText('Luyện Phủ Sơ Kỳ');

    // 10. Offline Reload & Persistence
    await page.getByTestId('save-now-btn').click();
    await page.evaluate(() => {
      const key = 'nhat_niem_tieu_dao_save_v1';
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.lastTickAt = Date.now() - 4 * 3600 * 1000;
        localStorage.setItem(key, JSON.stringify(parsed));
      }
    });

    await page.reload();
    await expect(page.getByTestId('offline-reward-modal')).toBeVisible();
    const daoNienBeforeClaim = await page.getByTestId('hud-dao-nien').textContent();

    await clearDebugEvents(page);
    await page.getByTestId('offline-orb-0').click({ force: true });
    const orbEvents = await getDebugEvents(page);
    expect(
      orbEvents.some((e) => e.type === 'SFX' && e.cue.startsWith('UI_RewardOfflineExp_0')),
    ).toBe(true);

    await page.getByTestId('claim-all-offline-btn').click();
    await expect(page.getByTestId('offline-reward-modal')).toBeHidden();
    const daoNienAfterClaim = await page.getByTestId('hud-dao-nien').textContent();
    expect(daoNienAfterClaim).not.toBe(daoNienBeforeClaim);

    // Reload again to confirm persistence
    await page.reload();
    await expect(page.getByTestId('offline-reward-modal')).toBeHidden();
    await expect(page.getByTestId('hud-dao-name')).toHaveText('Lâm Phong');
    await expect(page.getByTestId('top-hud')).toContainText('Luyện Phủ Sơ Kỳ');

    // 11. Responsive Overflow Check: Desktop (1280x800) & Mobile (390x844)
    await page.setViewportSize({ width: 1280, height: 800 });
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(desktopOverflow).toBe(true);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(100);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(mobileOverflow).toBe(true);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
