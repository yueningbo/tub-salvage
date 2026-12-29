// Pure Web Audio API synthesizer — 0 KB external audio assets, instant feedback
let ctx: AudioContext | null = null;
let lastScrubSoundAt = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(freq: number, duration: number, type: OscillatorType, gainVal = 0.14, delay = 0, slideTo?: number): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
  }
  gain.gain.setValueAtTime(gainVal, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration);
}

export const SFX = {
  click(): void {
    tone(520, 0.06, 'triangle', 0.12, 0, 760);
  },
  scrub(): void {
    const now = performance.now();
    if (now - lastScrubSoundAt < 55) return;
    lastScrubSoundAt = now;
    tone(220 + Math.random() * 180, 0.045, 'sine', 0.07, 0, 480);
  },
  windowGold(): void {
    tone(660, 0.1, 'triangle', 0.16, 0);
    tone(880, 0.12, 'triangle', 0.18, 0.07);
    tone(1320, 0.22, 'sine', 0.2, 0.14);
  },
  windowRust(): void {
    tone(240, 0.14, 'sawtooth', 0.1, 0, 150);
  },
  smash(): void {
    tone(150, 0.18, 'square', 0.2, 0, 48);
    tone(320, 0.09, 'sawtooth', 0.14, 0);
  },
  jackpot(): void {
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      tone(f, 0.22, 'triangle', 0.18, i * 0.065);
    });
  },
  fail(): void {
    tone(310, 0.18, 'sawtooth', 0.14, 0, 220);
    tone(215, 0.32, 'sawtooth', 0.14, 0.16, 110);
  },
  rage(): void {
    tone(180, 0.12, 'square', 0.18, 0, 420);
    tone(280, 0.24, 'square', 0.2, 0.1, 680);
  }
};
