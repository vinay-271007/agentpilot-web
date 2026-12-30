import React, { useEffect, useRef } from 'react';
import { MotionValue } from 'framer-motion';

interface AshSmokeCanvasProps {
  /** Smooth scroll progress (0..1) across the viaduct hero section */
  progress: MotionValue<number>;
  /** Smooth train horizontal translation inside SVG viewBox coordinates */
  trainX: MotionValue<number>;
  /** Ref to the viaduct SVG element so we project exact smokestack coordinates */
  svgRef: React.RefObject<SVGSVGElement | null>;
}

interface PuffParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  grow: number;
  age: number;
  life: number;
  rot: number;
  vrot: number;
  variant: 0 | 1 | 2;
  /** 0 = dark soot core, 1 = mid ash, 2 = pale pearl haze */
  tone: number;
  seed: number;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
  color: string;
}

const EMBER_COLORS = ['#F59E0B', '#FB923C', '#D97706', '#0EA5B7', '#7256E8', '#A5E65A'];

/**
 * Generates three organic, textured volumetric ash/soot cloud sprites offscreen
 * so particles blend smoothly with realistic smoky grain and zero hard outlines.
 */
function buildAshSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = [];

  const configs = [
    // 0: Deep charcoal soot / fresh coal smoke
    { core: 'rgba(34, 31, 29, 0.72)', mid: 'rgba(66, 61, 56, 0.44)', outer: 'rgba(108, 102, 95, 0.14)', speck: 'rgba(22, 20, 18, 0.14)' },
    // 1: Mid ashy slate-grey smoke
    { core: 'rgba(84, 79, 73, 0.62)', mid: 'rgba(128, 122, 114, 0.36)', outer: 'rgba(176, 170, 162, 0.10)', speck: 'rgba(54, 50, 46, 0.10)' },
    // 2: Soft pale ash / pearl mist
    { core: 'rgba(218, 213, 205, 0.68)', mid: 'rgba(235, 231, 224, 0.38)', outer: 'rgba(248, 245, 240, 0.08)', speck: 'rgba(120, 114, 106, 0.06)' },
  ];

  configs.forEach((cfg, idx) => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) {
      sprites.push(c);
      return;
    }

    const cx = size / 2;
    const cy = size / 2;

    // Layer multiple offset soft lobes for organic billowing silhouette
    const lobes = 10;
    for (let i = 0; i < lobes; i++) {
      const ang = (i / lobes) * Math.PI * 2 + idx * 0.7;
      const dist = i === 0 ? 0 : 18 + ((i * 37 + idx * 19) % 24);
      const lx = cx + Math.cos(ang) * dist;
      const ly = cy + Math.sin(ang) * dist * 0.85;
      const lr = i === 0 ? 86 : 52 + ((i * 29 + idx * 13) % 26);

      const g = ctx.createRadialGradient(lx - lr * 0.12, ly - lr * 0.16, lr * 0.06, lx, ly, lr);
      g.addColorStop(0, cfg.core);
      g.addColorStop(0.45, cfg.mid);
      g.addColorStop(0.78, cfg.outer);
      g.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle sunlit upper curl inside the ash puff
    const hi = ctx.createRadialGradient(cx - 22, cy - 28, 4, cx - 12, cy - 18, 66);
    hi.addColorStop(0, idx === 2 ? 'rgba(255,255,255,0.42)' : 'rgba(225,220,212,0.18)');
    hi.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 18, 66, 0, Math.PI * 2);
    ctx.fill();

    // Very fine soot/ash particulate grain inside the puff
    ctx.fillStyle = cfg.speck;
    for (let s = 0; s < 90; s++) {
      const a = (s * 137.5 * Math.PI) / 180;
      const r = Math.sqrt(((s * 73) % 100) / 100) * 82;
      const sx = cx + Math.cos(a) * r;
      const sy = cy + Math.sin(a) * r * 0.88;
      const sr = 1 + (s % 3) * 0.9;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    sprites.push(c);
  });

  return sprites;
}

/**
 * Converts a point from the SVG viewBox (1440x325, preserveAspectRatio="xMidYMax slice")
 * to coordinates relative to the canvas container.
 */
function projectSvgPoint(
  svgEl: SVGSVGElement,
  containerRect: DOMRect,
  vx: number,
  vy: number
): { x: number; y: number; scale: number } {
  const rect = svgEl.getBoundingClientRect();
  const vbW = 1440;
  const vbH = 325;
  const scale = Math.max(rect.width / vbW, rect.height / vbH);
  const offsetX = rect.left - containerRect.left + (rect.width - vbW * scale) / 2;
  const offsetY = rect.top - containerRect.top + (rect.height - vbH * scale);
  return {
    x: offsetX + vx * scale,
    y: offsetY + vy * scale,
    scale,
  };
}

export const AshSmokeCanvas: React.FC<AshSmokeCanvasProps> = ({
  progress,
  trainX,
  svgRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sprites = buildAshSprites();
    const puffs: PuffParticle[] = [];
    const embers: EmberParticle[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    let emitAccum = 0;
    let emberAccum = 0;
    let sweepAccum = 0;
    let seedCounter = 1;
    let seededInitial = false;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const spawnChimneyPuff = (sx: number, sy: number, unitScale: number, ageOverride = 0) => {
      const s = unitScale;
      const r = () => {
        seedCounter += 1;
        return (Math.sin(seedCounter * 12.9898) * 43758.5453) % 1;
      };
      const n1 = Math.abs(r());
      const n2 = Math.abs(r());
      const n3 = Math.abs(r());

      const puff: PuffParticle = {
        x: sx - ageOverride * (54 * s) + (n1 - 0.5) * 8 * s,
        y: sy - ageOverride * (32 * s) - Math.pow(ageOverride, 0.7) * 18 * s,
        vx: -(46 + n2 * 44) * s,
        vy: -(38 + n3 * 28) * s,
        size: (30 + n1 * 18) * s + ageOverride * 54 * s,
        grow: (42 + n2 * 24) * s,
        age: ageOverride,
        life: 3.1 + n3 * 1.4,
        rot: n1 * Math.PI * 2,
        vrot: (n2 - 0.5) * 0.6,
        variant: (ageOverride < 0.7 ? 0 : ageOverride < 1.8 ? 1 : 2) as 0 | 1 | 2,
        tone: Math.min(1, ageOverride / 2.2),
        seed: seedCounter,
      };
      puffs.push(puff);
    };

    const drawLoop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const parent = canvas.parentElement;
      const svgEl = svgRef.current;
      if (!parent) {
        rafId = requestAnimationFrame(drawLoop);
        return;
      }

      const w = parent.clientWidth;
      const h = parent.clientHeight;
      const pRect = parent.getBoundingClientRect();
      const p = progress.get();
      const tx = trainX.get();

      ctx.clearRect(0, 0, w, h);

      // Exact locomotive chimney top in SVG viewBox coords (translate(316,98) + stack center (109.5, 5))
      const stackVx = tx + 316 + 109.5;
      const stackVy = 98 + 4;
      const proj = svgEl
        ? projectSvgPoint(svgEl, pRect, stackVx, stackVy)
        : { x: w * 0.5, y: h * 0.62, scale: 1 };

      // Seed a natural already-trailing plume on first frame so it looks alive immediately
      if (!seededInitial && svgEl) {
        seededInitial = true;
        for (let i = 0; i < 34; i++) {
          spawnChimneyPuff(proj.x, proj.y, proj.scale, (i / 34) * 3.1);
        }
      }

      // 1) Continuous realistic ash plume while train is crossing (fade emission gently as smoke takes over)
      if (p < 0.86) {
        emitAccum += dt * (p > 0.34 ? 26 : 16);
        while (emitAccum >= 1) {
          emitAccum -= 1;
          spawnChimneyPuff(proj.x, proj.y, proj.scale, 0);
        }

        emberAccum += dt * 5.5;
        while (emberAccum >= 1) {
          emberAccum -= 1;
          embers.push({
            x: proj.x + (Math.random() - 0.5) * 14 * proj.scale,
            y: proj.y - 4 * proj.scale,
            vx: -(24 + Math.random() * 52) * proj.scale,
            vy: -(48 + Math.random() * 58) * proj.scale,
            r: (1.1 + Math.random() * 1.9) * Math.max(0.8, proj.scale),
            age: 0,
            life: 0.9 + Math.random() * 1.1,
            color: EMBER_COLORS[Math.floor(Math.random() * EMBER_COLORS.length)],
          });
        }
      }

      // 2) Full-screen billowing transition smoke surge synced to slower 3-board reveal (0.34 -> 0.94)
      const surgeIntensity =
        p < 0.34 ? 0 : p < 0.44 ? (p - 0.34) / 0.10 : p < 0.84 ? 1 : Math.max(0, 1 - (p - 0.84) / 0.10);

      // Update & draw chimney trail puffs
      const plumeOpacity = p < 0.38 ? 1 : Math.max(0, 1 - (p - 0.38) / 0.12);
      for (let i = puffs.length - 1; i >= 0; i--) {
        const pf = puffs[i];
        if (!reducedMotion) {
          pf.age += dt;
          if (pf.age >= pf.life) {
            puffs.splice(i, 1);
            continue;
          }
          // Subtle buoyant curl upward and horizontal slipstream slowdown
          pf.vx *= 1 - dt * 0.26;
          pf.vy = pf.vy * (1 - dt * 0.35) - 6 * dt;
          pf.x += (pf.vx + Math.sin(now * 0.0018 + pf.seed) * 12) * dt;
          pf.y += pf.vy * dt;
          pf.size += pf.grow * dt;
          pf.rot += pf.vrot * dt;
        }

        const lifeT = pf.age / pf.life;
        const fadeIn = Math.min(1, lifeT * 5.2);
        const fadeOut = Math.pow(Math.max(0, 1 - lifeT), 1.45);
        const alpha = fadeIn * fadeOut * (0.92 * plumeOpacity + surgeIntensity * 0.32);
        if (alpha <= 0.01) continue;

        ctx.save();
        ctx.translate(pf.x, pf.y);
        ctx.rotate(pf.rot);

        // Realistic soot -> mid ash -> pale pearl ash transition by particle age
        if (lifeT < 0.32) {
          ctx.globalAlpha = alpha * 0.92;
          ctx.drawImage(sprites[0], -pf.size / 2, -pf.size / 2, pf.size, pf.size);
        } else if (lifeT < 0.64) {
          const blend = (lifeT - 0.32) / 0.32;
          ctx.globalAlpha = alpha * (1 - blend) * 0.85;
          ctx.drawImage(sprites[0], -pf.size / 2, -pf.size / 2, pf.size, pf.size);
          ctx.globalAlpha = alpha * blend * 0.95;
          ctx.drawImage(sprites[1], -pf.size / 2, -pf.size / 2, pf.size, pf.size);
        } else {
          const blend = (lifeT - 0.64) / 0.36;
          ctx.globalAlpha = alpha * (1 - blend) * 0.88;
          ctx.drawImage(sprites[1], -pf.size / 2, -pf.size / 2, pf.size, pf.size);
          ctx.globalAlpha = alpha * blend * 0.72;
          ctx.drawImage(sprites[2], -pf.size / 2, -pf.size / 2, pf.size, pf.size);
        }

        ctx.restore();
      }

      // 3) Draw subtle glowing coal embers / signal sparks
      for (let i = embers.length - 1; i >= 0; i--) {
        const em = embers[i];
        em.age += dt;
        if (em.age >= em.life) {
          embers.splice(i, 1);
          continue;
        }
        em.x += (em.vx + Math.sin(now * 0.004 + i) * 14) * dt;
        em.y += em.vy * dt;
        const ea = Math.sin((em.age / em.life) * Math.PI) * (1 - em.age / em.life * 0.4) * Math.max(plumeOpacity, 0.35);
        ctx.save();
        ctx.globalAlpha = ea;
        ctx.fillStyle = em.color;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4) Edge-to-edge swirling ash cloud blanket for the transition (0.34 -> 0.94)
      //    Completely covers every edge of the screen with organic billowing ash fog—never an oval!
      if (surgeIntensity > 0.005) {
        const partT = p <= 0.84 ? 0 : Math.min(1, (p - 0.84) / 0.11);
        const easeSweep = Math.pow(surgeIntensity, 0.78);
        const drift = now * 0.00045;

        // Soft full-bleed atmospheric ash base behind the rolling smoke curtains
        const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
        bgGrad.addColorStop(0, `rgba(241, 237, 230, ${easeSweep * 0.94})`);
        bgGrad.addColorStop(0.58, `rgba(218, 212, 204, ${easeSweep * 0.96})`);
        bgGrad.addColorStop(1, `rgba(116, 110, 102, ${easeSweep * 0.94})`);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Swirling ash billows rolling seamlessly inward from the borders & parting outward on arrival
        const maxDim = Math.max(w, h);
        const cloudCount = 16;
        sweepAccum += dt;
        for (let i = 0; i < cloudCount; i++) {
          const frac = i / cloudCount;
          const ringAngle = frac * Math.PI * 2 + Math.sin(drift + i * 1.1) * 0.16;
          // At peak smoke (partT=0), clouds hug closer and blanket the frame; on arrival they part wide!
          const distFactor = i % 3 === 0 ? 0.18 + partT * 0.62 : 0.38 + partT * 0.54;
          const cx = w * 0.5 + Math.cos(ringAngle) * (w * distFactor) + Math.sin(drift * 1.4 + i) * 28;
          const cy = h * 0.5 + Math.sin(ringAngle) * (h * distFactor) + Math.cos(drift * 1.1 + i * 1.7) * 20;
          const cSize = maxDim * (0.48 + (i % 4) * 0.12) * (0.88 + easeSweep * 0.25);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(ringAngle + drift * (i % 2 === 0 ? 0.25 : -0.25));

          const spriteIdx = i % 3 === 0 ? 2 : i % 3 === 1 ? 1 : 0;
          const opacity = spriteIdx === 0 ? 0.24 : spriteIdx === 1 ? 0.42 : 0.56;
          ctx.globalAlpha = easeSweep * opacity * (1 - partT * 0.55);
          ctx.drawImage(sprites[spriteIdx], -cSize / 2, -cSize / 2, cSize, cSize);
          ctx.restore();
        }

        // Delicate luminous center clearing so the 01/02/03 statements pop cleanly
        if (partT < 0.95) {
          const clearGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 0, w * 0.5, h * 0.48, Math.min(w, h) * 0.46);
          clearGrad.addColorStop(0, `rgba(252, 251, 248, ${easeSweep * 0.68})`);
          clearGrad.addColorStop(0.65, `rgba(244, 240, 234, ${easeSweep * 0.28})`);
          clearGrad.addColorStop(1, 'rgba(244, 240, 234, 0)');
          ctx.fillStyle = clearGrad;
          ctx.fillRect(0, 0, w, h);
        }
      }

      // Suppress unused warning cleanly
      void sweepAccum;

      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [progress, trainX, svgRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[18] w-full h-full"
      aria-hidden="true"
    />
  );
};
