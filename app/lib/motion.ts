export const MOTION = {
  quick: { duration: 0.25, ease: "power2.out" },
  normal: { duration: 0.6, ease: "power3.out" },
  slow: { duration: 1.2, ease: "expo.inOut" },
  film: { duration: 2.4, ease: "power4.out" },
} as const;

export const SCROLL_STAGES = {
  heroStart: 0,
  heroEnd: 0.12,
  tiltStart: 0.02,
  tiltEnd: 0.24,
  fallToWindowStart: 0.12,
  fallToWindowEnd: 0.4,
  windowOpenStart: 0.38,
  windowOpenEnd: 0.51,
  windowPassStart: 0.5,
  windowPassEnd: 0.56,
  tunnelStart: 0.56,
  tunnelEnd: 0.8,
  experienceStart: 0.8,
  experienceEnd: 0.9,
  endingStart: 0.9,
  endingEnd: 1,
} as const;

export const damp = (current: number, target: number, lambda: number, dt: number): number => {
  return current + (target - current) * (1 - Math.exp(-lambda * Math.min(dt, 0.1)));
};

export const clamp = (v: number, min = 0, max = 1): number => {
  return Math.max(min, Math.min(max, v));
};

export const remap = (v: number, inMin: number, inMax: number, outMin = 0, outMax = 1): number => {
  if (inMax === inMin) return outMin;
  return outMin + ((v - inMin) / (inMax - inMin)) * (outMax - outMin);
};

export const remapClamped = (v: number, inMin: number, inMax: number, outMin = 0, outMax = 1): number => {
  return clamp(remap(v, inMin, inMax, outMin, outMax), Math.min(outMin, outMax), Math.max(outMin, outMax));
};

export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
