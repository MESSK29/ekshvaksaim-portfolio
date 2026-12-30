import { create } from "zustand";

export type ThemeMode = "night" | "ocean";
export type QualityLevel = "high" | "medium" | "low";
export type ActivePainting = null | "work" | "projects";
export type ProjectTab = "projects" | "skills" | "certificates";

export interface ContactOrigin {
  x: number;
  y: number;
}

export interface PaintingOriginRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PortfolioState {
  // Loading
  loaded: boolean;
  loadProgress: number;
  introDone: boolean;
  setLoadProgress: (p: number) => void;
  setLoaded: (v: boolean) => void;
  setIntroDone: (v: boolean) => void;

  // Theme & quality
  theme: ThemeMode;
  themeRipple: { x: number; y: number; key: number } | null;
  setTheme: (theme: ThemeMode, origin?: { x: number; y: number }) => void;
  quality: QualityLevel;
  setQuality: (q: QualityLevel) => void;

  // Sound & cursor
  soundEnabled: boolean;
  toggleSound: () => void;
  cursorLabel: string | null;
  cursorActive: boolean;
  setCursor: (label: string | null, active?: boolean) => void;

  // Overlays
  quickViewOpen: boolean;
  setQuickViewOpen: (open: boolean) => void;
  contactOpen: boolean;
  contactOrigin: ContactOrigin;
  openContact: (origin?: ContactOrigin) => void;
  closeContact: () => void;

  // Paintings
  activePainting: ActivePainting;
  paintingOrigin: PaintingOriginRect | null;
  paintingTransitioning: boolean;
  openPainting: (painting: "work" | "projects", rect?: PaintingOriginRect | null) => void;
  closePainting: () => void;
  setPaintingTransitioning: (v: boolean) => void;

  // Work painting timeline
  workStopIndex: number;
  setWorkStopIndex: (index: number) => void;
  workProgress: number;
  setWorkProgress: (p: number) => void;
  callDemoActive: boolean;
  setCallDemoActive: (v: boolean) => void;

  // Projects painting
  projectTab: ProjectTab;
  setProjectTab: (tab: ProjectTab) => void;
  activeCardIndex: number | null;
  setActiveCardIndex: (idx: number | null) => void;

  // WebGL fallback
  webglFailed: boolean;
  setWebglFailed: (v: boolean) => void;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
}

export const usePortfolioStore = create<PortfolioState>((set) => ({
  loaded: false,
  loadProgress: 0,
  introDone: false,
  setLoadProgress: (p) => set({ loadProgress: Math.max(0, Math.min(100, p)) }),
  setLoaded: (v) => set({ loaded: v }),
  setIntroDone: (v) => set({ introDone: v }),

  theme: "night",
  themeRipple: null,
  setTheme: (theme, origin) =>
    set((s) => ({
      theme,
      themeRipple: origin
        ? { x: origin.x, y: origin.y, key: (s.themeRipple?.key ?? 0) + 1 }
        : s.themeRipple,
    })),
  quality: "high",
  setQuality: (q) => set({ quality: q }),

  soundEnabled: false,
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  cursorLabel: null,
  cursorActive: false,
  setCursor: (label, active = false) => set({ cursorLabel: label, cursorActive: active }),

  quickViewOpen: false,
  setQuickViewOpen: (open) => set({ quickViewOpen: open }),
  contactOpen: false,
  contactOrigin: { x: 0, y: 0 },
  openContact: (origin) =>
    set({
      contactOpen: true,
      contactOrigin: origin ?? {
        x: typeof window !== "undefined" ? window.innerWidth - 48 : 0,
        y: typeof window !== "undefined" ? window.innerHeight - 48 : 0,
      },
    }),
  closeContact: () => set({ contactOpen: false }),

  activePainting: null,
  paintingOrigin: null,
  paintingTransitioning: false,
  openPainting: (painting, rect = null) =>
    set((s) => {
      if (s.activePainting === painting) return s;
      return {
        activePainting: painting,
        paintingOrigin: rect,
        paintingTransitioning: true,
        cursorLabel: null,
      };
    }),
  closePainting: () =>
    set((s) => {
      if (!s.activePainting) return s;
      return {
        activePainting: null,
        paintingTransitioning: true,
        callDemoActive: false,
        cursorLabel: null,
      };
    }),
  setPaintingTransitioning: (v) => set({ paintingTransitioning: v }),

  workStopIndex: 0,
  setWorkStopIndex: (index) => set({ workStopIndex: index }),
  workProgress: 0,
  setWorkProgress: (p) => set({ workProgress: Math.max(0, Math.min(1, p)) }),
  callDemoActive: false,
  setCallDemoActive: (v) => set({ callDemoActive: v }),

  projectTab: "projects",
  setProjectTab: (tab) => set({ projectTab: tab, activeCardIndex: null }),
  activeCardIndex: null,
  setActiveCardIndex: (idx) => set({ activeCardIndex: idx }),

  webglFailed: false,
  setWebglFailed: (v) => set({ webglFailed: v, quickViewOpen: v ? true : false }),
  reducedMotion: false,
  setReducedMotion: (v) => set({ reducedMotion: v }),
}));

// Non-reactive scroll state read inside useFrame loops at 60-120fps without causing React renders.
export const scrollState = {
  progress: 0,
  targetProgress: 0,
  velocity: 0,
  smoothVelocity: 0,
  mouseX: 0,
  mouseY: 0,
  smoothMouseX: 0,
  smoothMouseY: 0,
  workProgress: 0,
  targetWorkProgress: 0,
};
