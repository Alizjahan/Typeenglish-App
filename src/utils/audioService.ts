class AudioPool {
  private pools: Record<string, HTMLAudioElement[]> = {};
  private currentIndexes: Record<string, number> = {};
  private poolSize = 4;
  public isMuted: boolean = false;
  private ctx: AudioContext | null = null;

  private volumeMap: Record<string, number> = {
    'mech-1': 0.7,
    'mech-2': 0.7,
    'mech-3': 0.7,
    'mech-4': 0.7,
    'mech-5': 0.7,
    'mech-6': 0.7,
    'mech-7': 0.7,
    'wrong': 0.35,
  };

  constructor() {
    if (typeof window !== 'undefined') {
      for (let i = 1; i <= 7; i++) {
        this.preload(`mech-${i}`, `./sounds/mech-${i}.wav`);
      }
      this.preload('wrong', './sounds/wrong.wav');
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  preload(key: string, src: string) {
    if (typeof Audio === 'undefined') return;
    if (!this.pools[key]) {
      this.pools[key] = [];
      this.currentIndexes[key] = 0;
      for (let i = 0; i < this.poolSize; i++) {
        const audio = new Audio(src);
        audio.volume = this.volumeMap[key] ?? 0.5;
        audio.preload = 'auto';
        this.pools[key].push(audio);
      }
    }
  }

  private playSuccessChime() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [587.33, 880]; // D5 -> A5 crisp chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  }

  private playErrorBuzz() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp, unmistakable low two-pulse error buzz
    [0, 0.065].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const start = now + offset;
      osc.frequency.setValueAtTime(165 - offset * 400, start);
      osc.frequency.exponentialRampToValueAtTime(85, start + 0.055);
      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.055);
    });
  }

  play(key: string) {
    if (this.isMuted) return;

    if (key === 'wrong') {
      this.playErrorBuzz();
      return;
    }

    if (key === 'success' || key === 'star') {
      this.playSuccessChime();
      return;
    }

    // Spread mech-* calls across all 7 real NK Creams recordings for natural variety
    let resolvedKey = key;
    if (key.startsWith('mech-')) {
      const n = Math.floor(Math.random() * 7) + 1;
      resolvedKey = `mech-${n}`;
    }

    const pool = this.pools[resolvedKey];
    if (!pool || pool.length === 0) return;

    const index = this.currentIndexes[resolvedKey] ?? 0;
    const audio = pool[index];
    this.currentIndexes[resolvedKey] = (index + 1) % pool.length;

    audio.currentTime = 0;
    audio.play().catch(() => {});
  }
}

export const sfxEngine = new AudioPool();
