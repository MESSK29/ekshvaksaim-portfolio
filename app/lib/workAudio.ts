// Lightweight procedural Web Audio for Work & Education timeline scrolling

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let windGain: GainNode | null = null;
let windFilter: BiquadFilterNode | null = null;
let activeVoices = 0;

function ensureAudio() {
  if (typeof window === "undefined") return false;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Soft ambient line breeze
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.0;
    }
    const fade = Math.floor(ctx.sampleRate * 0.4);
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      data[len - fade + i] = data[len - fade + i]! * (1 - k) + data[i]! * k;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = fade / ctx.sampleRate;
    src.loopEnd = len / ctx.sampleRate;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = "lowpass";
    windFilter.frequency.value = 280;

    windGain = ctx.createGain();
    windGain.gain.value = 0.04;

    src.connect(windFilter).connect(windGain).connect(master);
    src.start(0, fade / ctx.sampleRate);
  }
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
  if (master) {
    master.gain.setTargetAtTime(0.6, ctx.currentTime, 0.25);
  }
  return ctx.state === "running";
}

export function startWorkAudio() {
  ensureAudio();
}

export function stopWorkAudio() {
  if (!ctx || !master) return;
  const c = ctx;
  master.gain.setTargetAtTime(0, c.currentTime, 0.08);
  window.setTimeout(() => {
    if (master && master.gain.value < 0.02) void c.suspend();
  }, 300);
}

export function updateWorkScrollAudio(speed: number) {
  if (!ctx || ctx.state !== "running" || !windFilter || !windGain) return;
  const s = Math.min(1, Math.max(0, speed));
  const t = ctx.currentTime;
  windFilter.frequency.setTargetAtTime(280 + s * 780, t, 0.14);
  windGain.gain.setTargetAtTime(0.04 + s * 0.12, t, 0.14);
}

export function playStopChime(stopIdx: number) {
  if (!ensureAudio() || !ctx || !master || activeVoices >= 6) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = PENTATONIC[stopIdx % PENTATONIC.length] ?? 440;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
  osc.connect(gain).connect(master);
  activeVoices++;
  osc.onended = () => {
    activeVoices = Math.max(0, activeVoices - 1);
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(t);
  osc.stop(t + 1.45);
}

export function playPhoneDialRing() {
  if (!ensureAudio() || !ctx || !master) return;
  const t = ctx.currentTime;
  // Quick dial clicks then gentle ring
  for (let i = 0; i < 3; i++) {
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = "triangle";
    clickOsc.frequency.setValueAtTime(900, t + i * 0.09);
    clickOsc.frequency.exponentialRampToValueAtTime(220, t + i * 0.09 + 0.03);
    clickGain.gain.setValueAtTime(0.06, t + i * 0.09);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.04);
    clickOsc.connect(clickGain).connect(master);
    clickOsc.start(t + i * 0.09);
    clickOsc.stop(t + i * 0.09 + 0.05);
  }
  playPickupRing(0.32);
}

export function playPickupRing(delay = 0) {
  if (!ensureAudio() || !ctx || !master || activeVoices >= 6) return;
  const start = ctx.currentTime + delay;
  [440, 480].forEach((freq) => {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    lfo.frequency.value = 18;
    lfoGain.gain.value = 0.035;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.065, start + 0.03);
    gain.gain.setValueAtTime(0.065, start + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);
    lfo.connect(lfoGain).connect(gain.gain);
    osc.connect(gain).connect(master);
    activeVoices++;
    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      osc.disconnect();
      lfo.disconnect();
      lfoGain.disconnect();
      gain.disconnect();
    };
    osc.start(start);
    lfo.start(start);
    osc.stop(start + 0.5);
    lfo.stop(start + 0.5);
  });
}
