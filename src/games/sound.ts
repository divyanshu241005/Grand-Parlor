let audioCtx: AudioContext | null = null;
let soundEnabled = true;

function getCtx(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

function tone(freq: number, duration: number, type: OscillatorType = 'triangle', gainPeak = 0.08, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Audio playback optional
  }
}

export function playWoodClick(): void {
  const jitter = 0.94 + Math.random() * 0.12;
  tone(260 * jitter, 0.06, 'triangle', 0.09);
  tone(520 * jitter, 0.035, 'sine', 0.04);
}

export function playCapture(): void {
  tone(210, 0.08, 'sawtooth', 0.06);
  tone(330, 0.09, 'triangle', 0.08, 0.03);
}

export function playDiceRoll(): void {
  tone(320, 0.04, 'triangle', 0.06, 0);
  tone(410, 0.04, 'triangle', 0.06, 0.05);
  tone(280, 0.05, 'triangle', 0.07, 0.1);
}

export function playVictory(): void {
  tone(523.25, 0.14, 'triangle', 0.08, 0);
  tone(659.25, 0.14, 'triangle', 0.08, 0.11);
  tone(783.99, 0.24, 'triangle', 0.09, 0.22);
}

export function playInvalid(): void {
  tone(155, 0.1, 'sine', 0.05);
}
