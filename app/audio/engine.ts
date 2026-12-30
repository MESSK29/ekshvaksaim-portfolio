// Procedural Web Audio engine — dynamically imported only when sound is enabled.

const PENTATONIC = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
];

let ctx: AudioContext | null = null;
let master: GainNode;
let windGain: GainNode;
let windFilter: BiquadFilterNode;
let mountainGain: GainNode;
let mountainFilter: BiquadFilterNode;
let tunnelGain: GainNode;
let tunnelFilter: BiquadFilterNode;
let noiseBuffer: AudioBuffer;

let activeVoices = 0;
const MAX_VOICES = 8;
let lastTickAt = 0;
let ringInterval: number | null = null;

function createNoiseBuffer(c: AudioContext) {
  const length = c.sampleRate * 6;
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const fade = Math.floor(c.sampleRate * 0.5);
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    data[length - fade + i] = data[length - fade + i]! * (1 - k) + data[i]! * k;
  }
  return { buffer, fade, length };
}

function canPlayVoice(): boolean {
  return Boolean(ctx && ctx.state === "running" && activeVoices < MAX_VOICES);
}

function trackNode(node: AudioScheduledSourceNode, onDone?: () => void) {
  activeVoices++;
  node.onended = () => {
    activeVoices = Math.max(0, activeVoices - 1);
    onDone?.();
  };
}

export async function startAudio() {
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AudioCtx();
    const limiter = ctx.createDynamicsCompressor();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(limiter).connect(ctx.destination);

    const { buffer, fade, length } = createNoiseBuffer(ctx);
    noiseBuffer = buffer;
    const loopStart = fade / ctx.sampleRate;
    const loopEnd = length / ctx.sampleRate;

    // Night wind (very low)
    const nightSrc = ctx.createBufferSource();
    nightSrc.buffer = buffer;
    nightSrc.loop = true;
    nightSrc.loopStart = loopStart;
    nightSrc.loopEnd = loopEnd;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = "lowpass";
    windFilter.frequency.value = 300;
    windGain = ctx.createGain();
    windGain.gain.value = 0.1;
    nightSrc.connect(windFilter).connect(windGain).connect(master);
    nightSrc.start(0, loopStart);

    // Mountain wind (for Projects view)
    const mtnSrc = ctx.createBufferSource();
    mtnSrc.buffer = buffer;
    mtnSrc.loop = true;
    mtnSrc.loopStart = loopStart;
    mtnSrc.loopEnd = loopEnd;
    mountainFilter = ctx.createBiquadFilter();
    mountainFilter.type = "bandpass";
    mountainFilter.frequency.value = 640;
    mountainFilter.Q.value = 0.85;
    mountainGain = ctx.createGain();
    mountainGain.gain.value = 0;
    mtnSrc.connect(mountainFilter).connect(mountainGain).connect(master);
    mtnSrc.start(0, loopStart);

    // Deep airy tunnel whoosh
    const tunSrc = ctx.createBufferSource();
    tunSrc.buffer = buffer;
    tunSrc.loop = true;
    tunSrc.loopStart = loopStart;
    tunSrc.loopEnd = loopEnd;
    tunnelFilter = ctx.createBiquadFilter();
    tunnelFilter.type = "bandpass";
    tunnelFilter.frequency.value = 210;
    tunnelFilter.Q.value = 1.6;
    tunnelGain = ctx.createGain();
    tunnelGain.gain.value = 0;
    tunSrc.connect(tunnelFilter).connect(tunnelGain).connect(master);
    tunSrc.start(0, loopStart);
  }

  await ctx.resume();
  master.gain.setTargetAtTime(0.7, ctx.currentTime, 0.35);
}

export function stopAudio() {
  stopNextPhoneRing();
  if (!ctx) return;
  const c = ctx;
  master.gain.setTargetAtTime(0, c.currentTime, 0.08);
  window.setTimeout(() => {
    if (master.gain.value < 0.02) void c.suspend();
  }, 340);
}

export function setScrollSpeed(speed: number, inTunnel = false) {
  if (!ctx || ctx.state !== "running") return;
  const s = Math.min(1, Math.max(0, speed));
  const t = ctx.currentTime;
  windFilter.frequency.setTargetAtTime(300 + s * 860, t, 0.15);
  windGain.gain.setTargetAtTime(0.1 + s * 0.16, t, 0.15);

  tunnelGain.gain.setTargetAtTime(inTunnel ? s * 0.22 : 0, t, 0.18);
  tunnelFilter.frequency.setTargetAtTime(180 + s * 320, t, 0.18);
}

export function setWindMode(mode: "night" | "mountain") {
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime;
  if (mode === "mountain") {
    windGain.gain.setTargetAtTime(0.02, t, 0.45);
    mountainGain.gain.setTargetAtTime(0.14, t, 0.45);
  } else {
    windGain.gain.setTargetAtTime(0.1, t, 0.45);
    mountainGain.gain.setTargetAtTime(0, t, 0.45);
  }
}

export function bell(frequency: number, volume = 0.1, duration = 1.6) {
  if (!canPlayVoice() || !ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(master);
  trackNode(osc, () => {
    osc.disconnect();
    gain.disconnect();
  });
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

export function playTick() {
  const now = performance.now();
  if (now - lastTickAt < 80) return;
  lastTickAt = now;
  if (!canPlayVoice() || !ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(920, t);
  osc.frequency.exponentialRampToValueAtTime(240, t + 0.03);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.055, t + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  osc.connect(gain).connect(master);
  trackNode(osc, () => {
    osc.disconnect();
    gain.disconnect();
  });
  osc.start(t);
  osc.stop(t + 0.05);
}

export function playReceiverClick() {
  if (!canPlayVoice() || !ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(340, t);
  osc.frequency.exponentialRampToValueAtTime(110, t + 0.06);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.16, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  osc.connect(gain).connect(master);
  trackNode(osc, () => {
    osc.disconnect();
    gain.disconnect();
  });
  osc.start(t);
  osc.stop(t + 0.09);
}

export function playWindowCreak() {
  playReceiverClick();
  if (!canPlayVoice() || !ctx) return;
  const t = ctx.currentTime + 0.14;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(155, t);
  osc.frequency.linearRampToValueAtTime(188, t + 0.35);
  osc.frequency.linearRampToValueAtTime(142, t + 0.65);
  filter.type = "bandpass";
  filter.frequency.value = 420;
  filter.Q.value = 5;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.045, t + 0.1);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
  osc.connect(filter).connect(gain).connect(master);
  trackNode(osc, () => {
    osc.disconnect();
    filter.disconnect();
    gain.disconnect();
  });
  osc.start(t);
  osc.stop(t + 0.75);
}

export function playExperienceNote(letterIdx: number) {
  const freq = PENTATONIC[letterIdx % PENTATONIC.length] ?? 523.25;
  bell(freq, 0.065, 1.3);
}

export function playPortalSwell(opening: boolean) {
  if (!canPlayVoice() || !ctx || !noiseBuffer) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(opening ? 220 : 900, t);
  filter.frequency.exponentialRampToValueAtTime(opening ? 900 : 220, t + 0.7);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.14, t + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  src.connect(filter).connect(gain).connect(master);
  trackNode(src, () => {
    src.disconnect();
    filter.disconnect();
    gain.disconnect();
  });
  src.start(t);
  src.stop(t + 0.85);
}

export function playTimelineBell(stopIdx: number) {
  const freq = PENTATONIC[Math.min(stopIdx + 2, PENTATONIC.length - 1)] ?? 440;
  bell(freq, 0.09, 1.7);
}

export function playPaperSweep() {
  if (!canPlayVoice() || !ctx || !noiseBuffer) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1100, t);
  filter.frequency.exponentialRampToValueAtTime(2200, t + 0.22);
  filter.Q.value = 1.4;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.09, t + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  src.connect(filter).connect(gain).connect(master);
  trackNode(src, () => {
    src.disconnect();
    filter.disconnect();
    gain.disconnect();
  });
  src.start(t);
  src.stop(t + 0.32);
}

export function playRing() {
  if (!canPlayVoice() || !ctx) return;
  const t = ctx.currentTime;
  const burst = (start: number, dur: number) => {
    if (!ctx) return;
    [440, 480].forEach((f) => {
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      lfo.frequency.value = 18;
      lfoGain.gain.value = 0.04;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.03);
      gain.gain.setValueAtTime(0.075, start + dur - 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      lfo.connect(lfoGain).connect(gain.gain);
      osc.connect(gain).connect(master);
      trackNode(osc, () => {
        osc.disconnect();
        lfo.disconnect();
        lfoGain.disconnect();
        gain.disconnect();
      });
      osc.start(start);
      lfo.start(start);
      osc.stop(start + dur + 0.02);
      lfo.stop(start + dur + 0.02);
    });
  };
  burst(t, 0.5);
  burst(t + 0.65, 0.45);
}

export function playDialAndRing() {
  for (let i = 0; i < 4; i++) {
    window.setTimeout(() => playTick(), i * 95);
  }
  window.setTimeout(() => playRing(), 440);
}

export function startNextPhoneRing() {
  if (ringInterval !== null) return;
  playRing();
  ringInterval = window.setInterval(() => {
    if (ctx && ctx.state === "running") playRing();
  }, 3200);
}

export function stopNextPhoneRing() {
  if (ringInterval !== null) {
    window.clearInterval(ringInterval);
    ringInterval = null;
  }
}

export function playSentNotes() {
  bell(523.25, 0.09, 1.0); // C5
  window.setTimeout(() => bell(659.25, 0.1, 1.4), 140); // E5
}
