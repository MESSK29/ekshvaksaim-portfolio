"use client";

import React, { useEffect, useRef, useState } from "react";

interface Obstacle {
  x: number;
  w: number;
  h: number;
  isBird?: boolean;
  yOffset?: number;
}

export default function QuietRunnerGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [hiScore, setHiScore] = useState(0);

  const gameRef = useRef({
    status: "idle" as "idle" | "playing" | "gameover",
    playerY: 0,
    velY: 0,
    grounded: true,
    speed: 250,
    distance: 0,
    spawnTimer: 1.1,
    obstacles: [] as Obstacle[],
    groundOffset: 0,
    hi: 0,
  });

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("em-qv-hi") || "0");
      if (!Number.isNaN(saved) && saved > 0) {
        gameRef.current.hi = saved;
        setHiScore(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const triggerJump = () => {
    const g = gameRef.current;
    if (g.status === "idle" || g.status === "gameover") {
      g.status = "playing";
      g.playerY = 0;
      g.velY = 390;
      g.grounded = false;
      g.speed = 260;
      g.distance = 0;
      g.spawnTimer = 0.9;
      g.obstacles = [];
      setScore(0);
      setStatus("playing");
      return;
    }
    if (g.grounded) {
      g.velY = 390;
      g.grounded = false;
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 860;
    const H = 110;
    const GROUND_Y = 88;
    const PLAYER_X = 76;

    let raf = 0;
    let last = performance.now();

    const drawHuman = (x: number, bottomY: number, frame: number, dead: boolean) => {
      ctx.save();
      ctx.translate(x, bottomY);
      ctx.strokeStyle = "#ece6d8";
      ctx.fillStyle = "#ece6d8";
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";

      // Head
      ctx.beginPath();
      ctx.arc(0, -28, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Coat / Torso
      ctx.beginPath();
      ctx.moveTo(-3.5, -23);
      ctx.lineTo(3.5, -23);
      ctx.lineTo(5.5, -8);
      ctx.lineTo(-5.5, -8);
      ctx.closePath();
      ctx.fill();

      // Legs
      const stride = dead ? 0 : Math.sin(frame * 14) * 3.5;
      ctx.beginPath();
      ctx.moveTo(-2, -8);
      ctx.lineTo(-2 - stride, 0);
      ctx.moveTo(2, -8);
      ctx.lineTo(2 + stride, 0);
      ctx.stroke();

      // Tiny red scarf accent
      ctx.fillStyle = "#c8321f";
      ctx.fillRect(-3.5, -23, 7, 2.2);

      ctx.restore();
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const g = gameRef.current;

      if (g.status === "playing") {
        // Physics
        if (!g.grounded) {
          g.velY -= 1180 * dt;
          g.playerY += g.velY * dt;
          if (g.playerY <= 0) {
            g.playerY = 0;
            g.velY = 0;
            g.grounded = true;
          }
        }

        g.speed = Math.min(540, g.speed + dt * 11);
        g.distance += g.speed * dt;
        g.groundOffset = (g.groundOffset + g.speed * dt) % 24;

        const nextScore = Math.floor(g.distance / 18);
        setScore(nextScore);

        // Spawn obstacles
        g.spawnTimer -= dt;
        if (g.spawnTimer <= 0) {
          const isBird = nextScore > 30 && Math.random() > 0.72;
          g.obstacles.push(
            isBird
              ? { x: W + 20, w: 18, h: 10, isBird: true, yOffset: 24 + Math.random() * 14 }
              : { x: W + 20, w: 11 + Math.random() * 10, h: 15 + Math.random() * 13 }
          );
          g.spawnTimer = Math.max(0.58, 1.35 - g.speed / 720) + Math.random() * 0.55;
        }

        // Move & collide
        for (let i = g.obstacles.length - 1; i >= 0; i--) {
          const o = g.obstacles[i]!;
          o.x -= g.speed * dt;

          // Tight forgiving hitbox for the human
          const pLeft = PLAYER_X - 4;
          const pRight = PLAYER_X + 4;
          const pBottom = GROUND_Y - g.playerY;
          const pTop = pBottom - 29;

          const oLeft = o.x + 2;
          const oRight = o.x + o.w - 2;
          const oBottom = GROUND_Y - (o.yOffset ?? 0);
          const oTop = oBottom - o.h;

          if (pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < oBottom) {
            g.status = "gameover";
            setStatus("gameover");
            if (nextScore > g.hi) {
              g.hi = nextScore;
              setHiScore(nextScore);
              try {
                localStorage.setItem("em-qv-hi", String(nextScore));
              } catch {
                // ignore
              }
            }
          }

          if (o.x + o.w < -20) {
            g.obstacles.splice(i, 1);
          }
        }
      }

      // Draw
      ctx.clearRect(0, 0, W, H);

      // Subtle horizon line
      ctx.strokeStyle = "rgba(236, 230, 216, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      // Ground pebbles
      ctx.fillStyle = "rgba(236, 230, 216, 0.28)";
      for (let gx = -g.groundOffset; gx < W; gx += 24) {
        ctx.fillRect(gx, GROUND_Y + 4, 3, 1.2);
        ctx.fillRect(gx + 11, GROUND_Y + 8, 2, 1);
      }

      // Subtle hill when idle
      if (g.status === "idle") {
        ctx.strokeStyle = "rgba(236, 230, 216, 0.22)";
        ctx.beginPath();
        ctx.moveTo(PLAYER_X - 40, GROUND_Y);
        ctx.quadraticCurveTo(PLAYER_X, GROUND_Y - 12, PLAYER_X + 40, GROUND_Y);
        ctx.stroke();
      }

      // Obstacles
      for (const o of g.obstacles) {
        if (o.isBird) {
          const y = GROUND_Y - (o.yOffset ?? 26);
          const flap = Math.sin(now * 0.015) * 3;
          ctx.strokeStyle = "#ece6d8";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(o.x, y + flap);
          ctx.quadraticCurveTo(o.x + 5, y - 5, o.x + 9, y);
          ctx.quadraticCurveTo(o.x + 13, y - 5, o.x + 18, y + flap);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#c8321f";
          ctx.fillRect(o.x, GROUND_Y - o.h, o.w, o.h);
          ctx.fillStyle = "rgba(236, 230, 216, 0.35)";
          ctx.fillRect(o.x + 2, GROUND_Y - o.h + 2, 2, o.h - 4);
        }
      }

      // Human player
      drawHuman(
        PLAYER_X,
        GROUND_Y - g.playerY,
        g.status === "playing" && g.grounded ? g.distance * 0.03 : 0,
        g.status === "gameover"
      );
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.code === "Space" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      triggerJump();
    }
  };

  return (
    <div
      tabIndex={0}
      role="application"
      aria-label="Playable horizon runner game. Click or press Space or Up Arrow to jump."
      onKeyDown={handleKeyDown}
      onClick={triggerJump}
      className="no-print group relative mb-8 w-full cursor-pointer select-none outline-none focus-visible:ring-1 focus-visible:ring-[#c8321f]"
    >
      <div className="mb-1 flex items-center justify-between font-sans text-[11px] uppercase tracking-[0.18em] text-[#c0bcb2]">
        <span>
          {status === "idle"
            ? "tap or press ↑ / space to run"
            : status === "gameover"
            ? "game over · tap or space to retry"
            : "running"}
        </span>
        <span className="tabular-nums text-[#ece6d8]">
          {hiScore > 0 && (
            <span className="mr-3 text-[#c0bcb2]">
              hi {String(hiScore).padStart(5, "0")}
            </span>
          )}
          {String(score).padStart(5, "0")}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={860}
        height={110}
        className="h-24 w-full"
      />
    </div>
  );
}
