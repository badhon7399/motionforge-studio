import type { EasingType } from './schema.js';

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function mapRange(v: number, inMin: number, inMax: number, outMin: number, outMax: number, clamped = true): number {
  if (Math.abs(inMax - inMin) < 1e-9) return outMin;
  const t = (v - inMin) / (inMax - inMin);
  return lerp(outMin, outMax, clamped ? clamp(t, 0, 1) : t);
}

export function easeOutExpo(t: number): number {
  const x = clamp(t, 0, 1);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t: number, overshoot = 1.70158): number {
  const x = clamp(t, 0, 1);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

export function springPop(t: number, stiffness = 22, damping = 6.2): number {
  const x = clamp(t, 0, 1);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-damping * x) * Math.cos(stiffness * x);
}

export function cubicBezier(t: number, p1x: number, p1y: number, p2x: number, p2y: number): number {
  const x = clamp(t, 0, 1);
  // Newton-Raphson solve for parameter u where BezierX(u) = x
  let u = x;
  for (let i = 0; i < 6; i++) {
    const cx = 3 * p1x;
    const bx = 3 * (p2x - p1x) - cx;
    const ax = 1 - cx - bx;
    const val = ((ax * u + bx) * u + cx) * u - x;
    const dval = (3 * ax * u + 2 * bx) * u + cx;
    if (Math.abs(dval) < 1e-6) break;
    u = clamp(u - val / dval, 0, 1);
  }
  const cy = 3 * p1y;
  const by = 3 * (p2y - p1y) - cy;
  const ay = 1 - cy - by;
  return ((ay * u + by) * u + cy) * u;
}

export function evaluateEasing(
  type: EasingType,
  t: number,
  bezier?: [number, number, number, number]
): number {
  switch (type) {
    case 'linear':
      return clamp(t, 0, 1);
    case 'easeOutExpo':
      return easeOutExpo(t);
    case 'easeInOutCubic':
      return easeInOutCubic(t);
    case 'easeOutBack':
      return easeOutBack(t);
    case 'springPop':
      return springPop(t);
    case 'cubicBezier': {
      const [x1, y1, x2, y2] = bezier ?? [0.16, 1, 0.3, 1];
      return cubicBezier(t, x1, y1, x2, y2);
    }
    default:
      return easeOutExpo(t);
  }
}

/** Deterministic smooth value noise for organic handheld camera breathing */
export function vnoise(x: number, seed = 1337): number {
  const xi = Math.floor(x);
  const xf = x - xi;
  const hash = (n: number) => {
    const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  const u = xf * xf * (3 - 2 * xf);
  return lerp(hash(xi), hash(xi + 1), u) * 2 - 1;
}

/** Deterministic PRNG (Mulberry32) */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function staggerProgress(t: number, index: number, staggerSec: number, itemDur: number): number {
  return clamp((t - index * staggerSec) / Math.max(0.01, itemDur), 0, 1);
}
