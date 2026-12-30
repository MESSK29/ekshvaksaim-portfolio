// Lazy sound facade: engine.ts is only imported when sound is actually enabled.

type EngineModule = typeof import("@/app/audio/engine");

let modPromise: Promise<EngineModule> | null = null;
let mod: EngineModule | null = null;
let enabled = false;

function loadEngine(): Promise<EngineModule> {
  if (!modPromise) {
    modPromise = import("@/app/audio/engine").then((m) => {
      mod = m;
      return m;
    });
  }
  return modPromise;
}

export async function enableSound() {
  enabled = true;
  const m = await loadEngine();
  await m.startAudio();
}

export function disableSound() {
  enabled = false;
  mod?.stopAudio();
}

export function isSoundEnabled() {
  return enabled;
}

export function updateSoundScroll(speed: number, inTunnel = false) {
  if (!enabled || !mod) return;
  mod.setScrollSpeed(speed, inTunnel);
}

export function setSoundWindMode(mode: "night" | "mountain") {
  if (!enabled || !mod) return;
  mod.setWindMode(mode);
}

export function playSoundTick() {
  if (!enabled || !mod) return;
  mod.playTick();
}

export function playSoundReceiver() {
  if (!enabled || !mod) return;
  mod.playReceiverClick();
}

export function playSoundWindowCreak() {
  if (!enabled || !mod) return;
  mod.playWindowCreak();
}

export function playSoundExperienceNote(idx: number) {
  if (!enabled || !mod) return;
  mod.playExperienceNote(idx);
}

export function playSoundPortalSwell(opening: boolean) {
  if (!enabled || !mod) return;
  mod.playPortalSwell(opening);
}

export function playSoundTimelineBell(stopIdx: number) {
  if (!enabled || !mod) return;
  mod.playTimelineBell(stopIdx);
}

export function playSoundPaperSweep() {
  if (!enabled || !mod) return;
  mod.playPaperSweep();
}

export function playSoundDialAndRing() {
  if (!enabled || !mod) return;
  mod.playDialAndRing();
}

export function playSoundRing() {
  if (!enabled || !mod) return;
  mod.playRing();
}

export function startSoundNextRing() {
  if (!enabled || !mod) return;
  mod.startNextPhoneRing();
}

export function stopSoundNextRing() {
  mod?.stopNextPhoneRing();
}

export function playSoundSentNotes() {
  if (!enabled || !mod) return;
  mod.playSentNotes();
}
