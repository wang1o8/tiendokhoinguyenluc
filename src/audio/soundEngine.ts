import type { GameEvent } from '../types/events';

type AudioContextCtor = typeof AudioContext;

interface ActiveBed {
  cue: string;
  stop: () => void;
}

const PENTATONIC_RATIOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3];

const REAL_AUDIO_CUES = new Set([
  'BGM_BenVang',
  'Amb_CharaCreate_loop',
  'Amb_City_loop',
  'Amb_Garden_loop',
  'Amb_dongfu_loop',
  'Amb_dujie_loop',
  'Amb_liandan_loop',
  'Amb_lingshou_loop',
  'Amb_mijin_loop',
  'BGM_BattleBoss',
  'BGM_BattleMonsters_loop',
  'BGM_CharaCreate',
  'BGM_PlayLogic',
  'BGM_TownFirstEnter',
  'BGM_TownRandom',
  'BGM_lingshou_Main',
  'BGM_mijinEnter_stinger',
  'BGM_mijinLoop',
  'BGM_zhenyaota',
  'UI_Cancel_clk',
  'UI_Click_clk',
  'UI_PopNormal_fb',
]);

interface BgmTrackConfig {
  rootHz: number;
  bpm: number;
  pattern: number[]; // indices into PENTATONIC_RATIOS, -1 = rest
  bassPattern: number[];
  timbre: 'guzheng' | 'xiao' | 'war' | 'mystic';
}

const BGM_TRACKS: Record<string, BgmTrackConfig> = {
  BGM_CharaCreate: {
    rootHz: 293.66, // D4
    bpm: 76,
    pattern: [0, 2, 4, 5, 4, 2, 1, 2, 0, -1, 2, 4, 6, 5, 4, 2],
    bassPattern: [0, -1, -1, -1, 3, -1, -1, -1, 2, -1, -1, -1, 0, -1, -1, -1],
    timbre: 'xiao',
  },
  BGM_PlayLogic: {
    rootHz: 261.63, // C4
    bpm: 72,
    pattern: [0, 1, 2, 4, 5, 4, 2, 1, 0, 2, 3, 5, 4, 2, 1, 0],
    bassPattern: [0, -1, -1, -1, 3, -1, -1, -1, 4, -1, -1, -1, 0, -1, -1, -1],
    timbre: 'guzheng',
  },
  BGM_mijinEnter_stinger: {
    rootHz: 220.0, // A3
    bpm: 130,
    pattern: [0, 2, 3, 5, 7, 5, 8, -1],
    bassPattern: [0, -1, 3, -1, 0, -1, 5, -1],
    timbre: 'war',
  },
  BGM_mijinLoop: {
    rootHz: 220.0,
    bpm: 96,
    pattern: [0, -1, 2, 3, 5, 4, 3, 2, 0, 1, 3, 4, 5, 3, 2, 0],
    bassPattern: [0, -1, 0, -1, 3, -1, 2, -1, 0, -1, 3, -1, 4, -1, 0, -1],
    timbre: 'mystic',
  },
  BGM_BattleMonsters_loop: {
    rootHz: 246.94, // B3
    bpm: 128,
    pattern: [0, 2, 3, 5, 3, 2, 4, 5, 6, 5, 3, 2, 4, 3, 1, 0],
    bassPattern: [0, 0, 3, 0, 0, 0, 4, 3, 0, 0, 3, 0, 2, 3, 1, 0],
    timbre: 'war',
  },
  BGM_BattleBoss: {
    rootHz: 196.0, // G3
    bpm: 142,
    pattern: [0, 3, 5, 6, 5, 3, 2, 0, 0, 3, 5, 8, 7, 5, 3, 2],
    bassPattern: [0, 0, 0, 3, 0, 0, 4, 3, 0, 0, 0, 5, 4, 3, 2, 0],
    timbre: 'war',
  },
  BGM_zhenyaota: {
    rootHz: 233.08, // Bb3
    bpm: 118,
    pattern: [0, 3, 4, 5, 7, 5, 4, 3, 1, 3, 4, 6, 5, 3, 2, 0],
    bassPattern: [0, -1, 3, -1, 4, -1, 0, -1, 1, -1, 3, -1, 4, -1, 0, -1],
    timbre: 'mystic',
  },
  BGM_TownFirstEnter: {
    rootHz: 329.63, // E4
    bpm: 92,
    pattern: [0, 2, 4, 5, 6, 5, 4, 2, 3, 4, 5, 7, 5, 4, 2, 0],
    bassPattern: [0, -1, 3, -1, 2, -1, 0, -1, 3, -1, 4, -1, 2, -1, 0, -1],
    timbre: 'guzheng',
  },
  BGM_TownRandom: {
    rootHz: 293.66,
    bpm: 88,
    pattern: [2, 4, 5, 4, 2, 1, 0, 2, 3, 5, 6, 5, 4, 2, 1, 0],
    bassPattern: [0, -1, 3, -1, 0, -1, 2, -1, 3, -1, 4, -1, 0, -1, -1, -1],
    timbre: 'guzheng',
  },
  BGM_lingshou_Main: {
    rootHz: 349.23, // F4
    bpm: 98,
    pattern: [0, 4, 5, 6, 5, 4, 2, 1, 2, 4, 5, 7, 6, 5, 4, 2],
    bassPattern: [0, -1, 2, -1, 4, -1, 0, -1, 1, -1, 3, -1, 4, -1, 0, -1],
    timbre: 'xiao',
  },
};

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambGain: GainNode | null = null;
  private muted = false;
  private bgmVolume = 0.28;
  private sfxVolume = 0.55;
  private unlocked = false;
  private currentBgmCue: string | null = null;
  private currentAmbCue: string | null = null;
  private activeBgm: ActiveBed | null = null;
  private activeAmb: ActiveBed | null = null;
  private readonly clips = new Map<string,HTMLAudioElement>();
  private bgmAudioEl: HTMLAudioElement | null = null;
  private ambAudioEl: HTMLAudioElement | null = null;
  private recentCues: Array<{ kind: 'BGM' | 'AMB' | 'SFX'; cue: string; ts: number }> = [];
  private gestureAttached = false;

  constructor() {
    this.attachUnlockListeners();
  }

  private attachUnlockListeners(): void {
    if (this.gestureAttached || typeof window === 'undefined') return;
    this.gestureAttached = true;
    const onGesture = () => {
      this.unlock();
    };
    window.addEventListener('pointerdown', onGesture, { passive: true, once: true });
    window.addEventListener('keydown', onGesture, { passive: true, once: true });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;
    try {
      const win = window as unknown as {
        AudioContext?: AudioContextCtor;
        webkitAudioContext?: AudioContextCtor;
      };
      const Ctor = win.AudioContext ?? win.webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();
      const master = ctx.createGain();
      const bgm = ctx.createGain();
      const amb = ctx.createGain();
      const sfx = ctx.createGain();

      master.gain.value = this.muted ? 0 : 1;
      bgm.gain.value = this.bgmVolume;
      amb.gain.value = this.bgmVolume * 0.55;
      sfx.gain.value = this.sfxVolume;

      bgm.connect(master);
      amb.connect(master);
      sfx.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.bgmGain = bgm;
      this.ambGain = amb;
      this.sfxGain = sfx;
      return ctx;
    } catch {
      return null;
    }
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;
    // HTML media may have been denied autoplay before the first gesture.
    if(!this.muted){
      for(const bed of [this.bgmAudioEl,this.ambAudioEl]){
        if(bed?.paused&&!bed.ended)void bed.play().catch(()=>{});
      }
    }
    const startPendingBeds = () => {
      if (!this.muted && this.ctx?.state === 'running') {
        if (this.currentBgmCue && !this.activeBgm) {
          this.startBgmLoop(this.currentBgmCue);
        }
        if (this.currentAmbCue && !this.activeAmb) {
          this.startAmbLoop(this.currentAmbCue);
        }
      }
    };
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          startPendingBeds();
        })
        .catch(() => {
          // Ignore headless autoplay rejection cleanly
        });
    } else if (ctx.state === 'running') {
      startPendingBeds();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if(muted)for(const el of this.clips.values())el.pause();
    if (this.bgmAudioEl) this.bgmAudioEl.muted = muted;
    if (this.ambAudioEl) this.ambAudioEl.muted = muted;
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.02);
      } catch {
        this.masterGain.gain.value = muted ? 0 : 1;
      }
    }
    if (!muted && this.ctx?.state === 'running') {
      if (this.currentBgmCue && !this.activeBgm) {
        this.startBgmLoop(this.currentBgmCue);
      }
      if (this.currentAmbCue && !this.activeAmb) {
        this.startAmbLoop(this.currentAmbCue);
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolumes(bgm: number, sfx: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, bgm));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    if (this.bgmAudioEl) this.bgmAudioEl.volume = this.bgmVolume;
    if (this.ambAudioEl) this.ambAudioEl.volume = Math.min(1, this.bgmVolume * 0.55);
    if (this.bgmGain) this.bgmGain.gain.value = this.bgmVolume;
    if (this.ambGain) this.ambGain.gain.value = this.bgmVolume * 0.55;
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxVolume;
    for(const el of this.clips.values())el.volume=this.sfxVolume;
  }

  public getCurrentBgm(): string | null {
    return this.currentBgmCue;
  }

  public getCurrentAmb(): string | null {
    return this.currentAmbCue;
  }

  public getRecentCues(): Array<{ kind: 'BGM' | 'AMB' | 'SFX'; cue: string; ts: number }> {
    return this.recentCues;
  }

  private recordCue(kind: 'BGM' | 'AMB' | 'SFX', cue: string): void {
    this.recentCues.push({ kind, cue, ts: Date.now() });
    if (this.recentCues.length > 100) {
      this.recentCues.shift();
    }
  }

  public playEvent(ev: GameEvent): void {
    if (ev.type === 'BGM') {
      this.playBgm(ev.cue);
    } else if (ev.type === 'AMB') {
      this.playAmb(ev.cue);
    } else if (ev.type === 'SFX') {
      this.playSfx(ev.cue);
    }
  }

  public playBgm(cue: string): void {
    this.recordCue('BGM', cue);
    if (this.currentBgmCue === cue && this.activeBgm) return;
    this.currentBgmCue = cue;
    this.stopBgm();
    if (!this.unlocked) {
      this.ensureContext();
    }
    this.startBgmLoop(cue);
  }

  public stopBgm(): void {
    if (this.activeBgm) {
      this.activeBgm.stop();
      this.activeBgm = null;
    }
  }

  public playAmb(cue: string): void {
    this.recordCue('AMB', cue);
    if (this.currentAmbCue === cue && this.activeAmb) return;
    this.currentAmbCue = cue;
    this.stopAmb();
    this.startAmbLoop(cue);
  }

  public stopAmb(): void {
    if (this.activeAmb) {
      this.activeAmb.stop();
      this.activeAmb = null;
    }
  }

  private startBgmLoop(cue: string): void {
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined' && REAL_AUDIO_CUES.has(cue)) {
      try {
        const el = new Audio(`/assets/audio/${cue}.ogg`);
        el.loop = cue !== 'BGM_mijinEnter_stinger';
        el.volume = this.bgmVolume;
        el.muted = this.muted;
        this.bgmAudioEl = el;
        el.play().catch(() => {
          // Autoplay blocked until next user gesture
        });
        this.activeBgm = {
          cue,
          stop: () => {
            try {
              el.pause();
              el.src = '';
            } catch {
              // ignore
            }
            if (this.bgmAudioEl === el) this.bgmAudioEl = null;
          },
        };
        return;
      } catch {
        // Fallback to synth below
      }
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain || ctx.state === 'suspended') return;
    const cfg = BGM_TRACKS[cue] ?? BGM_TRACKS.BGM_PlayLogic;
    const stepMs = Math.round((60 / cfg.bpm / 2) * 1000);
    let step = 0;

    const playStep = () => {
      if (!this.ctx || !this.bgmGain || this.muted || this.ctx.state !== 'running') return;
      const idx = cfg.pattern[step % cfg.pattern.length];
      const bassIdx = cfg.bassPattern[step % cfg.bassPattern.length];
      const now = this.ctx.currentTime;

      if (idx >= 0) {
        const freq = cfg.rootHz * PENTATONIC_RATIOS[idx % PENTATONIC_RATIOS.length];
        this.triggerMelodicVoice(freq, cfg.timbre, now, stepMs / 1000);
      }
      if (bassIdx >= 0) {
        const bassFreq = (cfg.rootHz * 0.5) * PENTATONIC_RATIOS[bassIdx % PENTATONIC_RATIOS.length];
        this.triggerBassVoice(bassFreq, cfg.timbre === 'war' ? 0.22 : 0.14, now, (stepMs / 1000) * 1.8);
      }
      step += 1;
      if (cue === 'BGM_mijinEnter_stinger' && step >= cfg.pattern.length) {
        this.stopBgm();
      }
    };

    const timer = window.setInterval(playStep, stepMs);
    this.activeBgm = {
      cue,
      stop: () => window.clearInterval(timer),
    };
  }

  private triggerMelodicVoice(
    freq: number,
    timbre: BgmTrackConfig['timbre'],
    startTime: number,
    durSec: number
  ): void {
    if (!this.ctx || !this.bgmGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      if (timbre === 'guzheng') {
        osc.type = 'triangle';
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(freq * 4.5, startTime);
        filter.frequency.exponentialRampToValueAtTime(freq * 1.4, startTime + durSec * 1.4);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.18, startTime + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + durSec * 1.6);
      } else if (timbre === 'xiao') {
        osc.type = 'sine';
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.14, startTime + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + durSec * 1.4);
      } else if (timbre === 'war') {
        osc.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.12, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + durSec * 0.9);
      } else {
        osc.type = 'triangle';
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(freq * 2, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.14, startTime + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + durSec * 1.3);
      }

      osc.frequency.setValueAtTime(freq, startTime);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(startTime);
      osc.stop(startTime + Math.max(0.15, durSec * 1.7));
    } catch {
      // Safe no-op
    }
  }

  private triggerBassVoice(freq: number, peak: number, startTime: number, durSec: number): void {
    if (!this.ctx || !this.bgmGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + durSec);
      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(startTime);
      osc.stop(startTime + durSec + 0.05);
    } catch {
      // Safe no-op
    }
  }

  private startAmbLoop(cue: string): void {
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined' && REAL_AUDIO_CUES.has(cue)) {
      try {
        const el = new Audio(`/assets/audio/${cue}.ogg`);
        el.loop = true;
        el.volume = Math.min(1, this.bgmVolume * 0.55);
        el.muted = this.muted;
        this.ambAudioEl = el;
        el.play().catch(() => {
          // Autoplay blocked until next user gesture
        });
        this.activeAmb = {
          cue,
          stop: () => {
            try {
              el.pause();
              el.src = '';
            } catch {
              // ignore
            }
            if (this.ambAudioEl === el) this.ambAudioEl = null;
          },
        };
        return;
      } catch {
        // Fallback to synth below
      }
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.ambGain || ctx.state === 'suspended') return;
    try {
      const bufferSize = Math.floor(ctx.sampleRate * 2);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut * 1.8;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      if (cue === 'Amb_dujie_loop') {
        filter.type = 'lowpass';
        filter.frequency.value = 340;
        gain.gain.value = 0.25;
      } else if (cue === 'Amb_liandan_loop') {
        filter.type = 'bandpass';
        filter.frequency.value = 520;
        gain.gain.value = 0.16;
      } else if (cue === 'Amb_Garden_loop' || cue === 'Amb_lingshou_loop') {
        filter.type = 'bandpass';
        filter.frequency.value = 880;
        gain.gain.value = 0.11;
      } else {
        // Amb_dongfu_loop / Amb_mijin_loop
        filter.type = 'lowpass';
        filter.frequency.value = 620;
        gain.gain.value = 0.14;
      }

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ambGain);
      noise.start();

      // Subtle periodic wind chime / ember crackle
      const chimeTimer = window.setInterval(() => {
        if (!this.ctx || !this.ambGain || this.muted || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const base =
          cue === 'Amb_dujie_loop'
            ? 110
            : cue === 'Amb_liandan_loop'
              ? 660
              : cue === 'Amb_Garden_loop'
                ? 1046.5
                : 784;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.25), now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.04, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
        osc.connect(g);
        g.connect(this.ambGain);
        osc.start(now);
        osc.stop(now + 0.75);
      }, 2400);

      this.activeAmb = {
        cue,
        stop: () => {
          window.clearInterval(chimeTimer);
          try {
            noise.stop();
          } catch {
            // ignore
          }
        },
      };
    } catch {
      // Safe no-op
    }
  }

  public playSfx(cue: string): void {
    this.recordCue('SFX', cue);
    if (
      !this.muted &&
      typeof window !== 'undefined' &&
      typeof Audio !== 'undefined' &&
      REAL_AUDIO_CUES.has(cue)
    ) {
      try {
        let el=this.clips.get(cue);
        if(!el){
          el=new Audio(`/assets/audio/${cue}.ogg`);
          this.clips.set(cue,el);
        }else el.currentTime=0;
        el.volume = this.sfxVolume;
        el.play().catch(() => {
          // ignore autoplay restriction
        });
        return;
      } catch {
        // fallback below
      }
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || ctx.state !== 'running') return;
    const t = ctx.currentTime;

    try {
      if (cue === 'UI_Click_clk' || cue === 'UI_TagSwitch_clk' || cue === 'UI_Facility_clk') {
        this.tone(t, cue === 'UI_Facility_clk' ? 620 : 780, 520, 'triangle', 0.06, 0.22);
        return;
      }
      if (cue === 'UI_HudDock_clk') {
        this.tone(t, 523.25, 659.25, 'sine', 0.08, 0.25);
        return;
      }
      if (cue === 'UI_Cancel_clk') {
        this.tone(t, 440, 293.66, 'triangle', 0.09, 0.2);
        return;
      }
      if (cue === 'UI_NameConfirm_fb' || cue === 'UI_PopNormal_fb') {
        this.tone(t, 523.25, 523.25, 'triangle', 0.08, 0.24);
        this.tone(t + 0.06, 783.99, 783.99, 'sine', 0.16, 0.24);
        return;
      }
      if (cue === 'UI_RewardBig_Pop') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone(t + i * 0.06, f, f * 1.02, 'triangle', 0.22, 0.26)
        );
        return;
      }
      if (cue.startsWith('UI_RewardOfflineExp_')) {
        const idx = Math.max(1, Math.min(8, Number(cue.split('_').pop()) || 1));
        const pitch = 440 * Math.pow(1.09, idx - 1);
        this.tone(t, pitch, pitch * 1.25, 'sine', 0.14, 0.24);
        return;
      }
      if (cue === 'UI_TakePill_fb') {
        this.tone(t, 392, 784, 'sine', 0.18, 0.25);
        this.tone(t + 0.08, 587.33, 1174.66, 'triangle', 0.2, 0.18);
        return;
      }
      if (cue === 'UI_liandanNormal_fb') {
        this.noiseBurst(t, 0.14, 900, 0.22);
        this.tone(t + 0.05, 587.33, 880, 'triangle', 0.22, 0.24);
        return;
      }
      if (cue === 'UI_forgeNormal_fb') {
        // Metallic anvil clang
        this.tone(t, 1120, 980, 'square', 0.12, 0.22);
        this.tone(t, 1680, 1420, 'triangle', 0.28, 0.25);
        this.noiseBurst(t, 0.08, 2200, 0.2);
        return;
      }
      if (cue === 'UI_ItemEquip_fb') {
        this.tone(t, 440, 660, 'triangle', 0.09, 0.26);
        this.tone(t + 0.05, 880, 1100, 'sine', 0.1, 0.2);
        return;
      }
      if (cue === 'UI_SkillUp_fb') {
        [523.25, 659.25, 987.77].forEach((f, i) =>
          this.tone(t + i * 0.045, f, f, 'triangle', 0.15, 0.24)
        );
        return;
      }
      if (cue === 'UI_SkillUpFail' || cue === 'SFX_tupofail_fb') {
        this.tone(t, 311.13, 196.0, 'sawtooth', 0.24, 0.22);
        this.tone(t + 0.12, 220.0, 146.83, 'triangle', 0.28, 0.2);
        return;
      }
      if (cue.startsWith('UI_gongfaLevelUp_')) {
        const idx = Math.max(1, Math.min(10, Number(cue.split('_').pop()) || 1));
        const base = 392 * Math.pow(1.06, idx - 1);
        this.tone(t, base, base * 1.5, 'triangle', 0.22, 0.26);
        this.tone(t + 0.08, base * 1.5, base * 2, 'sine', 0.24, 0.2);
        return;
      }
      if (cue === 'UI_Crop_fb') {
        this.noiseBurst(t, 0.09, 650, 0.18);
        this.tone(t + 0.03, 330, 440, 'sine', 0.1, 0.2);
        return;
      }
      if (cue === 'UI_Harvest_fb') {
        this.tone(t, 587.33, 880, 'sine', 0.12, 0.24);
        this.tone(t + 0.07, 880, 1174.66, 'triangle', 0.18, 0.22);
        return;
      }
      if (cue === 'SFX_yunqi_fb' || cue === 'UI_tunaCollect') {
        this.tone(t, 349.23, 698.46, 'sine', 0.22, 0.26);
        return;
      }
      if (cue === 'SFX_tuna_3x' || cue === 'SFX_tuna_5x' || cue === 'SFX_tuna_10x') {
        const mult = cue.includes('10x') ? 3 : cue.includes('5x') ? 2 : 1;
        for (let i = 0; i <= mult; i++) {
          this.tone(t + i * 0.055, 523.25 * (1 + i * 0.2), 659.25 * (1 + i * 0.2), 'triangle', 0.16, 0.25);
        }
        return;
      }
      if (cue === 'SFX_xiaotupo') {
        [440, 554.37, 659.25, 880].forEach((f, i) =>
          this.tone(t + i * 0.05, f, f * 1.05, 'triangle', 0.2, 0.26)
        );
        return;
      }
      if (cue === 'SFX_datupo' || cue === 'SFX_tupoSuccess_fb') {
        [293.66, 440, 587.33, 880, 1174.66].forEach((f, i) =>
          this.tone(t + i * 0.06, f, f * 1.04, 'triangle', 0.34, 0.28)
        );
        this.noiseBurst(t, 0.25, 1200, 0.18);
        return;
      }
      if (cue.startsWith('SFX_Thunder_fb_')) {
        const idx = Math.max(1, Math.min(9, Number(cue.split('_').pop()) || 1));
        this.noiseBurst(t, 0.28 + idx * 0.02, 420 + idx * 60, 0.38);
        this.tone(t, 160 + idx * 12, 55, 'sawtooth', 0.34, 0.35);
        return;
      }
      if (cue === 'sfx_skill_normalAttack') {
        this.noiseBurst(t, 0.07, 1500, 0.22);
        this.tone(t, 280, 110, 'triangle', 0.09, 0.26);
        return;
      }
      if (cue === 'sfx_skill_fireball_engage') {
        this.noiseBurst(t, 0.16, 750, 0.24);
        this.tone(t, 240, 520, 'sawtooth', 0.15, 0.18);
        return;
      }
      if (cue === 'sfx_skill_fireball_hit') {
        this.noiseBurst(t, 0.22, 480, 0.34);
        this.tone(t, 180, 62, 'square', 0.2, 0.28);
        return;
      }
      if (cue === 'Battle_Dodge') {
        this.noiseBurst(t, 0.11, 2400, 0.16);
        this.tone(t, 640, 960, 'sine', 0.08, 0.18);
        return;
      }
      if (cue === 'SFX_Cloud') {
        this.noiseBurst(t, 0.24, 950, 0.18);
        return;
      }
      // Fallback chime for any custom cue
      this.tone(t, 520, 660, 'sine', 0.1, 0.18);
    } catch {
      // Safe no-op in headless/restricted environments
    }
  }

  private tone(
    startTime: number,
    startFreq: number,
    endFreq: number,
    type: OscillatorType,
    durSec: number,
    peakGain: number
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + durSec);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durSec);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + durSec + 0.02);
  }

  private noiseBurst(startTime: number, durSec: number, centerHz: number, peakGain: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * durSec));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerHz, startTime);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(startTime);
    src.stop(startTime + durSec + 0.02);
  }
}

export const soundEngine = new SoundEngine();

export function playEvent(ev: GameEvent): void {
  soundEngine.playEvent(ev);
}

export function setMuted(muted: boolean): void {
  soundEngine.setMuted(muted);
}

export function unlock(): void {
  soundEngine.unlock();
}

export function unlockAudio(): void {
  soundEngine.unlock();
}
