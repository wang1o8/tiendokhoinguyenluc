import type { AnimState, GameEvent } from '../types/events';

export type GameEventListener = (event: GameEvent) => void;

export const DEFAULT_EVENT_BUFFER_CAP = 250;

export class GameEventBus {
  private buffer: GameEvent[] = [];
  private listeners: Set<GameEventListener> = new Set();
  private readonly capacity: number;
  private lastPlayerAnim: AnimState | null = null;

  constructor(capacity = DEFAULT_EVENT_BUFFER_CAP) {
    this.capacity = Math.max(1, capacity);
  }

  emit(event: GameEvent): void {
    if (event.type === 'ANIM' && event.target === 'player') {
      this.lastPlayerAnim = event.state;
    }
    this.buffer.push(event);
    if (this.buffer.length > this.capacity) {
      this.buffer.splice(0, this.buffer.length - this.capacity);
    }
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  emitAll(events: ReadonlyArray<GameEvent>): void {
    for (const ev of events) {
      this.emit(ev);
    }
  }

  subscribe(listener: GameEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getEvents(): GameEvent[] {
    return [...this.buffer];
  }

  getBufferRef(): GameEvent[] {
    return this.buffer;
  }

  clear(): void {
    this.buffer.length = 0;
  }

  getLastAnim(): AnimState | null {
    return this.lastPlayerAnim;
  }
}

export function createEventCollector(nowMs: number): {
  events: GameEvent[];
  push: (event: GameEvent) => void;
  anim: (target: 'player' | 'enemy' | 'pet', state: AnimState, skillId?: number) => void;
  vfx: (effect: string, opts?: { x?: number; y?: number; color?: string; value?: string | number }) => void;
  sfx: (cue: string) => void;
  bgm: (cue: string) => void;
  amb: (cue: string) => void;
  damage: (
    target: 'player' | 'enemy',
    amount: number,
    isCrit: boolean,
    isDodge: boolean,
    shieldAbsorbed: number,
  ) => void;
  progression: (
    kind: Extract<GameEvent, { type: 'PROGRESSION' }>['kind'],
    detail: Record<string, unknown>,
  ) => void;
} {
  const events: GameEvent[] = [];
  const push = (event: GameEvent) => {
    events.push(event);
  };
  return {
    events,
    push,
    anim(target, state, skillId) {
      push(skillId !== undefined ? { type: 'ANIM', target, state, skillId, ts: nowMs } : { type: 'ANIM', target, state, ts: nowMs });
    },
    vfx(effect, opts) {
      push({ type: 'VFX', effect, ...opts, ts: nowMs });
    },
    sfx(cue) {
      push({ type: 'SFX', cue, ts: nowMs });
    },
    bgm(cue) {
      push({ type: 'BGM', cue, ts: nowMs });
    },
    amb(cue) {
      push({ type: 'AMB', cue, ts: nowMs });
    },
    damage(target, amount, isCrit, isDodge, shieldAbsorbed) {
      push({ type: 'DAMAGE', target, amount, isCrit, isDodge, shieldAbsorbed, ts: nowMs });
    },
    progression(kind, detail) {
      push({ type: 'PROGRESSION', kind, detail, ts: nowMs });
    },
  };
}
