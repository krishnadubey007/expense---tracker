let audioCtx: AudioContext | null = null;
let soundEnabled = true;

export function setAudioMuted(muted: boolean) {
  soundEnabled = !muted;
}

function getCtx(): AudioContext | null {
  if (!soundEnabled) return null;
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  slideTo?: number,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio context errors
  }
}

export const sfx = {
  click: () => tone(520, 0.05, 'triangle', 0.05, 640),
  jump: () => tone(240, 0.14, 'sine', 0.08, 520),
  slide: () => tone(360, 0.12, 'triangle', 0.06, 140),
  lane: () => tone(320, 0.06, 'sine', 0.04, 420),
  coin: () => {
    tone(880, 0.08, 'sine', 0.07);
    tone(1320, 0.12, 'sine', 0.07, undefined, 0.06);
  },
  powerup: () => {
    tone(440, 0.08, 'triangle', 0.08);
    tone(660, 0.08, 'triangle', 0.08, undefined, 0.07);
    tone(880, 0.15, 'triangle', 0.08, undefined, 0.14);
  },
  shoot: () => tone(640, 0.07, 'square', 0.03, 220),
  brick: () => tone(480, 0.07, 'triangle', 0.06, 620),
  paddle: () => tone(300, 0.06, 'sine', 0.07, 360),
  hit: () => tone(150, 0.22, 'sawtooth', 0.09, 45),
  merge: () => tone(520, 0.09, 'sine', 0.06, 700),
  win: () => {
    tone(523, 0.1, 'triangle', 0.08);
    tone(659, 0.1, 'triangle', 0.08, undefined, 0.09);
    tone(784, 0.1, 'triangle', 0.08, undefined, 0.18);
    tone(1046, 0.24, 'triangle', 0.09, undefined, 0.27);
  },
};
