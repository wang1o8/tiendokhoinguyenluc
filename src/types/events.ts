export type AnimState =
  | 'meditating'
  | 'casting_phys'
  | 'casting_spell'
  | 'casting_sword'
  | 'hit'
  | 'hit_enemy'
  | 'enemy_attack'
  | 'pet_attack'
  | 'dodge'
  | 'die'
  | 'breakthrough'
  | 'tribulation';

export type ProgressionKind =
  | 'breakthrough'
  | 'tribulation_strike'
  | 'tribulation_pass'
  | 'tribulation_fail'
  | 'offline_claim'
  | 'craft'
  | 'tower_clear'
  | 'garden'
  | 'skill_up';

export type GameEvent =
  | {
      type: 'ANIM';
      target: 'player' | 'enemy' | 'pet';
      state: AnimState;
      skillId?: number;
      ts: number;
    }
  | {
      type: 'VFX';
      effect: string;
      x?: number;
      y?: number;
      color?: string;
      value?: string | number;
      ts: number;
    }
  | {
      type: 'SFX';
      cue: string;
      ts: number;
    }
  | {
      type: 'BGM';
      cue: string;
      ts: number;
    }
  | {
      type: 'AMB';
      cue: string;
      ts: number;
    }
  | {
      type: 'DAMAGE';
      target: 'player' | 'enemy';
      amount: number;
      isCrit: boolean;
      isDodge: boolean;
      shieldAbsorbed: number;
      ts: number;
    }
  | {
      type: 'PROGRESSION';
      kind: ProgressionKind;
      detail: Record<string, unknown>;
      ts: number;
    };
