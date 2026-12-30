import { useEffect, useRef } from 'react';
import {
  BG_ASSETS,
  VFX_ASSETS,
  getEnemySpritePath,
  getPetSpritePath,
  getPlayerPortrait,
} from '../../data/assets';
import { THEME_TOKENS } from '../../data/palette';
import type { AnimState, GameEvent } from '../../types/events';
import type {
  CombatSnapshot,
  CultivationPath,
  Gender,
  TribulationState,
} from '../../types/game';

export type StageMode = 'dong_phu' | 'combat' | 'tribulation';

export interface CombatStageCanvasProps {
  mode: StageMode;
  path: CultivationPath;
  gender: Gender;
  playerLevel?: number;
  combat?: CombatSnapshot;
  tribulation?: TribulationState | null;
  activePetId?: number | null;
  events?: GameEvent[];
  width?: number;
  height?: number;
  className?: string;
}

interface Projectile {
  kind: 'bullet_fist' | 'fireball' | 'yujian';
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number;
  speed: number;
  color: string;
}

interface BurstEffect {
  kind:
    | 'slash1'
    | 'slash2'
    | 'thunder1'
    | 'hit_pong'
    | 'hit1'
    | 'hit2'
    | 'explode'
    | 'charge_red'
    | 'attack_buff'
    | 'breakthrough'
    | 'victory'
    | 'defeat'
    | 'yun_open'
    | 'yun_close';
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  scale: number;
}

interface ActorAnim {
  state: AnimState;
  until: number;
}

function formatCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e8) return `${(n / 1e8).toFixed(1)} Ức`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(1)} Tr`;
  if (abs >= 1e4) return `${(n / 1e4).toFixed(1)} Vạn`;
  return Math.round(n).toLocaleString('vi-VN');
}

const imageCache = new Map<string, HTMLImageElement>();

function getCachedImage(src: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  alpha = 1
): void {
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = w / h;
  let dw = w;
  let dh = h;
  let dx = 0;
  let dy = 0;
  if (ir > cr) {
    dw = h * ir;
    dx = (w - dw) * 0.5;
  } else {
    dh = w / ir;
    dy = (h - dh) * 0.5;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

export function CombatStageCanvas({
  mode,
  path,
  gender,
  playerLevel = 1,
  combat,
  tribulation,
  activePetId = null,
  events = [],
  width = 640,
  height = 300,
  className,
}: CombatStageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const seenEventsRef = useRef<WeakSet<GameEvent>>(new WeakSet());

  const simRef = useRef<{
    playerAnim: ActorAnim;
    enemyAnim: ActorAnim;
    petAnim: ActorAnim;
    projectiles: Projectile[];
    bursts: BurstEffect[];
    particles: Particle[];
    floatTexts: FloatingText[];
    ambientMotes: Array<{ x: number; y: number; r: number; spd: number; phase: number }>;
  }>({
    playerAnim: { state: 'meditating', until: 0 },
    enemyAnim: { state: 'meditating', until: 0 },
    petAnim: { state: 'meditating', until: 0 },
    projectiles: [],
    bursts: [],
    particles: [],
    floatTexts: [],
    ambientMotes: Array.from({ length: 24 }, (_, i) => ({
      x: ((i * 53) % 620) + 10,
      y: ((i * 37) % 240) + 30,
      r: 1.4 + (i % 3) * 0.8,
      spd: 0.25 + (i % 5) * 0.12,
      phase: i * 0.7,
    })),
  });

  const propsRef = useRef({
    mode,
    path,
    gender,
    playerLevel,
    combat,
    tribulation,
    activePetId,
    width,
    height,
  });
  propsRef.current = {
    mode,
    path,
    gender,
    playerLevel,
    combat,
    tribulation,
    activePetId,
    width,
    height,
  };

  // Ingest newly pushed GameEvents into canvas animations/VFX
  useEffect(() => {
    const sim = simRef.current;
    const seen = seenEventsRef.current;
    const nowPerf = performance.now();
    const w = propsRef.current.width;
    const h = propsRef.current.height;
    const isCombat = propsRef.current.mode === 'combat';
    const playerX = isCombat ? w * 0.24 : w * 0.5;
    const playerY = h * 0.64;
    const enemyX = w * 0.76;
    const enemyY = h * 0.62;
    const petX = w * 0.13;
    const petY = h * 0.72;

    const unseen: GameEvent[] = [];
    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i];
      if (seen.has(ev)) break;
      unseen.push(ev);
      if (unseen.length >= 24) break;
    }
    unseen.reverse();

    for (const ev of unseen) {
      seen.add(ev);
      if (ev.type === 'ANIM') {
        const dur =
          ev.state === 'breakthrough' || ev.state === 'tribulation'
            ? 1400
            : ev.state === 'die'
              ? 1200
              : 550;
        if (ev.target === 'player') {
          sim.playerAnim = { state: ev.state, until: nowPerf + dur };
        } else if (ev.target === 'enemy') {
          sim.enemyAnim = { state: ev.state, until: nowPerf + dur };
        } else if (ev.target === 'pet') {
          sim.petAnim = { state: ev.state, until: nowPerf + dur };
        }
      } else if (ev.type === 'VFX') {
        const eff = ev.effect;
        if (eff === 'bullet_fist' || eff === 'fireball' || eff === 'yujian') {
          sim.projectiles.push({
            kind: eff,
            x: playerX + 18,
            y: playerY - 22,
            tx: isCombat ? enemyX - 10 : playerX + 140,
            ty: isCombat ? enemyY - 24 : playerY - 60,
            progress: 0,
            speed: eff === 'yujian' ? 0.08 : 0.065,
            color: eff === 'fireball' ? '#f97316' : eff === 'yujian' ? '#64b0dc' : '#ebc046',
          });
        } else if (
          eff === 'slash1' ||
          eff === 'slash2' ||
          eff === 'thunder1' ||
          eff === 'hit_pong' ||
          eff === 'hit1' ||
          eff === 'hit2' ||
          eff === 'explode' ||
          eff === 'charge_red'
        ) {
          const targetCenter =
            propsRef.current.mode === 'tribulation'
              ? { x: playerX, y: playerY - 12 }
              : isCombat
                ? { x: enemyX, y: enemyY - 18 }
                : { x: playerX, y: playerY - 18 };
          sim.bursts.push({
            kind: eff,
            x: ev.x ?? targetCenter.x,
            y: ev.y ?? targetCenter.y,
            life: 0,
            maxLife: eff === 'thunder1' ? 28 : 22,
            color:
              ev.color ??
              (eff === 'thunder1'
                ? '#7dd3fc'
                : eff === 'explode' || eff === 'charge_red'
                  ? '#f97316'
                  : '#ebc046'),
          });
          for (let p = 0; p < 10; p++) {
            const ang = (Math.PI * 2 * p) / 10 + Math.random() * 0.4;
            const spd = 1.4 + Math.random() * 2.8;
            sim.particles.push({
              x: targetCenter.x,
              y: targetCenter.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 0.5,
              life: 0,
              maxLife: 24 + Math.random() * 14,
              size: 2.2 + Math.random() * 2.4,
              color: eff === 'thunder1' ? '#bae6fd' : '#ebc046',
            });
          }
        } else if (eff === 'attack_buff') {
          sim.bursts.push({
            kind: 'attack_buff',
            x: playerX,
            y: playerY - 12,
            life: 0,
            maxLife: 40,
            color: '#4f9e85',
          });
        } else if (eff === 'dissolve_fire' || eff === 'dissolve_ice') {
          const pColor = eff === 'dissolve_fire' ? '#f97316' : '#7dd3fc';
          for (let p = 0; p < 24; p++) {
            sim.particles.push({
              x: enemyX + (Math.random() - 0.5) * 34,
              y: enemyY - 24 + (Math.random() - 0.5) * 44,
              vx: (Math.random() - 0.5) * 1.8,
              vy: -1 - Math.random() * 2.6,
              life: 0,
              maxLife: 34 + Math.random() * 18,
              size: 2.5 + Math.random() * 3,
              color: pColor,
            });
          }
        } else if (
          eff === 'UI_xiuwei_buff_hp' ||
          eff === 'UI_xiuwei_buff_mp' ||
          eff === 'ef_UI_hpjingyan' ||
          eff === 'ef_UI_mpjingyan' ||
          eff === 'ef_UI_get_reward' ||
          eff === 'ef_UI_innerskill' ||
          eff === 'ef_UI_baoxiang'
        ) {
          const qiColor =
            eff.includes('mp') || eff.includes('innerskill') ? '#4f9e85' : '#ebc046';
          for (let p = 0; p < 14; p++) {
            sim.particles.push({
              x: playerX + (Math.random() - 0.5) * 60,
              y: playerY + 12,
              vx: (Math.random() - 0.5) * 0.8,
              vy: -1.4 - Math.random() * 1.8,
              life: 0,
              maxLife: 36 + Math.random() * 16,
              size: 2 + Math.random() * 2.5,
              color: qiColor,
            });
          }
        } else if (eff === 'ef_UI_zdl') {
          sim.bursts.push({
            kind: 'breakthrough',
            x: playerX,
            y: playerY - 10,
            life: 0,
            maxLife: 36,
            color: '#ebc046',
          });
        } else if (eff === 'ef_anim_shengli2') {
          sim.bursts.push({
            kind: 'victory',
            x: w * 0.5,
            y: h * 0.38,
            life: 0,
            maxLife: 46,
            color: '#ebc046',
          });
        } else if (eff === 'ef_anim_shibai2') {
          sim.bursts.push({
            kind: 'defeat',
            x: w * 0.5,
            y: h * 0.38,
            life: 0,
            maxLife: 46,
            color: '#c5423e',
          });
        } else if (eff === 'ef_yun_open' || eff === 'ef_yun_close') {
          sim.bursts.push({
            kind: eff === 'ef_yun_open' ? 'yun_open' : 'yun_close',
            x: w * 0.5,
            y: h * 0.5,
            life: 0,
            maxLife: 24,
            color: '#efe5cc',
          });
        } else if (eff.startsWith('ef_UI_jilian_')) {
          sim.bursts.push({
            kind: 'breakthrough',
            x: playerX,
            y: playerY - 18,
            life: 0,
            maxLife: 30,
            color: ev.color ?? '#ebc046',
          });
        }
      } else if (ev.type === 'DAMAGE') {
        const tx = ev.target === 'enemy' ? enemyX : playerX;
        const ty = ev.target === 'enemy' ? enemyY - 56 : playerY - 56;
        if (ev.isDodge) {
          sim.floatTexts.push({
            text: 'Né Tránh!',
            x: tx,
            y: ty,
            vy: -1.1,
            life: 0,
            maxLife: 44,
            color: '#64b0dc',
            scale: 1,
          });
        } else {
          const prefix = ev.isCrit ? 'Bạo -' : '-';
          sim.floatTexts.push({
            text: `${prefix}${formatCompact(ev.amount)}`,
            x: tx + (Math.random() - 0.5) * 20,
            y: ty,
            vy: -1.25,
            life: 0,
            maxLife: 48,
            color: ev.isCrit ? '#ebc046' : ev.target === 'enemy' ? '#efe5cc' : '#f87171',
            scale: ev.isCrit ? 1.25 : 1,
          });
          if (ev.shieldAbsorbed > 0) {
            sim.floatTexts.push({
              text: `Khiên -${formatCompact(ev.shieldAbsorbed)}`,
              x: tx,
              y: ty + 16,
              vy: -0.9,
              life: 0,
              maxLife: 40,
              color: '#81c156',
              scale: 0.85,
            });
          }
        }
      } else if (ev.type === 'PROGRESSION' && ev.kind === 'breakthrough') {
        sim.bursts.push({
          kind: 'breakthrough',
          x: playerX,
          y: playerY - 12,
          life: 0,
          maxLife: 42,
          color: '#ebc046',
        });
        sim.floatTexts.push({
          text: 'Đột Phá!',
          x: playerX,
          y: playerY - 68,
          vy: -0.9,
          life: 0,
          maxLife: 54,
          color: '#ebc046',
          scale: 1.25,
        });
      } else if (ev.type === 'PROGRESSION' && ev.kind === 'tribulation_strike') {
        sim.bursts.push({
          kind: 'thunder1',
          x: playerX,
          y: playerY - 14,
          life: 0,
          maxLife: 30,
          color: '#7dd3fc',
        });
      }
      void petX;
      void petY;
    }
  }, [events]);

  // 60fps render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const drawCultivator = (
      cx: number,
      cy: number,
      state: AnimState,
      t: number,
      pPath: CultivationPath,
      pGender: Gender,
      pLevel: number
    ) => {
      const auraColor = pPath === 'ti' ? '#d6a64f' : '#4f9e85';
      const robeColor = pPath === 'ti' ? '#7a2c26' : '#265363';
      const trimColor = pPath === 'ti' ? '#ebc046' : '#8fd3be';

      let ox = 0;
      let oy = Math.sin(t * 0.004) * 2.5;
      if (state === 'casting_phys' || state === 'casting_sword') ox = 16;
      if (state === 'dodge') ox = -18;
      if (state === 'hit') ox = -8 + Math.sin(t * 0.08) * 4;
      if (state === 'die') oy += 14;

      ctx.save();
      ctx.translate(cx + ox, cy + oy);

      // Aura ring
      ctx.beginPath();
      ctx.ellipse(0, 18, 28 + Math.sin(t * 0.006) * 2, 9, 0, 0, Math.PI * 2);
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      if (pLevel >= 12) {
        ctx.beginPath();
        ctx.arc(0, -18, 30, 0, Math.PI * 2);
        ctx.strokeStyle = trimColor;
        ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 0.005);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (state === 'die') {
        ctx.rotate(-0.35);
        ctx.globalAlpha = 0.6;
      }

      // Real original cultivator portrait sprite from extracted game assets
      const avatarImg = getCachedImage(getPlayerPortrait(pGender, pPath, pLevel));
      const glowImg = getCachedImage(VFX_ASSETS.glowGold);
      if (glowImg) {
        ctx.save();
        ctx.globalAlpha = 0.28 + 0.08 * Math.sin(t * 0.005);
        ctx.drawImage(glowImg, -46, -64, 92, 92);
        ctx.restore();
      }
      if (avatarImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, -18, 28, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(avatarImg, -30, -48, 60, 60);
        ctx.restore();

        ctx.beginPath();
        ctx.arc(0, -18, 28, 0, Math.PI * 2);
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // Fallback only while image is loading / in non-browser tests
        ctx.beginPath();
        ctx.arc(0, -18, 24, 0, Math.PI * 2);
        ctx.fillStyle = robeColor;
        ctx.fill();
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Orbiting flying sword when casting_sword or idle high level
      if (state === 'casting_sword' || pPath === 'fa') {
        const swAngle = t * 0.005;
        const sx = Math.cos(swAngle) * 26;
        const sy = -22 + Math.sin(swAngle) * 7;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(state === 'casting_sword' ? 0.35 : -0.35);
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(14, 0);
        ctx.strokeStyle = '#dff4ec';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    };

    const drawPet = (px: number, py: number, petId: number, state: AnimState, t: number) => {
      const lunge = state === 'pet_attack' ? 28 : 0;
      const bob = Math.sin(t * 0.006 + 1) * 3;
      const petColor =
        petId === 81000
          ? '#b86efb'
          : petId === 81001
            ? '#4f9e85'
            : petId === 81002
              ? '#64b0dc'
              : petId === 81004
                ? '#ebc046'
                : '#c084fc';

      ctx.save();
      ctx.translate(px + lunge, py + bob);
      const petImg = getCachedImage(getPetSpritePath(petId));
      if (petImg) {
        const aspect = petImg.naturalWidth / Math.max(1, petImg.naturalHeight);
        const ph = 42;
        const pw = ph * aspect;
        ctx.drawImage(petImg, -pw * 0.5, -ph * 0.6, pw, ph);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fillStyle = petColor;
        ctx.globalAlpha = 0.88;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#efe5cc';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawEnemy = (
      ex: number,
      ey: number,
      name: string,
      isBoss: boolean,
      hp: number,
      maxHp: number,
      state: AnimState,
      t: number
    ) => {
      let ox = 0;
      if (state === 'enemy_attack') ox = -18;
      if (state === 'hit_enemy') ox = 8 + Math.sin(t * 0.09) * 4;
      const scale = isBoss ? 1.25 : 1;

      ctx.save();
      ctx.translate(ex + ox, ey + Math.sin(t * 0.005 + 2) * 2.5);
      if (state === 'die') {
        ctx.globalAlpha = 0.35;
      }

      // Shadow
      ctx.beginPath();
      ctx.ellipse(0, 20 * scale, 26 * scale, 8 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fill();

      // Real original NPC / Boss / Monster sprite from extracted game assets
      let nameHash = 0;
      for (let i = 0; i < name.length; i++) nameHash = (nameHash * 31 + name.charCodeAt(i)) | 0;
      const npcImg = getCachedImage(getEnemySpritePath(Math.abs(nameHash), isBoss));
      if (npcImg) {
        const aspect = npcImg.naturalWidth / Math.max(1, npcImg.naturalHeight);
        const eh = 72 * scale;
        const ew = Math.min(112 * scale, eh * aspect);
        ctx.save();
        ctx.scale(-1, 1); // Face left toward cultivator
        ctx.drawImage(npcImg, -ew * 0.5, -eh + 20 * scale, ew, eh);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(0, -6 * scale, 18 * scale, 0, Math.PI * 2);
        ctx.fillStyle = isBoss ? '#4c1d24' : '#2f3d4c';
        ctx.fill();
        ctx.strokeStyle = isBoss ? '#ebc046' : '#b83c36';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();

      // Enemy Name & HP bar
      const barW = isBoss ? 124 : 96;
      const barX = ex - barW / 2;
      const barY = ey - 56 * scale;
      ctx.fillStyle = '#efe5cc';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(isBoss ? `[Thủ Lĩnh] ${name}` : name, ex, barY - 6);

      ctx.fillStyle = 'rgba(16, 23, 30, 0.85)';
      ctx.fillRect(barX, barY, barW, 8);
      const pct = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
      ctx.fillStyle = isBoss ? '#d9483b' : '#c5423e';
      ctx.fillRect(barX + 1, barY + 1, (barW - 2) * pct, 6);
      ctx.strokeStyle = '#d6a64f';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, 8);
    };

    const frame = (nowPerf: number) => {
      const p = propsRef.current;
      const sim = simRef.current;
      const w = p.width;
      const h = p.height;

      // 1. Backdrop sky & ink-wash mountains
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (p.mode === 'tribulation') {
        skyGrad.addColorStop(0, '#0c1018');
        skyGrad.addColorStop(0.6, '#1f2336');
        skyGrad.addColorStop(1, '#141c24');
      } else if (p.combat?.mode === 'tower') {
        skyGrad.addColorStop(0, '#171420');
        skyGrad.addColorStop(0.65, '#251d2e');
        skyGrad.addColorStop(1, '#141c24');
      } else {
        skyGrad.addColorStop(0, '#101822');
        skyGrad.addColorStop(0.6, '#1c2b3a');
        skyGrad.addColorStop(1, '#141c24');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Real original ink-wash stage backdrop from extracted game assets
      const bgSrc =
        p.mode === 'tribulation'
          ? BG_ASSETS.tribulation
          : p.mode === 'dong_phu'
            ? BG_ASSETS.dongfu
            : BG_ASSETS.tower;
      const bgImg = getCachedImage(bgSrc);
      if (bgImg) {
        drawCoverImage(ctx, bgImg, w, h, p.mode === 'dong_phu' ? 0.55 : 0.72);
        const vig = ctx.createLinearGradient(0, 0, 0, h);
        vig.addColorStop(0, 'rgba(13, 20, 27, 0.45)');
        vig.addColorStop(0.55, 'rgba(13, 20, 27, 0.25)');
        vig.addColorStop(1, 'rgba(13, 20, 27, 0.78)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
      }

      // Drifting real ink cloud texture overlay
      const cloudImg = getCachedImage(VFX_ASSETS.cloud);
      const mistShift = (nowPerf * 0.018) % w;
      if (cloudImg) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.drawImage(cloudImg, mistShift - w * 0.5, h * 0.56, w * 0.85, h * 0.34);
        ctx.drawImage(cloudImg, mistShift + w * 0.35 - w, h * 0.58, w * 0.85, h * 0.34);
        ctx.restore();
      }

      // Arena floor / spirit array subtle rim
      ctx.fillStyle = 'rgba(17, 24, 32, 0.52)';
      ctx.fillRect(0, h * 0.74, w, h * 0.26);
      ctx.strokeStyle = 'rgba(214, 166, 79, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.74);
      ctx.lineTo(w, h * 0.74);
      ctx.stroke();

      // Ambient Qi motes
      for (const mote of sim.ambientMotes) {
        mote.y -= mote.spd;
        if (mote.y < 14) mote.y = h * 0.76;
        const mx = mote.x + Math.sin(nowPerf * 0.002 + mote.phase) * 8;
        ctx.beginPath();
        ctx.arc(mx, mote.y, mote.r, 0, Math.PI * 2);
        ctx.fillStyle =
          p.path === 'ti' ? 'rgba(235, 192, 70, 0.48)' : 'rgba(129, 193, 86, 0.48)';
        ctx.fill();
      }

      // Determine active actor states
      const playerState: AnimState =
        nowPerf < sim.playerAnim.until
          ? sim.playerAnim.state
          : p.mode === 'tribulation'
            ? 'tribulation'
            : p.mode === 'dong_phu'
              ? 'meditating'
              : p.combat?.battleStatus === 'defeat'
                ? 'die'
                : 'meditating';

      const enemyState: AnimState =
        nowPerf < sim.enemyAnim.until ? sim.enemyAnim.state : 'meditating';
      const petState: AnimState =
        nowPerf < sim.petAnim.until ? sim.petAnim.state : 'meditating';

      const isCombat = p.mode === 'combat';
      const playerX = isCombat ? w * 0.24 : w * 0.5;
      const playerY = h * 0.64;

      // Draw Tu Linh Tran circle in Dong Phu / Tribulation
      if (!isCombat) {
        ctx.save();
        ctx.translate(playerX, playerY + 18);
        ctx.strokeStyle =
          p.mode === 'tribulation' ? 'rgba(184, 60, 54, 0.75)' : 'rgba(214, 166, 79, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 92, 22, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Pet Companion
      if (p.activePetId && isCombat) {
        drawPet(w * 0.11, h * 0.71, p.activePetId, petState, nowPerf);
      }

      // Draw Cultivator
      drawCultivator(playerX, playerY, playerState, nowPerf, p.path, p.gender, p.playerLevel);

      // Player HP / MP / Shield overlay in Combat or Tribulation
      if (isCombat && p.combat) {
        const barW = 104;
        const barX = playerX - barW / 2;
        const barY = playerY - 62;
        const hpPct =
          p.combat.playerMaxHp > 0
            ? Math.max(0, Math.min(1, p.combat.playerHp / p.combat.playerMaxHp))
            : 0;
        const mpPct =
          p.combat.playerMaxMp > 0
            ? Math.max(0, Math.min(1, p.combat.playerMp / p.combat.playerMaxMp))
            : 0;

        ctx.fillStyle = 'rgba(16, 23, 30, 0.85)';
        ctx.fillRect(barX, barY, barW, 7);
        ctx.fillStyle = '#4f9e85';
        ctx.fillRect(barX + 1, barY + 1, (barW - 2) * hpPct, 5);

        ctx.fillStyle = 'rgba(16, 23, 30, 0.85)';
        ctx.fillRect(barX, barY + 9, barW, 5);
        ctx.fillStyle = '#64b0dc';
        ctx.fillRect(barX + 1, barY + 10, (barW - 2) * mpPct, 3);

        if (p.combat.playerShield > 0) {
          ctx.beginPath();
          ctx.arc(playerX, playerY - 12, 34, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(100, 176, 220, 0.65)';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
      }

      // Draw Enemy in Combat
      if (isCombat && p.combat?.enemy) {
        drawEnemy(
          w * 0.76,
          h * 0.62,
          p.combat.enemy.name,
          p.combat.enemy.isBoss,
          p.combat.enemy.hp,
          p.combat.enemy.maxHp,
          enemyState,
          nowPerf
        );
      }

      // Projectiles update & draw
      for (let i = sim.projectiles.length - 1; i >= 0; i--) {
        const pr = sim.projectiles[i];
        pr.progress += pr.speed;
        const px = pr.x + (pr.tx - pr.x) * pr.progress;
        const py = pr.y + (pr.ty - pr.y) * pr.progress - Math.sin(pr.progress * Math.PI) * 18;

        ctx.save();
        ctx.translate(px, py);
        if (pr.kind === 'fireball') {
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fillStyle = '#f97316';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, 5, 0, Math.PI * 2);
          ctx.fillStyle = '#fde047';
          ctx.fill();
        } else if (pr.kind === 'yujian') {
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(14, 0);
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 3.2;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fillStyle = pr.color;
          ctx.fill();
        }
        ctx.restore();

        if (pr.progress >= 1) {
          sim.projectiles.splice(i, 1);
        }
      }

      // Bursts update & draw
      for (let i = sim.bursts.length - 1; i >= 0; i--) {
        const b = sim.bursts[i];
        b.life += 1;
        const ratio = b.life / b.maxLife;
        const alpha = Math.max(0, 1 - ratio);

        ctx.save();
        ctx.globalAlpha = alpha;
        if (b.kind === 'thunder1') {
          ctx.beginPath();
          ctx.moveTo(b.x - 8, 0);
          ctx.lineTo(b.x + 12, b.y * 0.35);
          ctx.lineTo(b.x - 10, b.y * 0.65);
          ctx.lineTo(b.x + 4, b.y);
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 8;
          ctx.globalAlpha = alpha * 0.35;
          ctx.stroke();
        } else if (b.kind === 'slash1' || b.kind === 'slash2') {
          ctx.strokeStyle = b.color;
          ctx.lineWidth = b.kind === 'slash2' ? 5 : 3.2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 26 + ratio * 18, -0.8, 0.9);
          ctx.stroke();
        } else if (b.kind === 'explode' || b.kind === 'hit_pong' || b.kind === 'hit1' || b.kind === 'hit2') {
          ctx.beginPath();
          ctx.arc(b.x, b.y, 12 + ratio * 34, 0, Math.PI * 2);
          ctx.fillStyle = b.color;
          ctx.globalAlpha = alpha * 0.45;
          ctx.fill();
          ctx.strokeStyle = '#efe5cc';
          ctx.lineWidth = 2;
          ctx.globalAlpha = alpha;
          ctx.stroke();
        } else if (b.kind === 'charge_red') {
          const gatherR = 38 * (1 - ratio * 0.65);
          const pulseR = 10 + ratio * 26;
          ctx.beginPath();
          ctx.arc(b.x, b.y, gatherR, 0, Math.PI * 2);
          ctx.strokeStyle = '#c5423e';
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(b.x, b.y, pulseR, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
          ctx.fill();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2;
          ctx.stroke();

          for (let ray = 0; ray < 6; ray++) {
            const ang = (Math.PI * 2 * ray) / 6 + ratio * 2.4;
            ctx.beginPath();
            ctx.moveTo(b.x + Math.cos(ang) * (pulseR * 0.5), b.y + Math.sin(ang) * (pulseR * 0.5));
            ctx.lineTo(b.x + Math.cos(ang) * (gatherR + 6), b.y + Math.sin(ang) * (gatherR + 6));
            ctx.strokeStyle = '#ebc046';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        } else if (b.kind === 'attack_buff' || b.kind === 'breakthrough') {
          ctx.beginPath();
          ctx.arc(b.x, b.y, 24 + ratio * 36, 0, Math.PI * 2);
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (b.kind === 'victory' || b.kind === 'defeat') {
          ctx.font = 'bold 26px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = b.color;
          ctx.fillText(b.kind === 'victory' ? 'THẮNG LỢI' : 'THẤT BẠI', b.x, b.y - ratio * 12);
        } else if (b.kind === 'yun_open' || b.kind === 'yun_close') {
          ctx.fillStyle = `rgba(239, 229, 204, ${alpha * 0.35})`;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();

        if (b.life >= b.maxLife) {
          sim.bursts.splice(i, 1);
        }
      }

      // Particles update & draw
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.life += 1;
        pt.x += pt.vx;
        pt.y += pt.vy;
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = alpha;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (pt.life >= pt.maxLife) {
          sim.particles.splice(i, 1);
        }
      }

      // Floating Damage / Crit / Dodge Text
      for (let i = sim.floatTexts.length - 1; i >= 0; i--) {
        const ft = sim.floatTexts[i];
        ft.life += 1;
        ft.y += ft.vy;
        const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `bold ${Math.round(13 * ft.scale)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0e141a';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
        if (ft.life >= ft.maxLife) {
          sim.floatTexts.splice(i, 1);
        }
      }

      // Tribulation strike banner
      if (p.mode === 'tribulation' && p.tribulation) {
        ctx.fillStyle = 'rgba(20, 28, 36, 0.72)';
        ctx.fillRect(w * 0.5 - 110, 12, 220, 26);
        ctx.strokeStyle = THEME_TOKENS.crimsonSeal;
        ctx.strokeRect(w * 0.5 - 110, 12, 220, 26);
        ctx.fillStyle = '#efe5cc';
        ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `Thiên Kiếp: ${p.tribulation.currentStrike}/${p.tribulation.totalStrikes} Đạo Lôi`,
          w * 0.5,
          29
        );
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
      style={{
        width: '100%',
        maxWidth: `${width}px`,
        height: 'auto',
        display: 'block',
        borderRadius: '10px',
        border: `1.5px solid ${THEME_TOKENS.imperialGold}`,
        background: THEME_TOKENS.inkVoid,
      }}
      data-stage-mode={mode}
    />
  );
}
