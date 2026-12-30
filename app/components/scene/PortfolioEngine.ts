import * as THREE from "three";
import { TIMELINE_STOPS } from "@/app/constants/content";
import { clamp, damp, remapClamped, smoothstep } from "@/app/lib/motion";
import { scrollState, usePortfolioStore } from "@/app/stores/usePortfolioStore";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;
const SERIF = '"Bodoni Moda", Didot, Georgia, serif';
const SANS = '"Hanken Grotesk", system-ui, sans-serif';

export interface ProjectedRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface EngineCallbacks {
  onFrameUI: (data: {
    progress: number;
    expVisible: number;
    footOpacity: number;
    workRect: ProjectedRect | null;
    projRect: ProjectedRect | null;
    workOpen: number;
    projOpen: number;
    workProgress: number;
    workStopIdx: number;
    pickupScreen: { x: number; y: number; visible: boolean };
    yaw: number;
    cardsZ: number;
    ringFlash: number;
  }) => void;
  onGiantPhoneClick: () => void;
  onPickupClick: () => void;
}

export class PortfolioEngine {
  private renderer: THREE.WebGLRenderer;
  private canvas: HTMLCanvasElement;
  private callbacks: EngineCallbacks;
  private disposed = false;
  private time = 0;
  private born = 0;
  private flip = 0;

  private vw = 1;
  private vh = 1;
  private tall = false;

  // Main scene
  private mainScene = new THREE.Scene();
  private mainCam = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
  private starMat!: THREE.ShaderMaterial;
  private stars!: THREE.Points;
  private shootingStar!: THREE.Mesh;
  private shootingTimer = { next: 12, active: -1, sx: -12, sy: 8 };
  private clouds: THREE.Sprite[] = [];
  private well = new THREE.Group();
  private lamp!: THREE.PointLight;
  private win = new THREE.Group();
  private sash = new THREE.Group();
  private handle = new THREE.Group();
  private dustPoints!: THREE.Points;
  private tunnel = new THREE.Group();
  private tunnelMeshes: THREE.Mesh[] = [];
  private exp = new THREE.Group();
  private letters: THREE.Mesh[] = [];
  private readonly EZ = -78;

  // Work & Education scene (W)
  private workScene = new THREE.Scene();
  private workCam = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  private workSun!: THREE.DirectionalLight;
  private workHemi!: THREE.HemisphereLight;
  private workStars!: THREE.Points;
  private workSkyMat!: THREE.MeshBasicMaterial;
  private workCord!: THREE.Mesh;
  private workPulse!: THREE.Mesh;
  private workDash!: THREE.Line;
  private workRoute!: THREE.CatmullRomCurve3;
  private workStops: Array<{ g: THREE.Group; cube: THREE.LineSegments; t: THREE.Mesh }> = [];
  private giantPhoneGroup = new THREE.Group();
  private giantDialGroup = new THREE.Group();
  private giantDialTarget = 0;
  private endPhoneGroup = new THREE.Group();
  private roadPoints: THREE.Vector3[] = [];
  private readonly SEG = 560;
  private dashReveal = 0;

  // Side Projects scene (J)
  private projScene = new THREE.Scene();
  private projCam = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  private mist: THREE.Sprite[] = [];
  private birds: THREE.Mesh[] = [];
  private coatFigure = new THREE.Group();
  private coatMesh!: THREE.Mesh;
  private figureHead = new THREE.Group();

  // Painting portals rendered into WebGLRenderTargets
  private pics: Array<{
    id: "work" | "projects";
    sc: THREE.Scene;
    c: THREE.PerspectiveCamera;
    rt: THREE.WebGLRenderTarget;
    g: THREE.Group;
    m: THREE.Mesh;
    box: THREE.Group;
    over: boolean;
    hv: number;
    open: number;
    rect: ProjectedRect | null;
    x: number;
  }> = [];

  private sqGeo = new THREE.PlaneGeometry(4, 4);
  private triGeos: THREE.BufferGeometry[] = [];

  // Interactive raycasting
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private hoverTargets: THREE.Object3D[] = [];

  // State
  private hoveredPainting: "work" | "projects" | null = null;
  private activeRoom: "work" | "projects" | null = null;
  private openedAt = 0;
  private yaw = 0;
  public yawTarget = 0;
  private qualityChecked = false;
  private fpsFrames = 0;
  private fpsTime = 0;
  private lowFpsTime = 0;
  private upgradedOnce = false;
  private v3 = new THREE.Vector3();
  private pickupScreenReuse = { x: 0, y: 0, visible: false };
  private frameUiReuse = {
    progress: 0,
    expVisible: 0,
    footOpacity: 0,
    workRect: null as ProjectedRect | null,
    projRect: null as ProjectedRect | null,
    workOpen: 0,
    projOpen: 0,
    workProgress: 0,
    workStopIdx: 0,
    pickupScreen: { x: 0, y: 0, visible: false },
    yaw: 0,
    cardsZ: 0,
    ringFlash: 0,
  };

  // Color temps for Work time-of-day
  private skyDawn = new THREE.Color("#2b2633");
  private skyDay = new THREE.Color("#7392aa");
  private skyGolden = new THREE.Color("#965c3a");
  private skyNight = new THREE.Color("#10141e");
  private fogTmp = new THREE.Color();
  private lightDawn = new THREE.Color("#ffe2b0");
  private lightDay = new THREE.Color("#fff8eb");
  private lightGolden = new THREE.Color("#eba056");
  private lightNight = new THREE.Color("#8eaad0");
  private lightTmp = new THREE.Color();

  // Seeded RNG
  private seed = 7;
  private rnd = () => {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  };
  private noiseGrid: number[] = [];

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.autoClear = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;

    this.noiseGrid = Array.from({ length: 32 * 32 }, this.rnd);

    this.buildMainScene();
    this.buildWorkScene();
    this.buildProjectsScene();
    this.buildPaintingPortals();
    this.layout();

    this.renderer.compile(this.mainScene, this.mainCam);
    this.renderer.compile(this.workScene, this.workCam);
    this.renderer.compile(this.projScene, this.projCam);
  }

  private noise2D = (x: number, y: number) => {
    const n = 32;
    x *= n;
    y *= n;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = smoothstep(0, 1, x - i);
    const v = smoothstep(0, 1, y - j);
    const q = (p: number, k: number) =>
      this.noiseGrid[(((k % n) + n) % n) * n + (((p % n) + n) % n)] ?? 0;
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(q(i, j), q(i + 1, j), u),
      THREE.MathUtils.lerp(q(i, j + 1), q(i + 1, j + 1), u),
      v
    );
  };

  private fbm = (x: number, y: number) =>
    this.noise2D(x, y) * 0.5 +
    this.noise2D(x * 2, y * 2) * 0.27 +
    this.noise2D(x * 4, y * 4) * 0.15 +
    this.noise2D(x * 8, y * 8) * 0.08;

  private canvasTex(
    w: number,
    h: number,
    draw: (g: CanvasRenderingContext2D, w: number, h: number) => void
  ) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    if (g) draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }

  private label(
    rows: Array<[string, number, string?, string?, number?]>,
    {
      align = "center",
      outline = 0,
      width,
      height,
    }: {
      align?: CanvasTextAlign;
      outline?: number;
      width?: number;
      height?: number;
    } = {}
  ) {
    const measureCtx = document.createElement("canvas").getContext("2d")!;
    let w = 0;
    let h = 0;
    const parsed = rows.map(([s, px, f = SERIF, c = "#ece6d8", gap = 0]) => {
      measureCtx.font = `500 ${px}px ${f}`;
      const m = measureCtx.measureText(s).width;
      w = Math.max(w, m);
      h += px * 1.12 + gap;
      return { s, px, f, c, gap };
    });

    const pad = 14 + outline;
    w = Math.ceil(w + pad * 2);
    h = Math.ceil(h + pad * 2);

    const t = this.canvasTex(w, h, (g) => {
      g.textAlign = align;
      g.lineJoin = "round";
      let y = pad;
      const x = align === "left" ? pad : align === "right" ? w - pad : w / 2;
      for (const r of parsed) {
        y += r.gap;
        g.font = `500 ${r.px}px ${r.f}`;
        if (outline) {
          g.strokeStyle = "#1b1414cc";
          g.lineWidth = outline;
          g.strokeText(r.s, x, y + r.px * 0.9);
        }
        g.fillStyle = g.strokeStyle = r.c;
        g.fillText(r.s, x, y + r.px * 0.9);
        if (r.f === SERIF) {
          g.lineWidth = r.px * 0.016;
          g.strokeText(r.s, x, y + r.px * 0.9);
        }
        y += r.px * 1.12;
      }
    });

    const W = width || (height ?? 1) * (w / h);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(W, (W * h) / w),
      new THREE.MeshBasicMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        fog: false,
      })
    );
    m.userData = { w: W, h: (W * h) / w };
    return m;
  }

  private paintTex(a: string, b: string, sx = 1) {
    return this.canvasTex(512, 512, (g, w) => {
      g.fillStyle = a;
      g.fillRect(0, 0, w, w);
      for (let i = 0; i < 900; i++) {
        g.globalAlpha = 0.05 + this.rnd() * 0.13;
        g.strokeStyle = this.rnd() < 0.5 ? b : a;
        g.lineWidth = 2 + this.rnd() * 13;
        const x = this.rnd() * w;
        const y = this.rnd() * w;
        const l = 30 + this.rnd() * 120;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + l * 0.5 * sx,
          y + this.rnd() * 16 - 8,
          x + l * sx,
          y + (1 - sx) * l
        );
        g.stroke();
      }
    });
  }

  private puffTex() {
    return this.canvasTex(256, 256, (g, w) => {
      const d = g.createImageData(w, w);
      for (let y = 0; y < w; y++) {
        for (let x = 0; x < w; x++) {
          const u = x / w - 0.5;
          const v = y / w - 0.5;
          const r = Math.hypot(u, v) * 2;
          const n = this.fbm((x / w) * 0.45, (y / w) * 0.45);
          const a = clamp((1 - r) * 1.7) * clamp((n - 0.3) * 3.2);
          const i = (y * w + x) * 4;
          d.data[i] = d.data[i + 1] = d.data[i + 2] = 205 + n * 50;
          d.data[i + 3] = a * 255;
        }
      }
      g.putImageData(d, 0, 0);
    });
  }

  private makeMesh(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    parent?: THREE.Object3D
  ) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent?.add(m);
    return m;
  }

  private buildMainScene() {
    this.mainCam.rotation.order = "YXZ";

    // 4,200 twinkling stars
    const NS = 4200;
    const starGeo = new THREE.BufferGeometry();
    const sp = new Float32Array(NS * 3);
    const sk = new Float32Array(NS);
    for (let i = 0; i < NS; i++) {
      const a = this.rnd() * Math.PI * 2;
      const z = this.rnd() * 2 - 1;
      const q = Math.sqrt(1 - z * z);
      const r = 70 + this.rnd() * 110;
      sp.set([r * q * Math.cos(a), r * z, r * q * Math.sin(a)], i * 3);
      sk[i] = this.rnd();
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    starGeo.setAttribute("k", new THREE.BufferAttribute(sk, 1));
    this.starMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: 0 }, px: { value: 1 } },
      vertexShader:
        "attribute float k;uniform float t,px;varying float a;void main(){a=.35+.65*abs(sin(t*(.3+k)+k*40.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=px*(1.1+pow(k,6.)*3.2);}",
      fragmentShader:
        "varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.98,.94,a*smoothstep(.5,.1,d));}",
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.mainScene.add(this.stars);

    // Rare shooting star
    this.shootingStar = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.06),
      new THREE.MeshBasicMaterial({
        color: "#f0dfa4",
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.shootingStar.rotation.z = -0.36;
    this.shootingStar.visible = false;
    this.mainScene.add(this.shootingStar);

    // Layered fbm clouds
    const puff = this.puffTex();
    for (let i = 0; i < 34; i++) {
      const deep = i > 13;
      const m = new THREE.SpriteMaterial({
        map: puff,
        transparent: true,
        depthWrite: false,
        rotation: this.rnd() * Math.PI * 2,
        color: new THREE.Color().setScalar(0.52 + this.rnd() * 0.35),
      });
      const s = new THREE.Sprite(m);
      const a = this.rnd() * Math.PI * 2;
      const r = deep ? 1.5 + this.rnd() * 8 : 0;
      if (deep) {
        s.position.set(Math.cos(a) * r, -3 - this.rnd() * 13, 5 + Math.sin(a) * r);
      } else {
        s.position.set((this.rnd() - 0.5) * 26, (this.rnd() - 0.62) * 13, -13 + this.rnd() * 12);
      }
      const z = 7 + this.rnd() * 8;
      s.scale.set(z * 1.3, z, 1);
      s.userData = {
        o: 0.3 + this.rnd() * 0.4,
        v: (this.rnd() - 0.5) * 0.05,
        x: s.position.x,
        y: s.position.y,
        f: this.rnd() * 6,
      };
      this.clouds.push(s);
      this.mainScene.add(s);
    }

    // Well group faces upward (local -z is down)
    this.well.rotation.x = -Math.PI / 2;
    this.well.position.z = 5;
    this.mainScene.add(this.well);
    this.mainScene.add(new THREE.AmbientLight(0xffffff, 0.58));

    this.lamp = new THREE.PointLight(0xffdfb0, 65, 18);
    this.lamp.position.set(2, 1.5, -18.5);
    this.well.add(this.lamp);

    // Detailed Wooden Window
    this.win.position.z = -22;
    this.well.add(this.win);
    const frameMat = new THREE.MeshStandardMaterial({
      color: "#d9d4c8",
      map: this.paintTex("#e6e1d6", "#b9b2a3", 0),
      roughness: 0.72,
    });
    const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
    const cyl = (a: number, b: number, h: number, n = 40) =>
      new THREE.CylinderGeometry(a, b, h, n);

    for (const [x, y, a, b] of [
      [-1.62, 0, 0.26, 4.5],
      [1.62, 0, 0.26, 4.5],
      [0, 2.12, 3.5, 0.26],
      [0, -2.12, 3.5, 0.26],
    ] as const) {
      this.makeMesh(box(a, b, 0.5), frameMat, x, y, 0, this.win);
    }
    this.makeMesh(box(3.9, 0.16, 0.8), frameMat, 0, -2.33, 0.1, this.win);

    // Brass hinges
    const brass = new THREE.MeshStandardMaterial({
      color: "#b08a45",
      metalness: 0.75,
      roughness: 0.3,
    });
    for (const hy of [-1.4, 1.4]) {
      this.makeMesh(cyl(0.05, 0.05, 0.24, 12), brass, -1.48, hy, 0.12, this.win);
    }

    // Hinged sash with 6 panes + brass handle
    this.sash.position.set(-1.48, 0, 0.1);
    this.win.add(this.sash);
    const sashMat = new THREE.MeshStandardMaterial({
      color: "#efeadf",
      map: this.paintTex("#f1ede3", "#c6c0b2", 0),
      roughness: 0.68,
    });
    for (const [x, y, a, b] of [
      [0.13, 0, 0.24, 3.96],
      [2.83, 0, 0.24, 3.96],
      [1.48, 1.86, 2.9, 0.24],
      [1.48, -1.86, 2.9, 0.24],
      [1.48, 0, 0.09, 3.6],
      [1.48, 0.62, 2.6, 0.09],
      [1.48, -0.62, 2.6, 0.09],
    ] as const) {
      this.makeMesh(box(a, b, 0.16), sashMat, x, y, 0, this.sash);
    }
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 3.6),
      new THREE.MeshBasicMaterial({
        color: "#8fa3b0",
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    glass.position.set(1.48, 0, 0);
    this.sash.add(glass);

    this.handle.position.set(2.83, 0, 0.12);
    this.sash.add(this.handle);
    const knob = this.makeMesh(cyl(0.07, 0.07, 0.14), brass, 0, 0, 0, this.handle);
    knob.rotation.x = Math.PI / 2;
    this.makeMesh(box(0.09, 0.5, 0.07), brass, 0, -0.2, 0.09, this.handle);

    // Dust motes floating from window
    const dustPos = new Float32Array(120 * 3);
    for (let i = 0; i < 120; i++) {
      dustPos[i * 3] = (this.rnd() - 0.5) * 4.2;
      dustPos[i * 3 + 1] = (this.rnd() - 0.5) * 3.8;
      dustPos[i * 3 + 2] = this.rnd() * 4.5 - 2;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    this.dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        color: "#f0dfa4",
        size: 0.06,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    this.win.add(this.dustPoints);

    // Word Tunnel
    this.tunnel.position.z = -25;
    this.well.add(this.tunnel);
    const H = 1.55;
    const LEN = 38;

    const makeWord = (s: string) => {
      const px = 300;
      const g = document.createElement("canvas").getContext("2d")!;
      g.font = `500 ${px}px ${SERIF}`;
      const m = g.measureText(s);
      const h = Math.ceil(px * 0.76);
      const w = Math.min(2048, Math.ceil(m.width + 16));
      return {
        r: (m.width + 16) / h,
        t: this.canvasTex(w, h, (ctx) => {
          ctx.scale(w / (m.width + 16), 1);
          ctx.font = `500 ${px}px ${SERIF}`;
          ctx.fillStyle = "#d2d0cb";
          ctx.fillText(s, 8, h - 10);
        }),
      };
    };

    const tunnelLines = [
      ["FULL STACK.", "AI AUTOMATION.", "CURIOUS."],
      ["VOICE AGENTS.", "REST APIS.", "BUILDER."],
      ["PYTHON.", "REACT.", "NODE.", "AGENTIC."],
      ["OPEN SOURCE.", "PROBLEM SOLVER."],
    ];

    tunnelLines.forEach((ws, k) => {
      const wall = new THREE.Group();
      wall.rotation.z = (k * Math.PI) / 2;
      this.tunnel.add(wall);
      const ms = ws.map(makeWord);
      const sum = ms.reduce((a, m) => a + m.r, 0) + ms.length * 0.35;
      let z = 0;
      for (const m of ms) {
        const l = (m.r / sum) * LEN;
        const p = new THREE.Mesh(
          new THREE.PlaneGeometry(l, H * 1.8),
          new THREE.MeshBasicMaterial({
            map: m.t,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
        );
        p.matrixAutoUpdate = false;
        const X = V(0, 0, -1);
        const Z = V(-1, 0, 0);
        const Y = Z.clone().cross(X);
        p.matrix.makeBasis(X, Y, Z).setPosition(H, 0, -z - l / 2);
        wall.add(p);
        this.tunnelMeshes.push(p);
        z += l + (0.35 / sum) * LEN;
      }
    });

    // Central thin red telephone cord running down the tunnel
    const tunnelCordPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      tunnelCordPts.push(
        V(Math.sin(t * Math.PI * 4) * 0.14, Math.cos(t * Math.PI * 3) * 0.12, -t * 46)
      );
    }
    const tunnelCord = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tunnelCordPts), 90, 0.024, 8, false),
      new THREE.MeshBasicMaterial({ color: "#c8321f" })
    );
    this.tunnel.add(tunnelCord);

    // Experience letters
    this.exp.position.z = this.EZ;
    this.well.add(this.exp);
    this.letters = [..."EXPERIENCE"].map((c, i) => {
      const m = this.label([[c, 150]], { height: 0.95 });
      m.userData.i = i;
      this.exp.add(m);
      return m;
    });
  }

  private buildSky(stops: Array<[number, string]>) {
    const mat = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      map: this.canvasTex(16, 512, (g, w, h) => {
        const q = g.createLinearGradient(0, 0, 0, h);
        stops.forEach(([o, c]) => q.addColorStop(o, c));
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
      }),
    });
    return new THREE.Mesh(new THREE.SphereGeometry(180, 32, 24), mat);
  }

  private addSun(sc: THREE.Scene, x: number, y: number, z: number, c: number, i: number) {
    const l = new THREE.DirectionalLight(c, i);
    l.position.set(x, y, z);
    l.castShadow = true;
    const shadowRes = this.vw < 768 ? 1024 : 2048;
    l.shadow.mapSize.set(shadowRes, shadowRes);
    Object.assign(l.shadow.camera, {
      left: -32,
      right: 32,
      top: 32,
      bottom: -32,
      far: 160,
    });
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.04;
    l.shadow.autoUpdate = false;
    l.shadow.needsUpdate = true;
    l.target.position.set(0, 0, z > 0 ? -14 : -20);
    sc.add(l, l.target);
    return l;
  }

  private buildWorkScene() {
    this.workScene.fog = new THREE.Fog("#d8cda9", 22, 120);
    const sky = this.buildSky([
      [0, "#7f9bb5"],
      [0.32, "#a9bccb"],
      [0.44, "#e6dfc4"],
      [0.5, "#f0dfa4"],
      [1, "#d8cda9"],
    ]);
    this.workSkyMat = sky.material as THREE.MeshBasicMaterial;
    this.workScene.add(sky);

    this.workHemi = new THREE.HemisphereLight(0xcfe0f0, 0x6a4a32, 1.5);
    this.workScene.add(this.workHemi);
    this.workSun = this.addSun(this.workScene, -34, 24, 14, 0xffe2b0, 3);

    // Night stars for "Next"
    const sPos = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      sPos[i * 3] = (this.rnd() - 0.5) * 120;
      sPos[i * 3 + 1] = 8 + this.rnd() * 35;
      sPos[i * 3 + 2] = -this.rnd() * 110 + 15;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
    this.workStars = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ color: "#ece6d8", size: 0.2, transparent: true, opacity: 0 })
    );
    this.workScene.add(this.workStars);

    // Painted plain ground
    const t = this.paintTex("#5d3f2c", "#3a2519");
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(16, 16);
    const ground = this.makeMesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardMaterial({ map: t, roughness: 1 }),
      0,
      0,
      -60,
      this.workScene
    );
    ground.rotation.x = -Math.PI / 2;

    // Distant sculpted cliffs
    const cliffMat = new THREE.MeshStandardMaterial({
      color: "#c79a5c",
      map: this.paintTex("#cda266", "#8c6237", 0),
      roughness: 1,
      flatShading: true,
    });
    for (let i = 0; i < 16; i++) {
      const r = 5 + this.rnd() * 8;
      const g = new THREE.IcosahedronGeometry(r, 2);
      const p = g.attributes.position!;
      for (let j = 0; j < p.count; j++) {
        const v = V().fromBufferAttribute(p, j);
        const k = 0.72 + this.fbm(v.x * 0.03 + i, v.z * 0.03 + v.y * 0.02) * 0.6;
        p.setXYZ(j, v.x * k * 1.5, Math.min(v.y * k, r * 0.62), v.z * k);
      }
      g.computeVertexNormals();
      this.makeMesh(g, cliffMat, -72 + i * 9.5 + this.rnd() * 5, -0.6, -84 - this.rnd() * 16, this.workScene);
    }

    // Long wooden table
    const wood = new THREE.MeshStandardMaterial({
      map: this.paintTex("#a8602f", "#6d3517", 0),
      roughness: 0.78,
    });
    const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
    const cyl = (a: number, b: number, h: number, n = 40) =>
      new THREE.CylinderGeometry(a, b, h, n);
    this.makeMesh(box(4.2, 0.34, 34), wood, -3.6, 1.13, -13.6, this.workScene);
    const legGeo = box(0.28, 1, 0.28);
    const legs = new THREE.InstancedMesh(legGeo, wood, 12);
    legs.castShadow = legs.receiveShadow = true;
    const dummy = new THREE.Object3D();
    let legIdx = 0;
    for (let i = 0; i < 6; i++) {
      for (const x of [-5.4, -1.8]) {
        dummy.position.set(x, 0.48, 2.9 - i * 6.6);
        dummy.updateMatrix();
        legs.setMatrixAt(legIdx++, dummy.matrix);
      }
    }
    this.workScene.add(legs);

    // Giant Red Rotary Telephone (clickable!)
    const phone = this.giantPhoneGroup;
    phone.position.set(-3.5, 1.3, 0.4);
    phone.rotation.y = 0.42;
    phone.scale.setScalar(1.18);
    this.workScene.add(phone);

    const redM = new THREE.MeshStandardMaterial({ color: "#c8321f", roughness: 0.32, metalness: 0.05 });
    const cream = new THREE.MeshStandardMaterial({ color: "#efe3c6", roughness: 0.5 });
    const dark = new THREE.MeshStandardMaterial({ color: "#231512" });
    const brass = new THREE.MeshStandardMaterial({ color: "#c99a4a", metalness: 0.7, roughness: 0.3 });

    const s = new THREE.Shape();
    s.moveTo(-0.85, 0);
    s.lineTo(0.95, 0);
    s.quadraticCurveTo(1.02, 0.16, 0.86, 0.34);
    s.lineTo(0.12, 1.18);
    s.quadraticCurveTo(-0.05, 1.34, -0.32, 1.3);
    s.lineTo(-0.6, 1.22);
    s.quadraticCurveTo(-0.92, 0.7, -0.85, 0);
    const bodyGeo = new THREE.ExtrudeGeometry(s, {
      depth: 1.7,
      bevelEnabled: true,
      bevelSize: 0.1,
      bevelThickness: 0.12,
      bevelSegments: 6,
      curveSegments: 16,
    });
    bodyGeo.translate(0, 0.1, -0.85);
    const bMesh = this.makeMesh(bodyGeo, redM, 0, 0, 0, phone);
    bMesh.rotation.y = -Math.PI / 2;

    const face = new THREE.Group();
    face.position.set(0, 0.87, 0.6);
    face.rotation.x = Math.PI / 2 - 0.84;
    phone.add(face);
    this.makeMesh(cyl(0.72, 0.75, 0.1, 56), brass, 0, 0.03, 0, face);
    this.makeMesh(cyl(0.66, 0.66, 0.1, 56), cream, 0, 0.07, 0, face);
    this.giantDialGroup.position.set(0, 0.085, 0);
    face.add(this.giantDialGroup);
    const holeMesh = new THREE.InstancedMesh(cyl(0.092, 0.092, 0.1, 18), dark, 10);
    const holeDummy = new THREE.Object3D();
    for (let i = 0; i < 10; i++) {
      const a = 0.75 + i * 0.5;
      holeDummy.position.set(Math.cos(a) * 0.47, 0, Math.sin(a) * 0.47);
      holeDummy.updateMatrix();
      holeMesh.setMatrixAt(i, holeDummy.matrix);
    }
    this.giantDialGroup.add(holeMesh);
    this.makeMesh(cyl(0.25, 0.27, 0.13, 40), redM, 0, 0.09, 0, face);
    for (const x of [-0.62, 0.62]) {
      for (const z of [-0.02, -0.46]) {
        const p = this.makeMesh(cyl(0.06, 0.09, 0.34, 20), brass, x, 1.5, z - 0.12, phone);
        p.rotation.z = x > 0 ? -0.2 : 0.2;
      }
    }
    this.hoverTargets.push(bMesh);

    // Off-hook receiver & coiled cord
    const rec = new THREE.Group();
    rec.position.set(-1.95, 1.52, 2.1);
    rec.rotation.set(0, 0.75, 0);
    this.workScene.add(rec);
    const arc = new THREE.CatmullRomCurve3([
      V(-0.95, 0.05, 0),
      V(-0.6, 0.34, 0),
      V(0, 0.44, 0),
      V(0.6, 0.34, 0),
      V(0.95, 0.05, 0),
    ]);
    this.makeMesh(new THREE.TubeGeometry(arc, 40, 0.15, 18), redM, 0, 0, 0, rec);
    for (const x of [-0.98, 0.98]) {
      this.makeMesh(cyl(0.24, 0.35, 0.3, 36), redM, x, -0.02, 0, rec);
      this.makeMesh(cyl(0.28, 0.28, 0.05, 36), dark, x, -0.19, 0, rec);
    }

    const coilPts: THREE.Vector3[] = [];
    const turns = 17;
    const cFrom = V(-4.6, 1.5, 1.2);
    const cTo = V(-2.7, 1.55, 2.8);
    for (let i = 0; i <= turns * 14; i++) {
      const t2 = i / (turns * 14);
      const p = cFrom.clone().lerp(cTo, t2);
      p.y -= Math.sin(t2 * Math.PI) * 0.02;
      const w = t2 * turns * Math.PI * 2;
      p.x += Math.cos(w) * 0.085 * 0.8;
      p.y += Math.sin(w) * 0.085;
      coilPts.push(p);
    }
    this.makeMesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 500, 0.03, 7),
      new THREE.MeshStandardMaterial({ color: "#8f2415", roughness: 0.4 }),
      0,
      0,
      0,
      this.workScene
    );

    // Lone open door & leaning ladder
    const doorG = new THREE.Group();
    doorG.position.set(5.2, 0, -12);
    doorG.rotation.y = -0.35;
    this.workScene.add(doorG);
    const df = new THREE.MeshStandardMaterial({ color: "#e9e0c9" });
    const db = new THREE.MeshStandardMaterial({
      color: "#3f7480",
      map: this.paintTex("#4c8793", "#2c5661", 0),
    });
    this.makeMesh(box(0.2, 4.4, 0.3), df, -1.1, 2.2, 0, doorG);
    this.makeMesh(box(0.2, 4.4, 0.3), df, 1.1, 2.2, 0, doorG);
    this.makeMesh(box(2.4, 0.2, 0.3), df, 0, 4.4, 0, doorG);
    const leaf = new THREE.Group();
    leaf.position.set(1, 0, 0);
    leaf.rotation.y = 0.95;
    doorG.add(leaf);
    this.makeMesh(box(2, 4.2, 0.1), db, -1, 2.15, 0, leaf);
    for (const y of [1.2, 3.05]) {
      this.makeMesh(box(1.4, 1.35, 0.05), new THREE.MeshStandardMaterial({ color: "#326370" }), -1, y, 0.06, leaf);
    }
    this.makeMesh(new THREE.SphereGeometry(0.09, 20, 16), brass, -1.8, 2.05, 0.13, leaf);

    const lad = new THREE.Group();
    lad.position.set(-6.5, 0, -27);
    lad.rotation.set(-0.12, 0.5, -0.2);
    this.workScene.add(lad);
    const lm = new THREE.MeshStandardMaterial({ color: "#8a5a34" });
    for (const x of [-0.55, 0.55]) this.makeMesh(box(0.14, 11, 0.14), lm, x, 5.4, 0, lad);
    const rungs = new THREE.InstancedMesh(box(1.1, 0.1, 0.1), lm, 14);
    const rungDummy = new THREE.Object3D();
    for (let i = 0; i < 14; i++) {
      rungDummy.position.set(0, 0.7 + i * 0.74, 0);
      rungDummy.updateMatrix();
      rungs.setMatrixAt(i, rungDummy.matrix);
    }
    lad.add(rungs);

    // Timeline route starting at the receiver
    this.roadPoints = TIMELINE_STOPS.map((_, i) =>
      V(i ? (i % 2 ? -1.35 : 1.35) : 0.45, 1.95 + Math.sin(i * 1.7) * 0.25, 1.2 - i * 6.6)
    );
    this.workRoute = new THREE.CatmullRomCurve3(this.roadPoints);
    const lead = new THREE.CatmullRomCurve3([
      V(-1.2, 1.55, 1.45),
      V(-0.6, 1.7, 1.7),
      V(-0.1, 2.1, 1.6),
      this.roadPoints[0]!,
    ]);
    const white = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });
    this.workScene.add(new THREE.Mesh(new THREE.TubeGeometry(lead, 40, 0.022, 8), white));
    this.workCord = new THREE.Mesh(new THREE.TubeGeometry(this.workRoute, this.SEG, 0.022, 8), white);
    this.workScene.add(this.workCord);
    this.workDash = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(this.workRoute.getPoints(600)),
      new THREE.LineDashedMaterial({
        color: "#ffffff",
        dashSize: 0.22,
        gapSize: 0.2,
        transparent: true,
        opacity: 0.8,
        fog: false,
      })
    );
    this.workDash.computeLineDistances();
    this.workScene.add(this.workDash);

    // Voice pulse traveling along cord
    this.workPulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 14, 14),
      new THREE.MeshBasicMaterial({ color: "#c8321f", fog: false })
    );
    this.workScene.add(this.workPulse);

    // Small ringing red phone at final stop ("Next: ?")
    const endPt = this.roadPoints[this.roadPoints.length - 1]!;
    this.endPhoneGroup.position.set(endPt.x, endPt.y - 0.55, endPt.z - 0.9);
    this.endPhoneGroup.scale.setScalar(0.36);
    this.workScene.add(this.endPhoneGroup);
    const endBody = this.makeMesh(bodyGeo, redM, 0, 0, 0, this.endPhoneGroup);
    endBody.rotation.y = -Math.PI / 2;
    this.makeMesh(new THREE.TubeGeometry(arc, 24, 0.14, 12), redM, 0, 1.58, -0.22, this.endPhoneGroup);
    this.hoverTargets.push(endBody);

    this.buildWorkStops();
  }

  public buildWorkStops() {
    for (const s of this.workStops) this.workScene.remove(s.g);
    const cubeG = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.24, 0.24, 0.24));
    this.workStops = TIMELINE_STOPS.map((r, i) => {
      const g = new THREE.Group();
      const pt = this.roadPoints[i]!;
      g.position.copy(pt);
      const cube = new THREE.LineSegments(
        cubeG,
        new THREE.LineBasicMaterial({ color: "#ffffff", fog: false })
      );
      g.add(cube);

      const left = i % 2 === 1;
      const al: CanvasTextAlign = this.tall ? "center" : left ? "right" : "left";
      const t = this.label(
        [
          [r.year, 46, SANS],
          [r.title, 96, SERIF, "#ffffff", 6],
          [r.subtitle, 40, SANS, "#ffffff", 10],
        ],
        { align: al, outline: 9, height: 1.22 }
      );
      const lim = this.tall ? 2.5 : 3.7;
      if (t.userData.w > lim) {
        const k = lim / t.userData.w;
        t.scale.setScalar(k);
        t.userData.w *= k;
        t.userData.h *= k;
      }
      t.position.set(
        this.tall ? 0 : (left ? -1 : 1) * (t.userData.w / 2 + 0.3),
        this.tall ? t.userData.h / 2 + 0.35 : 0.42,
        0
      );
      t.renderOrder = 5;
      g.add(t);
      this.workScene.add(g);
      return { g, cube, t };
    });
  }

  private buildProjectsScene() {
    this.projScene.fog = new THREE.Fog("#dfe6ea", 16, 75);
    this.projScene.add(
      this.buildSky([
        [0, "#9db9cf"],
        [0.3, "#c6d5df"],
        [0.45, "#f2ece0"],
        [0.52, "#e9ecec"],
        [1, "#dfe6ea"],
      ])
    );
    this.projScene.add(new THREE.HemisphereLight(0xf4f7ff, 0x7b7468, 1.7));
    this.addSun(this.projScene, 14, 18, -2, 0xfff1d8, 2.4);

    // Mountain ridges
    const ridge = (r: number, col: string, base: number, amp: number, f: number, sd: number) => {
      const t = this.canvasTex(2048, 512, (g, w, h) => {
        const q = g.createLinearGradient(0, h * 0.12, 0, h);
        q.addColorStop(0, col);
        q.addColorStop(0.42, col);
        q.addColorStop(0.85, "#e6ecef");
        q.addColorStop(1, "#e6ecef00");
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= w; x += 3) {
          const n = this.fbm((x / w) * f + sd, sd);
          const k = Math.pow(Math.abs(this.noise2D((x / w) * f * 1.4 + sd, 3 + sd) * 2 - 1), 1.5);
          g.lineTo(x, h * (0.62 - (n * 0.5 + k * 0.5) * 0.62));
        }
        g.lineTo(w, h);
        g.fill();
        g.globalCompositeOperation = "source-atop";
        for (let i = 0; i < 420; i++) {
          g.globalAlpha = 0.04 + this.rnd() * 0.1;
          g.strokeStyle = this.rnd() < 0.6 ? "#fff" : "#5d7486";
          g.lineWidth = 2 + this.rnd() * 9;
          const x = this.rnd() * w;
          const y = h * (0.15 + this.rnd() * 0.6);
          const l = 30 + this.rnd() * 110;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + l, y + l * (0.25 + this.rnd() * 0.35));
          g.stroke();
        }
      });
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, amp, 72, 1, true, Math.PI - 1.75, 3.5),
        new THREE.MeshBasicMaterial({
          map: t,
          transparent: true,
          depthWrite: false,
          side: THREE.BackSide,
          fog: false,
        })
      );
      m.position.set(0, base, 6);
      this.projScene.add(m);
    };
    ridge(70, "#b9cad6", 5, 30, 0.4, 0.2);
    ridge(52, "#9db3c3", 1.5, 22, 0.55, 1.3);
    ridge(36, "#8299a8", -2, 15, 0.7, 2.6);

    // Sculpted rock outcrop
    const rock = new THREE.MeshStandardMaterial({
      color: "#6b5140",
      map: this.paintTex("#8a6a52", "#3d2d24", 0),
      flatShading: true,
      roughness: 1,
    });
    const stone = (x: number, y: number, z: number, r: number, sx: number, sy: number) => {
      const g = new THREE.IcosahedronGeometry(r, 3);
      const p = g.attributes.position!;
      for (let j = 0; j < p.count; j++) {
        const v = V().fromBufferAttribute(p, j);
        const k = 0.68 + this.fbm(v.x * 0.07 + x + 3, v.y * 0.07 + v.z * 0.06 + z + 3) * 0.75;
        p.setXYZ(j, v.x * k * sx, v.y * k * sy, v.z * k);
      }
      g.computeVertexNormals();
      return this.makeMesh(g, rock, x, y, z, this.projScene);
    };
    stone(0, -1.75, -0.2, 1.7, 1.05, 1.05);
    stone(-1.7, -2.7, 0.3, 1.7, 1.1, 1);
    stone(1.8, -2.9, 0.2, 1.8, 1.1, 1);
    stone(0.4, -3.6, 1.6, 2.2, 1.5, 0.9);
    for (const [x, y, z, r] of [
      [-15, -7.2, -15, 4.2],
      [17, -7.6, -18, 4.6],
      [-27, -8, -24, 6],
    ] as const) {
      stone(x, y, z, r, 1.5, 0.95);
    }

    // Figure in dark green coat
    const man = this.coatFigure;
    man.position.set(0, -0.12, 0);
    man.scale.setScalar(1.05);
    this.projScene.add(man);

    const coat = new THREE.MeshStandardMaterial({
      color: "#1f4a41",
      map: this.paintTex("#2c6054", "#12302a", 0),
      roughness: 1,
      side: THREE.DoubleSide,
    });
    const tr = new THREE.MeshStandardMaterial({ color: "#1a2526" });
    const hair = new THREE.MeshStandardMaterial({
      color: "#b5742f",
      map: this.paintTex("#c98238", "#8a5320", 0),
    });
    const skin = new THREE.MeshStandardMaterial({ color: "#d9a883" });
    const dark = new THREE.MeshStandardMaterial({ color: "#231512" });
    const cyl = (a: number, b: number, h: number, n = 16) =>
      new THREE.CylinderGeometry(a, b, h, n);

    for (const x of [-0.13, 0.13]) {
      const l = this.makeMesh(cyl(0.1, 0.085, 0.85, 16), tr, x, 0.36, 0, man);
      l.rotation.z = x * 0.25;
      this.makeMesh(new THREE.SphereGeometry(0.12, 16, 12), dark, x * 1.2, -0.04, -0.05, man).scale.set(
        1,
        0.6,
        1.6
      );
    }
    const lathe = new THREE.LatheGeometry(
      [
        [0.36, 0.42],
        [0.35, 0.6],
        [0.28, 0.92],
        [0.25, 1.08],
        [0.3, 1.34],
        [0.31, 1.5],
        [0.2, 1.62],
        [0.09, 1.68],
      ].map((a) => new THREE.Vector2(...a)),
      36
    );
    this.coatMesh = this.makeMesh(lathe, coat, 0, 0, 0, man);
    this.coatMesh.scale.z = 0.74;
    this.makeMesh(new THREE.BoxGeometry(0.02, 0.5, 0.02), dark, 0, 0.68, 0.235, man);
    const arm = (a: Array<[number, number, number]>) =>
      this.makeMesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a.map((p) => V(...p))), 24, 0.085, 14),
        coat,
        0,
        0,
        0,
        man
      );
    arm([
      [-0.25, 1.5, 0],
      [-0.42, 1.22, 0.04],
      [-0.36, 0.98, -0.12],
    ]);
    arm([
      [0.25, 1.5, 0],
      [0.44, 1.26, -0.02],
      [0.6, 1.08, -0.14],
    ]);
    this.makeMesh(new THREE.SphereGeometry(0.07, 14, 12), skin, 0.62, 1.06, -0.15, man);
    const st = this.makeMesh(
      cyl(0.02, 0.025, 1.5, 10),
      new THREE.MeshStandardMaterial({ color: "#4a2f1c" }),
      0.68,
      0.55,
      -0.17,
      man
    );
    st.rotation.z = 0.09;

    this.makeMesh(cyl(0.075, 0.09, 0.16, 16), skin, 0, 1.7, 0, man);
    this.figureHead.position.set(0, 1.86, -0.03);
    man.add(this.figureHead);
    this.makeMesh(new THREE.SphereGeometry(0.15, 24, 20), skin, 0, 0, 0, this.figureHead);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      this.makeMesh(
        new THREE.IcosahedronGeometry(0.075 + this.rnd() * 0.03, 1),
        hair,
        Math.cos(a) * 0.1,
        0.06 + this.rnd() * 0.07,
        0.06 + Math.sin(a) * 0.09,
        this.figureHead
      );
    }
    this.makeMesh(new THREE.SphereGeometry(0.155, 20, 16), hair, 0, 0.03, 0.06, this.figureHead);

    // Drifting mist
    const puff = this.puffTex();
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: puff,
          transparent: true,
          depthWrite: false,
          opacity: 0.75,
          fog: false,
          rotation: this.rnd() * 6,
        })
      );
      s.position.set((this.rnd() - 0.5) * 46, -3.4 - this.rnd() * 1.6, -4 - this.rnd() * 20);
      const z = 9 + this.rnd() * 9;
      s.scale.set(z * 1.9, z * 0.75, 1);
      s.userData = { x: s.position.x, f: this.rnd() * 6 };
      this.mist.push(s);
      this.projScene.add(s);
    }

    // Distant soaring birds
    for (let i = 0; i < 4; i++) {
      const bird = new THREE.Mesh(
        new THREE.PlaneGeometry(0.45, 0.05),
        new THREE.MeshBasicMaterial({ color: "#1c262e", side: THREE.DoubleSide })
      );
      bird.position.set((i - 1.5) * 5, 4.2 + i * 0.4, -18 - i * 2);
      this.birds.push(bird);
      this.projScene.add(bird);
    }

    this.projCam.position.set(0, 2.05, 6);
  }

  private buildPaintingPortals() {
    const rt = () =>
      new THREE.WebGLRenderTarget(720, 720, { type: THREE.HalfFloatType, samples: 4 });
    const glassM = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
    });
    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(4.1, 4.1, 0.5));

    const tri = (k: number) => {
      const a = k ? [2, 2, -2, 2, 2, -2] : [-2, 2, -2, -2, 2, -2];
      const g = new THREE.BufferGeometry();
      const pos: number[] = [];
      const uv: number[] = [];
      for (let i = 0; i < 6; i += 2) {
        pos.push(a[i]!, a[i + 1]!, 0);
        uv.push((a[i]! + 2) / 4, (a[i + 1]! + 2) / 4);
      }
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    };
    this.triGeos = [tri(0), tri(1)];

    const defs: Array<{ id: "work" | "projects"; sc: THREE.Scene; c: THREE.PerspectiveCamera; x: number }> = [
      { id: "work", sc: this.workScene, c: this.workCam, x: -2 },
      { id: "projects", sc: this.projScene, c: this.projCam, x: 2 },
    ];

    for (const def of defs) {
      const target = rt();
      const g = new THREE.Group();
      this.exp.add(g);
      const m = new THREE.Mesh(
        this.sqGeo,
        new THREE.MeshBasicMaterial({ map: target.texture, side: THREE.DoubleSide })
      );
      g.add(m);
      const box = new THREE.Group();
      box.scale.setScalar(0.001);
      box.add(
        new THREE.Mesh(new THREE.BoxGeometry(4.1, 4.1, 0.5), glassM),
        new THREE.LineSegments(boxEdges, new THREE.LineBasicMaterial({ color: "#ffffff" }))
      );
      g.add(box);
      this.pics.push({
        id: def.id,
        sc: def.sc,
        c: def.c,
        rt: target,
        g,
        m,
        box,
        over: false,
        hv: 0,
        open: 0,
        rect: null,
        x: def.x,
      });
    }
  }

  public layout = () => {
    this.vw = window.innerWidth;
    this.vh = window.innerHeight;
    const quality = usePortfolioStore.getState().quality;
    const maxDpr = quality === "high" ? 2 : quality === "medium" ? 1.5 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    this.renderer.setSize(this.vw, this.vh, false);
    this.starMat.uniforms.px!.value = this.renderer.getPixelRatio() * 1.3;
    this.mainCam.aspect = this.vw / this.vh;
    this.mainCam.updateProjectionMatrix();

    const wasTall = this.tall;
    this.tall = this.vw / this.vh < 0.8;

    const visH = 2 * Math.tan(30 * DEG) * 8;
    const visW = (visH * this.vw) / this.vh;
    const k = this.tall
      ? Math.min((visW * 0.84) / 4, 1.4)
      : Math.min((visW * 0.8) / 8, (visH * 0.56) / 4, 1.22);

    this.exp.scale.setScalar(k);
    this.exp.position.y = this.tall ? 0.55 : 0.42;

    this.pics.forEach((p, i) => {
      p.g.position.x = this.tall ? 0 : p.x;
      p.m.geometry = this.tall ? this.triGeos[i]! : this.sqGeo;
      p.box.visible = !this.tall;
    });

    const sp = Math.min(0.82, (this.tall ? 4 : 8) / 10);
    this.letters.forEach((m, i) => {
      m.position.x = (i - 4.5) * sp;
      m.scale.setScalar(this.tall ? 0.55 : 0.8);
      m.userData.y = this.tall ? 2.5 : 2.55;
    });

    if (wasTall !== this.tall) this.buildWorkStops();
  };

  public setHoveredPainting(id: "work" | "projects" | null) {
    this.hoveredPainting = id;
    for (const p of this.pics) p.over = p.id === id;
  }

  public setActiveRoom(id: "work" | "projects" | null) {
    if (id && !this.activeRoom) {
      this.openedAt = performance.now();
      this.dashReveal = 0;
      this.yaw = 0;
      this.yawTarget = 0;
    }
    this.activeRoom = id;
  }

  public handleWorkClick(clientX: number, clientY: number) {
    if (this.activeRoom !== "work") return;
    this.pointerNDC.x = (clientX / this.vw) * 2 - 1;
    this.pointerNDC.y = -(clientY / this.vh) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.workCam);
    const hits = this.raycaster.intersectObjects(this.hoverTargets, true);
    if (hits.length === 0) return;
    const hitObj = hits[0]!.object;
    let cur: THREE.Object3D | null = hitObj;
    while (cur) {
      if (cur === this.giantPhoneGroup) {
        this.giantDialTarget += Math.PI * 1.4;
        this.callbacks.onGiantPhoneClick();
        return;
      }
      if (cur === this.endPhoneGroup) {
        this.callbacks.onPickupClick();
        return;
      }
      cur = cur.parent;
    }
  }

  private pathY(s: number) {
    const KEYS: Array<[number, number]> = [
      [0, 0],
      [0.12, 0],
      [0.4, -16.5],
      [0.5, -18.6],
      [0.56, -23.5],
      [0.8, -61],
      [0.9, -70],
      [1, -70],
    ];
    for (let i = 1; i < KEYS.length; i++) {
      if (s <= KEYS[i]![0]) {
        const [a, b] = KEYS[i - 1]!;
        const [c, d] = KEYS[i]!;
        return THREE.MathUtils.lerp(b, d, (s - a) / (c - a));
      }
    }
    return -70;
  }

  public renderFrame(now: number, rawDt: number) {
    if (this.disposed) return;

    const dt = Math.min(0.05, rawDt);
    const store = usePortfolioStore.getState();
    if (store.quickViewOpen || document.hidden) return;

    // Auto quality check in first 3s + sustained <45fps step-down (and at most 1 step-up)
    this.fpsFrames++;
    this.fpsTime += dt;
    if (!this.qualityChecked && this.fpsTime >= 2.6) {
      const fps = this.fpsFrames / this.fpsTime;
      this.qualityChecked = true;
      if (fps < 32 && store.quality !== "low") {
        store.setQuality("low");
        this.layout();
      } else if (fps < 45 && store.quality === "high") {
        store.setQuality("medium");
        this.layout();
      }
      this.fpsFrames = 0;
      this.fpsTime = 0;
    } else if (this.qualityChecked && this.fpsTime >= 2.0) {
      const fps = this.fpsFrames / this.fpsTime;
      if (fps < 45) {
        this.lowFpsTime += this.fpsTime;
        if (this.lowFpsTime >= 2.0) {
          if (store.quality === "high") {
            store.setQuality("medium");
            this.layout();
          } else if (store.quality === "medium") {
            store.setQuality("low");
            this.layout();
          }
          this.lowFpsTime = 0;
        }
      } else {
        this.lowFpsTime = 0;
        if (fps > 56 && !this.upgradedOnce && store.quality === "medium") {
          this.upgradedOnce = true;
          store.setQuality("high");
          this.layout();
        }
      }
      this.fpsFrames = 0;
      this.fpsTime = 0;
    }

    const calm = store.reducedMotion;
    this.time += calm ? 0 : dt;
    if (store.introDone) this.born += dt;

    const s = scrollState.progress;
    const tilt = smoothstep(0.02, 0.24, s);
    const y = this.pathY(s);

    const swx = calm || this.activeRoom ? 0 : -scrollState.smoothMouseX * 0.035;
    const swy = calm || this.activeRoom ? 0 : scrollState.smoothMouseY * 0.02;

    this.mainCam.position.set(0, y, 5);
    this.mainCam.rotation.set(
      (-Math.PI / 2) * tilt + swy * (1 - tilt),
      swx * (1 - tilt),
      tilt * swx
    );

    // Stars & rare shooting star
    this.stars.position.y = y;
    this.stars.visible = store.theme !== "ocean";
    this.starMat.uniforms.t!.value = this.time;

    const st = this.shootingTimer;
    st.next -= dt;
    if (st.next <= 0 && st.active < 0) {
      st.active = 0;
      st.sx = -18 + Math.random() * 24;
      st.sy = 6 + Math.random() * 10;
      st.next = 12 + Math.random() * 8;
    }
    if (st.active >= 0) {
      st.active += dt * 1.15;
      this.shootingStar.visible = true;
      this.shootingStar.position.set(st.sx + st.active * 24, st.sy - st.active * 9, -26);
      const sm = this.shootingStar.material as THREE.MeshBasicMaterial;
      sm.opacity = Math.sin(Math.min(st.active, 1) * Math.PI) * 0.85;
      if (st.active >= 1) {
        st.active = -1;
        this.shootingStar.visible = false;
      }
    }

    // Clouds with mouse repulsion
    for (const c of this.clouds) {
      c.visible = s < 0.5;
      if (!c.visible) continue;
      const u = c.userData;
      const repelX = scrollState.smoothMouseX * (u.x > 0 ? 1.2 : -1.2);
      const repelY = -scrollState.smoothMouseY * 0.6;
      c.position.x = damp(c.position.x, u.x + Math.sin(this.time * 0.05 + u.f) * 1.6 + repelX, 3, dt);
      c.position.y = damp(c.position.y, u.y + repelY, 3, dt);
      c.material.rotation += u.v * dt;
      const d = c.position.distanceTo(this.mainCam.position);
      c.material.opacity = u.o * 0.64 * clamp((d - 2.2) / 6) * (1 - remapClamped(s, 0.3, 0.42));
    }

    // Window & dust
    this.win.visible = this.lamp.visible = s > 0.1 && s < 0.62;
    this.handle.rotation.z = (-Math.PI / 2) * smoothstep(0.38, 0.43, s);
    this.sash.rotation.y = -1.9 * smoothstep(0.42, 0.51, s);
    this.dustPoints.rotation.z = this.time * 0.05;

    // Word tunnel twist & velocity stretch
    this.tunnel.visible = s > 0.44 && s < 0.9;
    this.tunnel.rotation.z = smoothstep(0.54, 0.82, s) * (Math.PI / 2);
    const speedStretch = 1 + clamp(Math.abs(scrollState.smoothVelocity) * 16, 0, 0.3);
    for (const tm of this.tunnelMeshes) tm.scale.y = speedStretch;

    // Experience letters
    const e = remapClamped(s, 0.79, 0.86);
    this.exp.visible = e > 0;
    this.letters.forEach((m, i) => {
      const k = smoothstep(0.83 + i * 0.006, 0.9 + i * 0.006, s);
      m.position.y = m.userData.y + (1 - k) * (3 + i * 0.5);
      (m.material as THREE.MeshBasicMaterial).opacity = k;
    });

    // Paintings & projected rects
    const ready = s > 0.87;
    let topPic: (typeof this.pics)[number] | null = null;
    for (const p of this.pics) {
      const isActive = this.activeRoom === p.id;
      p.open = damp(p.open, isActive ? 1 : 0, isActive ? 6 : 7, dt);
      if (p.open < 0.002 && !isActive) p.open = 0;
      if (p.open > 0) topPic = p;

      p.hv = damp(p.hv, p.over && !this.activeRoom && !this.tall ? 1 : 0, 9, dt);
      p.g.position.z = p.hv * 0.5;
      p.g.rotation.y = p.hv * -scrollState.smoothMouseX * 0.08;
      p.g.rotation.x = p.hv * scrollState.smoothMouseY * 0.06;
      p.box.scale.setScalar(Math.max(0.001, p.hv));
      p.box.position.z = -0.27;
      (p.m.material as THREE.MeshBasicMaterial).color.setScalar(e);

      if (ready) {
        const k = this.exp.scale.x;
        const proj = (sx: number, sy: number): [number, number] => {
          this.v3.set(p.g.position.x + sx, sy, 0).multiplyScalar(k);
          this.v3.y += this.exp.position.y;
          this.v3.z += this.EZ;
          this.well.localToWorld(this.v3).project(this.mainCam);
          return [((this.v3.x + 1) / 2) * this.vw, ((1 - this.v3.y) / 2) * this.vh];
        };
        const a = proj(-2, 2);
        const b = proj(2, -2);
        p.rect = { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] };
      } else {
        p.rect = null;
      }
    }

    // Work & Education scene updates
    const workPic = this.pics[0]!;
    const isW = this.activeRoom === "work";
    if (isW) {
      scrollState.workProgress = damp(scrollState.workProgress, scrollState.targetWorkProgress, 4.5, dt);
    } else if (!workPic.open) {
      scrollState.workProgress = 0;
    }
    const tp = clamp(scrollState.workProgress);

    // Reuse pre-allocated pickupScreen object
    const pickupScreen = this.pickupScreenReuse;
    pickupScreen.visible = false;
    if (e > 0) {
      const a = smoothstep(0, 1, clamp(workPic.open));
      const q = this.workRoute.getPoint(tp);
      const n = TIMELINE_STOPS.length - 1;
      const at = tp * n;
      const cx = this.tall ? q.x : q.x * 1.65 + (tp < 0.08 ? (1 - tp / 0.08) * -0.15 : 0);
      const cz = q.z + (this.tall ? 6.6 : 5.7);

      this.workCam.position.set(
        THREE.MathUtils.lerp(-1.9, cx, a),
        THREE.MathUtils.lerp(2.75, q.y + 0.35, a),
        THREE.MathUtils.lerp(7.2, cz, a)
      );
      this.workCam.rotation.set(THREE.MathUtils.lerp(-0.13, -0.02, a), 0, 0);

      this.workCord.geometry.setDrawRange(0, Math.floor(tp * this.SEG) * 48);
      if (isW && now - this.openedAt > 700) {
        this.dashReveal = Math.min(1, this.dashReveal + dt);
      } else if (!isW) {
        this.dashReveal = 0;
      }
      this.workDash.geometry.setDrawRange(0, Math.floor(this.dashReveal * 601));

      // Voice pulse traveling ahead on the line
      const pulseT = (tp + 0.04 + ((this.time * 0.07) % 0.14)) % 1;
      this.workRoute.getPointAt(pulseT, this.workPulse.position);

      // Time of day lighting & fog
      if (tp < 0.33) {
        const t = tp / 0.33;
        this.fogTmp.lerpColors(this.skyDawn, this.skyDay, t);
        this.lightTmp.lerpColors(this.lightDawn, this.lightDay, t);
      } else if (tp < 0.66) {
        const t = (tp - 0.33) / 0.33;
        this.fogTmp.lerpColors(this.skyDay, this.skyGolden, t);
        this.lightTmp.lerpColors(this.lightDay, this.lightGolden, t);
      } else {
        const t = (tp - 0.66) / 0.34;
        this.fogTmp.lerpColors(this.skyGolden, this.skyNight, t);
        this.lightTmp.lerpColors(this.lightGolden, this.lightNight, t);
      }
      if (this.workScene.fog instanceof THREE.Fog) this.workScene.fog.color.copy(this.fogTmp);
      this.workSkyMat.color.copy(this.fogTmp).multiplyScalar(1.3);
      this.workSun.color.copy(this.lightTmp);
      this.workSun.intensity = tp > 0.72 ? 1.4 : 2.8;
      this.workHemi.intensity = tp > 0.72 ? 0.6 : 1.45;
      (this.workStars.material as THREE.PointsMaterial).opacity = clamp((tp - 0.62) / 0.25, 0, 0.9);

      // Giant dial spin + ringing end phone shake
      this.giantDialGroup.rotation.y = damp(this.giantDialGroup.rotation.y, this.giantDialTarget, 8, dt);
      const burst = Math.sin(this.time * 2.2) > -0.15 ? 1 : 0;
      this.endPhoneGroup.rotation.z = burst * Math.sin(this.time * 48) * 0.08;

      if (isW && tp > 0.85) {
        this.v3.copy(this.endPhoneGroup.position).add(V(0, 0.95, 0)).project(this.workCam);
        pickupScreen.x = ((this.v3.x + 1) / 2) * this.vw;
        pickupScreen.y = ((1 - this.v3.y) / 2) * this.vh;
        pickupScreen.visible = true;
      }

      this.workStops.forEach((o, i) => {
        const d = i - at;
        const op = a * clamp(1.55 - Math.max(d, 0) * 2) * clamp(1 + (d + 0.45) * 3);
        (o.t.material as THREE.MeshBasicMaterial).opacity = op;
        o.g.visible = op > 0.01;
        o.cube.scale.setScalar(clamp(1.3 - Math.max(d, 0)));
        o.cube.rotation.y = this.time * 0.5;
      });
    }

    // Side Projects scene updates
    const projPic = this.pics[1]!;
    if (e > 0) {
      this.yaw = damp(this.yaw, this.activeRoom === "projects" ? this.yawTarget : 0, 3.2, dt);
      this.projCam.rotation.y = -this.yaw * DEG;
      this.projCam.position.z =
        6 - (this.activeRoom === "projects" ? scrollState.smoothMouseY * 0.35 : 0);
      this.coatFigure.position.y = -0.12 + Math.sin(this.time * 1.4) * 0.018;
      this.coatMesh.rotation.z = Math.sin(this.time * 1.7) * 0.03;
      this.figureHead.rotation.y = damp(this.figureHead.rotation.y, -this.yaw * DEG * 0.4, 4, dt);
      for (const m of this.mist) {
        m.position.x = m.userData.x + Math.sin(this.time * 0.07 + m.userData.f) * 2.5;
      }
      this.birds.forEach((b, idx) => {
        b.position.x = ((this.time * (0.6 + idx * 0.14) + idx * 4) % 24) - 12;
      });
    }

    // Render offscreen painting targets (alternating frames for performance)
    this.flip ^= 1;
    if (e > 0 && !(topPic && topPic.open > 0.995)) {
      const p = this.pics[this.flip]!;
      this.renderer.setRenderTarget(p.rt);
      p.c.aspect = 1;
      p.c.updateProjectionMatrix();
      this.renderer.clear();
      if (!p.open) this.renderer.render(p.sc, p.c);
      this.renderer.setRenderTarget(null);
    }

    // Render main scene + expanding scissor portal
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, this.vw, this.vh);
    if (!(topPic && topPic.open > 0.995)) {
      this.renderer.clear();
      this.renderer.render(this.mainScene, this.mainCam);
    }
    if (topPic && topPic.rect) {
      const k = smoothstep(0, 1, clamp(topPic.open));
      const r = topPic.rect;
      const x = THREE.MathUtils.lerp(r.x, 0, k);
      const yy = THREE.MathUtils.lerp(r.y, 0, k);
      const w = THREE.MathUtils.lerp(r.w, this.vw, k);
      const hh = THREE.MathUtils.lerp(r.h, this.vh, k);
      this.renderer.setViewport(x, this.vh - yy - hh, w, hh);
      this.renderer.setScissor(x, this.vh - yy - hh, w, hh);
      this.renderer.setScissorTest(true);
      topPic.c.aspect = w / hh;
      topPic.c.updateProjectionMatrix();
      this.renderer.clear();
      this.renderer.render(topPic.sc, topPic.c);
      this.renderer.setScissorTest(false);
    }

    // Notify React UI overlays with zero heap allocations
    const ui = this.frameUiReuse;
    ui.progress = s;
    ui.expVisible = e;
    ui.footOpacity = this.activeRoom ? 0 : smoothstep(0.9, 0.98, s);
    ui.workRect = ready ? workPic.rect : null;
    ui.projRect = ready ? projPic.rect : null;
    ui.workOpen = workPic.open;
    ui.projOpen = projPic.open;
    ui.workProgress = tp;
    ui.workStopIdx = clamp(Math.round(tp * (TIMELINE_STOPS.length - 1)), 0, TIMELINE_STOPS.length - 1);
    ui.pickupScreen = pickupScreen;
    ui.yaw = this.yaw;
    ui.cardsZ = this.vh / 2 / Math.tan(27.5 * DEG);
    ui.ringFlash = smoothstep(0.5, 0.53, s) * (1 - smoothstep(0.53, 0.58, s));

    this.callbacks.onFrameUI(ui);
  }

  public dispose() {
    this.disposed = true;
    this.pics.forEach((p) => p.rt.dispose());
    const disposeScene = (sc: THREE.Scene) => {
      sc.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });
    };
    disposeScene(this.mainScene);
    disposeScene(this.workScene);
    disposeScene(this.projScene);
    this.renderer.dispose();
  }
}
