import * as THREE from "three";

const textureCache = new Map<string, THREE.CanvasTexture>();

export function getWoodTexture(base = "#3a2518", grain = "#24160e"): THREE.CanvasTexture {
  const key = `wood-${base}-${grain}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    // Painted wood planks and brush grain
    for (let i = 0; i < 160; i++) {
      const y = (i / 160) * 512;
      ctx.strokeStyle = i % 5 === 0 ? grain : "rgba(255,220,175,0.06)";
      ctx.lineWidth = 1 + Math.random() * 3.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 0.4) * 3.5 + (Math.random() - 0.5) * 1.6);
      }
      ctx.stroke();
    }

    // Subtle knot rings
    for (let k = 0; k < 3; k++) {
      const kx = 80 + Math.random() * 350;
      const ky = 80 + Math.random() * 350;
      for (let r = 4; r < 28; r += 4) {
        ctx.strokeStyle = "rgba(18, 10, 6, 0.2)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(kx, ky, r * 2.2, r * 0.7, 0.1, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getPaintedSurfaceTexture(
  base = "#252525",
  accent = "#333333",
  seed = 1
): THREE.CanvasTexture {
  const key = `painted-${base}-${accent}-${seed}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);

    let s = seed * 997;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < 420; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const len = 10 + rand() * 32;
      const angle = (rand() - 0.5) * 0.5;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = rand() > 0.5 ? accent : "rgba(236,230,216,0.035)";
      ctx.globalAlpha = 0.08 + rand() * 0.14;
      ctx.fillRect(-len / 2, -2, len, 3 + rand() * 4);
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getCloudTexture(): THREE.CanvasTexture {
  const key = "cloud-puff";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const puffs = [
      { x: 256, y: 266, r: 150, a: 0.42 },
      { x: 185, y: 245, r: 115, a: 0.34 },
      { x: 332, y: 250, r: 120, a: 0.34 },
      { x: 245, y: 205, r: 105, a: 0.28 },
      { x: 145, y: 295, r: 95, a: 0.22 },
      { x: 370, y: 290, r: 95, a: 0.22 },
    ];
    for (const p of puffs) {
      const g = ctx.createRadialGradient(p.x, p.y - 16, p.r * 0.1, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(232, 238, 244, ${p.a})`);
      g.addColorStop(0.55, `rgba(157, 179, 195, ${p.a * 0.55})`);
      g.addColorStop(1, "rgba(157, 179, 195, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getDialFaceTexture(): THREE.CanvasTexture {
  const key = "rotary-dial-face";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const cx = 256;
    const cy = 256;
    ctx.fillStyle = "#ece6d8";
    ctx.beginPath();
    ctx.arc(cx, cy, 246, 0, Math.PI * 2);
    ctx.fill();

    // Brass rim ring
    ctx.strokeStyle = "#c99a4a";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 238, 0, Math.PI * 2);
    ctx.stroke();

    // Numbers 1..9, 0
    const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
    const startAngle = -Math.PI * 0.2;
    const step = (Math.PI * 1.48) / 9;

    ctx.fillStyle = "#181412";
    ctx.font = "bold 40px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    digits.forEach((d, idx) => {
      const a = startAngle - idx * step;
      const x = cx + Math.cos(a) * 172;
      const y = cy + Math.sin(a) * 172;

      ctx.strokeStyle = "rgba(24,20,18,0.2)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillText(d, x, y + 2);
    });

    // Center card
    ctx.fillStyle = "#f4efe2";
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c8321f";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#181412";
    ctx.font = "600 22px Georgia, serif";
    ctx.fillText("EKSHVAK", cx, cy - 10);
    ctx.fillStyle = "#c8321f";
    ctx.font = "500 18px sans-serif";
    ctx.fillText("CALL · 2027", cx, cy + 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getTunnelWallTexture(text: string): THREE.CanvasTexture {
  const key = `tunnel-wall-${text}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle top/bottom hairline rules
    ctx.strokeStyle = "rgba(236,230,216,0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(canvas.width, 56);
    ctx.moveTo(0, 456);
    ctx.lineTo(canvas.width, 456);
    ctx.stroke();

    ctx.fillStyle = "#ece6d8";
    ctx.font = "400 112px 'Bodoni Moda', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  const key = "contact-shadow";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 120);
    g.addColorStop(0, "rgba(0,0,0,0.65)");
    g.addColorStop(0.55, "rgba(0,0,0,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}
