import type { UnifiedRarity } from '../types/gacha';

/**
 * 预留真实音效文件覆盖表（未来可将 MP3/OGG 放到 public/assets/audio/ 后填入路径）
 */
const CUSTOM_AUDIO_OVERRIDES: Partial<Record<string, string>> = {};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tryPlayCustomAudio(key: string): boolean {
    const src = CUSTOM_AUDIO_OVERRIDES[key];
    if (!src || this.muted) return false;
    try {
      const audio = new Audio(src);
      audio.volume = 0.6;
      audio.play().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    gainVal: number,
    type: OscillatorType = 'sine',
    endFreq?: number,
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainVal, startTime + Math.min(0.03, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playClick() {
    if (this.tryPlayCustomAudio('click')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 680, now, 0.07, 0.055, 'triangle', 920);
  }

  playMeteorLaunch(rarity: UnifiedRarity) {
    if (this.tryPlayCustomAudio(`meteor_${rarity}`)) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 星空蓄力与流星呼啸扫频
    this.tone(ctx, 220, now, 0.9, 0.06, 'sine', rarity === 5 ? 880 : rarity === 4 ? 660 : 480);
    this.tone(ctx, 440, now + 0.08, 0.85, 0.035, 'triangle', rarity === 5 ? 1320 : 880);

    // 高星附加星铃琶音
    const notes =
      rarity === 5
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : rarity === 4
          ? [440, 554.37, 659.25, 880]
          : [392, 493.88, 587.33];

    notes.forEach((n, idx) => {
      this.tone(ctx, n, now + 0.12 + idx * 0.09, 0.45, 0.04, 'sine');
    });
  }

  playPurpleToGoldBurst() {
    if (this.tryPlayCustomAudio('purple_to_gold')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // 瞬间炸裂的璀璨金色大和弦
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    this.tone(ctx, 130.81, now, 0.85, 0.11, 'triangle', 65.4);
    chord.forEach((n, idx) => {
      this.tone(ctx, n, now + idx * 0.035, 0.95, 0.055, 'sine');
    });
  }

  playReveal(rarity: UnifiedRarity) {
    if (this.tryPlayCustomAudio(`reveal_${rarity}`)) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (rarity === 5) {
      // 五星出金神圣和弦
      const chord = [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, i) => {
        this.tone(ctx, freq, now + i * 0.04, 1.1, i === 0 ? 0.08 : 0.05, i < 2 ? 'triangle' : 'sine');
      });
      this.tone(ctx, 1567.98, now + 0.25, 0.7, 0.035, 'sine');
    } else if (rarity === 4) {
      // 四星紫光亮音
      const chord = [440, 554.37, 659.25, 880];
      chord.forEach((freq, i) => {
        this.tone(ctx, freq, now + i * 0.035, 0.55, 0.045, 'sine');
      });
    } else {
      // 三星清脆翻牌音
      this.tone(ctx, 520, now, 0.16, 0.045, 'sine', 640);
    }
  }

  playSummaryChime(maxRarity: UnifiedRarity) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = maxRarity === 5 ? [523.25, 783.99, 1046.5] : [440, 659.25];
    notes.forEach((n, i) => {
      this.tone(ctx, n, now + i * 0.06, 0.5, 0.045, 'sine');
    });
  }

  playRecharge() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((n, i) => {
      this.tone(ctx, n, now + i * 0.06, 0.35, 0.05, 'triangle');
    });
  }
}

export const soundEngine = new SoundEngine();
