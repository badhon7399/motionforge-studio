import {
  clamp,
  easeOutExpo,
  evaluateEasing,
  lerp,
  seededRng,
  springPop,
  type FXLayer,
  type MotionProject,
} from '@motionforge/shared';
import type { RenderedBBox } from './subtitles.js';
import { drawCaptionKitCard } from './captionKitRenderer.js';
import {
  draw3DCrowdSilhouettes,
  drawArchivalNewspaperScan,
  drawParticleDispersalNumber,
  drawPortraitPullQuote,
  drawRealSatelliteMap,
} from './cinemaAssets.js';
import { drawSwissEditorialPoster } from './swissPoster.js';

export interface FXDrawContext {
  ctx: CanvasRenderingContext2D;
  project: MotionProject;
  layer: FXLayer;
  sceneTime: number;
  globalTime: number;
  frame: number;
  voiceAmp: number;
  W: number;
  H: number;
}

export function drawFXLayer(dc: FXDrawContext): RenderedBBox | null {
  const { ctx, layer, sceneTime, globalTime, frame, voiceAmp, W, H } = dc;
  if (!layer.enabled) return null;
  if (sceneTime < layer.startTime || sceneTime > layer.endTime) return null;

  const enterT = clamp((sceneTime - layer.startTime) / Math.max(0.05, layer.enterDur), 0, 1);
  const exitT =
    layer.endTime < 900
      ? clamp((layer.endTime - sceneTime) / Math.max(0.05, layer.exitDur), 0, 1)
      : 1;
  const alpha = layer.opacity * Math.min(1, enterT * 3) * exitT;
  if (alpha <= 0.01) return null;

  const enterEase = evaluateEasing(layer.easing, enterT);
  const x = layer.ux * W;
  const y = layer.uy * H;
  const x2 = (layer.ux2 ?? clamp(layer.ux + 0.18, 0.05, 0.95)) * W;
  const y2 = (layer.uy2 ?? clamp(layer.uy - 0.1, 0.05, 0.95)) * H;
  const s = layer.scale * Math.min(W / 1920, H / 1080);
  const p = layer.params || {};

  let bboxW = 240 * s;
  let bboxH = 120 * s;
  let bboxX = x - bboxW / 2;
  let bboxY = y - bboxH / 2;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = layer.blendMode;

  switch (layer.type) {
    case 'callout-pin': {
      const side = p.side === 'left' ? -1 : 1;
      const title = String(p.title ?? layer.label);
      const subtitle = String(p.subtitle ?? '');
      const armX = side * 88 * s * enterEase;
      const armY = -56 * s * enterEase;

      // Restrained optical documentary target ring + fine 1.6px leader line (Vox / Lemmino style!)
      const pulse = 1 + 0.22 * Math.sin(globalTime * 5.2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.arc(x, y, 10 * s * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = layer.color;
      ctx.beginPath();
      ctx.arc(x, y, 4 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + armX * 0.62, y + armY);
      ctx.lineTo(x + armX, y + armY);
      ctx.stroke();

      // Floating high-taste editorial label with soft optical drop shadow (no clunky neon box!)
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = `700 ${Math.round(23 * s)}px "Inter", sans-serif`;
      const tw = ctx.measureText(title).width;
      ctx.font = `500 ${Math.round(16 * s)}px "JetBrainsMono", monospace`;
      const sw = subtitle ? ctx.measureText(subtitle).width : 0;
      const cardW = Math.max(tw, sw) + 24 * s;
      const cardH = (subtitle ? 58 : 36) * s;
      const cx = side > 0 ? x + armX + 8 * s : x + armX - cardW - 8 * s;
      const cy = y + armY - cardH / 2;

      if (enterEase > 0.25) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
        ctx.shadowBlur = 14 * s;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${Math.round(23 * s)}px "Inter", sans-serif`;
        ctx.textAlign = side > 0 ? 'left' : 'right';
        ctx.textBaseline = 'top';
        const tx = side > 0 ? x + armX + 10 * s : x + armX - 10 * s;
        ctx.fillText(title, tx, cy + 4 * s);

        // Crisp accent rule under title
        ctx.shadowBlur = 0;
        ctx.fillStyle = layer.color;
        const ruleW = Math.max(tw, 48 * s) * enterEase;
        ctx.fillRect(side > 0 ? tx : tx - ruleW, cy + 31 * s, ruleW, 2.5 * s);

        if (subtitle) {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
          ctx.shadowBlur = 10 * s;
          ctx.fillStyle = '#E2E8F0';
          ctx.font = `600 ${Math.round(14.5 * s)}px "JetBrainsMono", monospace`;
          ctx.fillText(subtitle, tx, cy + 38 * s);
        }
      }
      ctx.restore();

      bboxX = Math.min(x - 16 * s, cx);
      bboxY = Math.min(y - 16 * s, cy);
      bboxW = Math.max(x + 16 * s, cx + cardW) - bboxX;
      bboxH = Math.max(y + 16 * s, cy + cardH) - bboxY;
      break;
    }

    case 'stamp-slam': {
      const text = String(p.text ?? 'CLASSIFIED').toUpperCase();
      const subtext = String(p.subtext ?? '');
      // Heavy 2.5x -> 1.0x rubber stamp slam!
      const slamScale = lerp(2.5, 1.0, easeOutExpo(enterT));
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.translate(x, y);
      ctx.rotate((layer.rotationDeg * Math.PI) / 180);
      ctx.scale(slamScale, slamScale);

      ctx.font = `400 ${Math.round(58 * s)}px "Anton", Impact, sans-serif`;
      const tw = ctx.measureText(text).width;
      const bw = tw + 54 * s;
      const bh = (subtext ? 112 : 84) * s;

      // Dark translucent backing for legibility
      ctx.fillStyle = 'rgba(18, 8, 8, 0.62)';
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);

      // Double rubber-stamp border
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 6 * s;
      ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
      ctx.lineWidth = 2 * s;
      ctx.strokeRect(-bw / 2 + 8 * s, -bh / 2 + 8 * s, bw - 16 * s, bh - 16 * s);

      ctx.fillStyle = layer.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, subtext ? -11 * s : 3 * s);

      if (subtext) {
        ctx.fillStyle = layer.secondaryColor;
        ctx.font = `700 ${Math.round(18 * s)}px "JetBrainsMono", monospace`;
        ctx.fillText(subtext, 0, 32 * s);
      }
      ctx.restore();

      bboxW = bw;
      bboxH = bh;
      bboxX = x - bw / 2;
      bboxY = y - bh / 2;
      break;
    }

    case 'redaction-bar': {
      const barW = Number(p.width ?? 420) * s;
      const barH = Number(p.height ?? 56) * s;
      const swipeW = barW * easeOutExpo(enterT);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.translate(x, y);
      ctx.rotate((layer.rotationDeg * Math.PI) / 180);
      ctx.fillStyle = '#07080A';
      ctx.fillRect(-barW / 2, -barH / 2, swipeW, barH);
      // Redacted stamp stripe
      ctx.fillStyle = layer.color;
      ctx.fillRect(-barW / 2 + swipeW - 5 * s, -barH / 2, 5 * s, barH);
      if (p.label && enterT > 0.5) {
        ctx.fillStyle = 'rgba(250, 240, 220, 0.35)';
        ctx.font = `700 ${Math.round(16 * s)}px "JetBrainsMono", monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(p.label).toUpperCase(), -barW / 2 + 14 * s, 0);
      }
      ctx.restore();
      bboxX = x - barW / 2;
      bboxY = y - barH / 2;
      bboxW = barW;
      bboxH = barH;
      break;
    }

    case 'detective-string': {
      const prog = easeOutExpo(enterT);
      const curX = lerp(x, x2, prog);
      const curY = lerp(y, y2, prog);
      const midX = (x + curX) / 2;
      const midY = (y + curY) / 2 + 24 * s * Math.sin(globalTime * 2.2);

      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 3.5 * s;
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 8 * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(midX, midY, curX, curY);
      ctx.stroke();

      // Thumbtacks
      ctx.fillStyle = layer.secondaryColor;
      ctx.beginPath();
      ctx.arc(x, y, 7 * s, 0, Math.PI * 2);
      ctx.fill();
      if (prog > 0.92) {
        ctx.beginPath();
        ctx.arc(x2, y2, 7 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      bboxX = Math.min(x, x2) - 10;
      bboxY = Math.min(y, y2) - 10;
      bboxW = Math.abs(x2 - x) + 20;
      bboxH = Math.abs(y2 - y) + 20;
      break;
    }

    case 'radar-hud': {
      const r = Number(p.radius ?? 130) * s * enterEase;
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2 * s;

      // Concentric rings
      for (const mult of [0.35, 0.68, 1.0]) {
        ctx.beginPath();
        ctx.arc(0, 0, r * mult, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crosshairs
      ctx.beginPath();
      ctx.moveTo(-r * 1.15, 0);
      ctx.lineTo(r * 1.15, 0);
      ctx.moveTo(0, -r * 1.15);
      ctx.lineTo(0, r * 1.15);
      ctx.stroke();

      // Rotating sweep wedge
      const sweepAngle = globalTime * 2.2;
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, 'rgba(60, 240, 255, 0.04)');
      grad.addColorStop(1, 'rgba(60, 240, 255, 0.35)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, sweepAngle - 0.65, sweepAngle);
      ctx.closePath();
      ctx.fill();

      // Outer ticks
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + globalTime * 0.25;
        const inner = i % 3 === 0 ? r * 0.9 : r * 0.95;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * r * 1.03, Math.sin(a) * r * 1.03);
        ctx.stroke();
      }

      if (p.label) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = layer.secondaryColor;
        ctx.font = `700 ${Math.round(16 * s)}px "JetBrainsMono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(String(p.label), 0, r + 24 * s);
      }
      ctx.restore();

      bboxX = x - r;
      bboxY = y - r;
      bboxW = r * 2;
      bboxH = r * 2 + 30 * s;
      break;
    }

    case 'energy-arc': {
      const rng = seededRng(frame * 97 + Math.round(x + y));
      const segments = 14;
      const dx = x2 - x;
      const dy = y2 - y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const jitter = (26 + voiceAmp * 35) * s;

      // Room illumination glow (screen-isolated!)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const glow = ctx.createRadialGradient((x + x2) / 2, (y + y2) / 2, 10 * s, (x + x2) / 2, (y + y2) / 2, len * 0.75);
      glow.addColorStop(0, 'rgba(60, 240, 255, 0.32)');
      glow.addColorStop(1, 'rgba(60, 240, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      const drawBolt = (width: number, strokeStyle: string, ampMul: number) => {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = width * s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let i = 1; i < segments; i++) {
          const u = i / segments;
          const off = (rng() - 0.5) * 2 * jitter * ampMul * Math.sin(u * Math.PI);
          ctx.lineTo(x + dx * u + nx * off, y + dy * u + ny * off);
        }
        ctx.lineTo(x2, y2);
        ctx.stroke();
      };

      drawBolt(10, 'rgba(60, 240, 255, 0.35)', 1.2);
      drawBolt(4, layer.color, 1.0);
      drawBolt(1.8, '#FFFFFF', 0.65);
      ctx.restore();

      bboxX = Math.min(x, x2) - 30;
      bboxY = Math.min(y, y2) - 30;
      bboxW = Math.abs(dx) + 60;
      bboxH = Math.abs(dy) + 60;
      break;
    }

    case 'blueprint-caliper': {
      const prog = easeOutExpo(enterT);
      const ex = lerp(x, x2, prog);
      const ey = lerp(y, y2, prog);
      const dx = ex - x;
      const dy = ey - y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 14 * s;
      const ny = (dx / len) * 14 * s;

      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      // End ticks
      ctx.moveTo(x - nx, y - ny);
      ctx.lineTo(x + nx, y + ny);
      ctx.moveTo(ex - nx, ey - ny);
      ctx.lineTo(ex + nx, ey + ny);
      ctx.stroke();

      const label = String(p.dimension ?? `${Math.round(len)} PX`);
      const mx = (x + ex) / 2;
      const my = (y + ey) / 2;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = `700 ${Math.round(18 * s)}px "JetBrainsMono", monospace`;
      const tw = ctx.measureText(label).width + 20 * s;
      ctx.fillStyle = 'rgba(10, 14, 22, 0.88)';
      ctx.fillRect(mx - tw / 2, my - 15 * s, tw, 30 * s);
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 1.5 * s;
      ctx.strokeRect(mx - tw / 2, my - 15 * s, tw, 30 * s);
      ctx.fillStyle = layer.secondaryColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, mx, my + 1 * s);
      ctx.restore();

      bboxX = Math.min(x, x2) - 20;
      bboxY = Math.min(y, y2) - 20;
      bboxW = Math.abs(x2 - x) + 40;
      bboxH = Math.abs(y2 - y) + 40;
      break;
    }

    case 'voice-oscilloscope': {
      const bw = Number(p.width ?? 290) * s;
      const bh = Number(p.height ?? 110) * s;
      const bx = x - bw / 2;
      const by = y - bh / 2;

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(6, 12, 16, 0.86)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8 * s);
      ctx.fill();
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2 * s;
      ctx.stroke();

      // Grid lines
      ctx.strokeStyle = 'rgba(60, 240, 255, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = 1; gx < 6; gx++) {
        ctx.beginPath();
        ctx.moveTo(bx + (bw * gx) / 6, by);
        ctx.lineTo(bx + (bw * gx) / 6, by + bh);
        ctx.stroke();
      }

      // Live voice-reactive waveform!
      const amp = Math.max(0.12, voiceAmp);
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      const samples = 48;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const env = Math.sin(u * Math.PI);
        const wave =
          Math.sin(u * 20 + globalTime * 14) * 0.55 +
          Math.sin(u * 37 - globalTime * 21) * 0.3 +
          Math.cos(u * 11 + globalTime * 8) * 0.15;
        const px = bx + 12 * s + u * (bw - 24 * s);
        const py = by + bh * 0.54 + wave * env * amp * (bh * 0.36);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.fillStyle = layer.secondaryColor;
      ctx.font = `700 ${Math.round(13 * s)}px "JetBrainsMono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(String(p.label ?? 'AUDIO SCOPE'), bx + 12 * s, by + 18 * s);
      ctx.restore();

      bboxX = bx;
      bboxY = by;
      bboxW = bw;
      bboxH = bh;
      break;
    }

    case 'analog-gauge': {
      const r = Number(p.radius ?? 95) * s;
      const val = clamp(Number(p.value ?? 0.35) + voiceAmp * 0.45, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(12, 14, 18, 0.88)';
      ctx.beginPath();
      ctx.arc(0, 0, r, Math.PI, 0);
      ctx.lineTo(r, 24 * s);
      ctx.lineTo(-r, 24 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2.5 * s;
      ctx.stroke();

      // Scale arc
      ctx.strokeStyle = layer.secondaryColor;
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, Math.PI * 1.08, Math.PI * (1.08 + 0.84 * val));
      ctx.stroke();

      // Needle
      const ang = Math.PI * (1.08 + 0.84 * val);
      ctx.strokeStyle = '#FF4D42';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * r * 0.72, Math.sin(ang) * r * 0.72);
      ctx.stroke();

      ctx.fillStyle = '#FAF0DC';
      ctx.font = `700 ${Math.round(15 * s)}px "JetBrainsMono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(String(p.label ?? `${Math.round(val * 100)}%`), 0, 16 * s);
      ctx.restore();

      bboxX = x - r;
      bboxY = y - r;
      bboxW = r * 2;
      bboxH = r + 24 * s;
      break;
    }

    case 'inventory-matrix': {
      const cols = Number(p.cols ?? 5);
      const rows = Number(p.rows ?? 4);
      const missingCount = Number(p.missing ?? 5);
      const cell = 38 * s;
      const gap = 8 * s;
      const gw = cols * (cell + gap) + 28 * s;
      const gh = rows * (cell + gap) + 52 * s;
      const bx = x - gw / 2;
      const by = y - gh / 2;

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(10, 12, 16, 0.88)';
      ctx.beginPath();
      ctx.roundRect(bx, by, gw, gh, 8 * s);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1.5 * s;
      ctx.stroke();

      ctx.fillStyle = layer.secondaryColor;
      ctx.font = `700 ${Math.round(15 * s)}px "JetBrainsMono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(String(p.title ?? 'INVENTORY MATRIX'), bx + 14 * s, by + 24 * s);

      const total = cols * rows;
      for (let i = 0; i < total; i++) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const cx = bx + 14 * s + c * (cell + gap);
        const cy = by + 38 * s + r * (cell + gap);
        const isMissing = i >= total - missingCount;
        const cellProg = clamp((sceneTime - layer.startTime - i * 0.04) / 0.25, 0, 1);
        ctx.globalAlpha = alpha * cellProg;
        ctx.fillStyle = isMissing ? 'rgba(255, 77, 66, 0.28)' : 'rgba(60, 240, 255, 0.22)';
        ctx.fillRect(cx, cy, cell, cell);
        ctx.strokeStyle = isMissing ? '#FF4D42' : layer.color;
        ctx.lineWidth = 1.5 * s;
        ctx.strokeRect(cx, cy, cell, cell);
        ctx.fillStyle = isMissing ? '#FF4D42' : '#FAF0DC';
        ctx.font = `700 ${Math.round(14 * s)}px "JetBrainsMono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isMissing ? 'X' : String(i + 1).padStart(2, '0'), cx + cell / 2, cy + cell / 2);
      }
      ctx.restore();

      bboxX = bx;
      bboxY = by;
      bboxW = gw;
      bboxH = gh;
      break;
    }

    case 'spinning-rotor': {
      const r = Number(p.radius ?? 110) * s * enterEase;
      ctx.save();
      ctx.translate(x, y);
      for (let ring = 0; ring < 3; ring++) {
        const rr = r * (0.45 + ring * 0.28);
        const dir = ring % 2 === 0 ? 1 : -1;
        ctx.save();
        ctx.rotate(globalTime * (0.8 + ring * 0.5) * dir);
        ctx.strokeStyle = ring === 1 ? layer.secondaryColor : layer.color;
        ctx.lineWidth = (3 - ring * 0.6) * s;
        ctx.setLineDash([18 * s, 12 * s]);
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      bboxX = x - r;
      bboxY = y - r;
      bboxW = r * 2;
      bboxH = r * 2;
      break;
    }

    case 'animated-chart': {
      const items: Array<{ label: string; value: number; color?: string }> = Array.isArray(p.items)
        ? p.items
        : [
            { label: 'Alpha', value: 88, color: '#3CF0FF' },
            { label: 'Beta', value: 64, color: '#FFB82E' },
            { label: 'Gamma', value: 47, color: '#FF4D42' },
          ];
      const cw = Number(p.width ?? 980) * s;
      const ch = Number(p.height ?? 520) * s;
      const bx = x - cw / 2;
      const by = y - ch / 2;
      const maxVal = Math.max(1, ...items.map((it) => Number(it.value) || 0));
      const unit = String(p.unit ?? '');

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(10, 14, 22, 0.9)';
      ctx.beginPath();
      ctx.roundRect(bx, by, cw, ch, 14 * s);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2 * s;
      ctx.stroke();

      ctx.fillStyle = '#FAF0DC';
      ctx.font = `400 ${Math.round(36 * s)}px "Anton", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(String(p.title ?? 'LIVE DATA RANKING').toUpperCase(), bx + 36 * s, by + 54 * s);

      const topY = by + 95 * s;
      const rowH = (ch - 130 * s) / Math.max(1, items.length);
      const labelW = 240 * s;
      const barMaxW = cw - labelW - 150 * s;

      items.forEach((it, idx) => {
        const prog = easeOutExpo(clamp((sceneTime - layer.startTime - idx * 0.14) / 0.9, 0, 1));
        const ry = topY + idx * rowH;
        const bh = Math.min(44 * s, rowH * 0.62);
        const bw = (it.value / maxVal) * barMaxW * prog;

        ctx.fillStyle = '#CBD5E1';
        ctx.font = `700 ${Math.round(20 * s)}px "Inter", sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.label, bx + labelW - 18 * s, ry + bh / 2);

        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.roundRect(bx + labelW, ry, barMaxW, bh, 6 * s);
        ctx.fill();

        ctx.fillStyle = it.color || layer.color;
        ctx.beginPath();
        ctx.roundRect(bx + labelW, ry, Math.max(4, bw), bh, 6 * s);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${Math.round(20 * s)}px "JetBrainsMono", monospace`;
        ctx.textAlign = 'left';
        ctx.fillText(`${Math.round(it.value * prog)}${unit}`, bx + labelW + bw + 14 * s, ry + bh / 2);
      });
      ctx.restore();

      bboxX = bx;
      bboxY = by;
      bboxW = cw;
      bboxH = ch;
      break;
    }

    case 'infographic-card': {
      const cw = Number(p.width ?? 420) * s;
      const ch = Number(p.height ?? 210) * s;
      const pop = springPop(enterT, 16, 5.5);
      const targetNum = parseFloat(String(p.value ?? '100'));
      const displayVal = Number.isFinite(targetNum)
        ? `${Math.round(targetNum * easeOutExpo(enterT))}${String(p.suffix ?? '')}`
        : String(p.value ?? '');

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.translate(x, y);
      ctx.scale(0.85 + 0.15 * pop, 0.85 + 0.15 * pop);

      ctx.fillStyle = 'rgba(11, 15, 24, 0.9)';
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 12 * s);
      ctx.fill();
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2 * s;
      ctx.stroke();

      ctx.fillStyle = layer.secondaryColor;
      ctx.font = `700 ${Math.round(16 * s)}px "JetBrainsMono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(String(p.kicker ?? 'KEY METRIC').toUpperCase(), -cw / 2 + 24 * s, -ch / 2 + 34 * s);

      ctx.fillStyle = layer.color;
      ctx.font = `400 ${Math.round(74 * s)}px "Anton", sans-serif`;
      ctx.fillText(displayVal, -cw / 2 + 24 * s, 20 * s);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = `600 ${Math.round(19 * s)}px "Inter", sans-serif`;
      ctx.fillText(String(p.caption ?? ''), -cw / 2 + 24 * s, ch / 2 - 26 * s);
      ctx.restore();

      bboxX = x - cw / 2;
      bboxY = y - ch / 2;
      bboxW = cw;
      bboxH = ch;
      break;
    }

    case 'lower-third-strap': {
      // Restrained Museum / BBC / Ken Burns Lower Third (Vertical gold bar + clean feathered shadow typography!)
      const title = String(p.title ?? 'Cyril Radcliffe');
      const subtitle = String(p.subtitle ?? 'Chairman of the Boundary Commissions, 1947');
      const slide = easeOutExpo(enterT) * easeOutExpo(exitT);
      const strapW = 680 * s;
      const strapH = 88 * s;
      const bx = x;
      const by = y;

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath();
      ctx.rect(bx - 10, by - 14 * s, strapW * slide + 30, strapH + 28 * s);
      ctx.clip();

      // Subtle soft gradient scrim behind text so it reads on bright footage AND exports cleanly on alpha
      const scrim = ctx.createLinearGradient(bx, by, bx + strapW, by);
      scrim.addColorStop(0, 'rgba(8, 10, 14, 0.72)');
      scrim.addColorStop(0.75, 'rgba(8, 10, 14, 0.35)');
      scrim.addColorStop(1, 'rgba(8, 10, 14, 0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(bx, by - 8 * s, strapW, strapH + 12 * s);

      // Crisp 5px editorial gold/accent vertical rule
      ctx.fillStyle = layer.secondaryColor || '#FACC15';
      ctx.fillRect(bx, by, 5 * s, strapH * slide);

      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 12 * s;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(38 * s)}px "NotoSansBengali", "Inter", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(title, bx + 22 * s, by + 6 * s);

      ctx.fillStyle = '#D4D4D8';
      ctx.font = `500 ${Math.round(20 * s)}px "NotoSansBengali", "Inter", sans-serif`;
      ctx.fillText(subtitle, bx + 22 * s, by + 54 * s);
      ctx.restore();

      bboxX = bx;
      bboxY = by;
      bboxW = strapW;
      bboxH = strapH;
      break;
    }

    case 'code-terminal': {
      const lines: string[] = Array.isArray(p.lines)
        ? p.lines
        : ['$ npx motionforge init', '✓ Ready in 0.4s'];
      const cw = Number(p.width ?? 640) * s;
      const ch = Number(p.height ?? 290) * s;
      const bx = x - cw / 2;
      const by = y - ch / 2;

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(9, 12, 18, 0.94)';
      ctx.beginPath();
      ctx.roundRect(bx, by, cw, ch, 12 * s);
      ctx.fill();
      ctx.strokeStyle = 'rgba(60, 240, 255, 0.35)';
      ctx.lineWidth = 2 * s;
      ctx.stroke();

      // Title bar + traffic lights
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(bx, by, cw, 36 * s);
      ['#FF5F56', '#FFBD2E', '#27C93F'].forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(bx + 22 * s + idx * 20 * s, by + 18 * s, 6 * s, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 ${Math.round(14 * s)}px "JetBrainsMono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(String(p.title ?? 'terminal'), bx + cw / 2, by + 23 * s);

      // Animated typing lines
      const charsTotal = Math.floor(Math.max(0, sceneTime - layer.startTime) * 42);
      let rem = charsTotal;
      ctx.textAlign = 'left';
      ctx.font = `700 ${Math.round(20 * s)}px "JetBrainsMono", monospace`;
      lines.forEach((line, idx) => {
        if (rem <= 0) return;
        const shown = line.slice(0, rem);
        rem -= line.length + 6;
        ctx.fillStyle = line.startsWith('$') ? layer.color : line.startsWith('✓') ? '#43FF88' : '#E2E8F0';
        ctx.fillText(shown, bx + 22 * s, by + 76 * s + idx * 38 * s);
      });
      ctx.restore();

      bboxX = bx;
      bboxY = by;
      bboxW = cw;
      bboxH = ch;
      break;
    }

    case 'caption-kit': {
      const fullFrame = Boolean(p.fullFrame ?? !layer.worldAnchored);
      const cw = fullFrame ? W : Number(p.width ?? 860) * s;
      const ch = fullFrame ? H : Number(p.height ?? 480) * s;
      const bx = fullFrame ? 0 : x - cw / 2;
      const by = fullFrame ? 0 : y - ch / 2;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.translate(bx, by);
      drawCaptionKitCard(ctx, cw, ch, {
        kitId: p.kitId as string | undefined,
        lang: (p.lang as 'en' | 'bn' | undefined) ?? 'en',
        smallLine: p.smallLine as string | undefined,
        mainWord: p.mainWord as string | undefined,
        texture: p.texture as any,
        background: p.background as any,
        progress: enterT,
        timeSec: globalTime,
      });
      ctx.restore();
      bboxX = bx;
      bboxY = by;
      bboxW = cw;
      bboxH = ch;
      break;
    }

    case 'isotype-grid': {
      const total = Number(p.total ?? 100);
      if (total > 105) {
        // Full-stage 3D Spotlighted Human Crowd Field (e.g. 1,400 lives!)
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        draw3DCrowdSilhouettes(ctx, W, H, {
          countLabel: String(p.bigLabel ?? '1,400'),
          subtitle: String(p.subtitle ?? 'DOCUMENTED CASES'),
          progress: enterT,
        });
        ctx.restore();
        bboxX = 0;
        bboxY = 0;
        bboxW = W;
        bboxH = H;
        break;
      }
      const filledTarget = Number(p.filled ?? 71);
      const cols = Number(p.cols ?? 10);
      const cw = 840 * s;
      const ch = 440 * s;
      const bx = x - cw / 2;
      const by = y - ch / 2;
      const filledNow = Math.round(filledTarget * easeOutExpo(enterT));

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(15, 21, 30, 0.94)';
      ctx.beginPath();
      ctx.roundRect(bx, by, cw, ch, 12 * s);
      ctx.fill();

      const dotGap = 34 * s;
      const startX = bx + 54 * s;
      const startY = by + 64 * s;
      for (let i = 0; i < total; i++) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const dx = startX + c * dotGap;
        const dy = startY + r * dotGap;
        ctx.fillStyle = i < filledNow ? '#38BDF8' : 'rgba(148, 163, 184, 0.22)';
        ctx.beginPath();
        ctx.arc(dx, dy, 10 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#38BDF8';
      ctx.font = `700 ${Math.round(88 * s)}px "Inter", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(String(p.bigLabel ?? `${filledNow}%`), bx + cols * dotGap + 90 * s, by + 205 * s);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = `500 ${Math.round(20 * s)}px "Inter", sans-serif`;
      ctx.fillText(String(p.subtitle ?? 'of total recorded'), bx + cols * dotGap + 90 * s, by + 252 * s);
      ctx.restore();

      bboxX = bx;
      bboxY = by;
      bboxW = cw;
      bboxH = ch;
      break;
    }

    case 'document-highlight': {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      drawArchivalNewspaperScan(ctx, W, H, {
        masthead: String(p.headline ?? 'THE RIVER GAZETTE'),
        headline: String(p.subhead ?? 'HARDINGE BRIDGE OPENED'),
        mode: String(p.headline ?? '').includes('MEMORANDUM') ? 'memo' : 'newspaper',
        progress: clamp((sceneTime - layer.startTime) / 1.4, 0, 1),
      });
      ctx.restore();
      bboxX = 0;
      bboxY = 0;
      bboxW = W;
      bboxH = H;
      break;
    }

    case 'map-pin-route': {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      drawRealSatelliteMap(ctx, W, H, {
        bbox: (p.bbox as [number, number, number, number]) ?? [84.5, 20.0, 94.8, 27.8],
        highlightIso: String(p.highlightIso ?? 'BGD'),
        highlightColor: String(p.highlightColor ?? '#34D399'),
        tilted: Boolean(p.tilted ?? true),
        pin: { coord: (p.pinCoord as [number, number]) ?? [90.41, 23.81], label: String(p.toLabel ?? p.title ?? 'Dhaka') },
        route: p.fromLabel
          ? {
              from: (p.fromCoord as [number, number]) ?? [88.36, 22.57],
              to: (p.pinCoord as [number, number]) ?? [90.41, 23.81],
              fromLabel: String(p.fromLabel),
              toLabel: String(p.toLabel ?? ''),
            }
          : undefined,
        progress: clamp((sceneTime - layer.startTime) / 1.5, 0, 1),
      });
      ctx.restore();
      bboxX = 0;
      bboxY = 0;
      bboxW = W;
      bboxH = H;
      break;
    }

    case 'pull-quote': {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      drawPortraitPullQuote(ctx, W, H, {
        quote: p.quote as string | undefined,
        source: p.source as string | undefined,
        progress: clamp((sceneTime - layer.startTime) / 1.4, 0, 1),
      });
      ctx.restore();
      bboxX = 0;
      bboxY = 0;
      bboxW = W;
      bboxH = H;
      break;
    }

    case 'big-counter': {
      if (p.disperse) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        drawParticleDispersalNumber(ctx, W, H, {
          text: String(p.value ?? '565'),
          subtitle: String(p.label ?? 'princely states'),
          progress: clamp((sceneTime - layer.startTime) / 2.6, 0, 1),
        });
        ctx.restore();
        bboxX = 0;
        bboxY = 0;
        bboxW = W;
        bboxH = H;
        break;
      }
      const target = Number(p.value ?? 1303);
      const val = Math.round(target * easeOutExpo(clamp((sceneTime - layer.startTime) / 1.2, 0, 1)));
      const text = `${String(p.prefix ?? '')}${val.toLocaleString()}${String(p.suffix ?? '')}`;
      const label = String(p.label ?? 'metres across the span');

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.shadowColor = 'rgba(0,0,0,0.82)';
      ctx.shadowBlur = 32 * s;
      ctx.font = `700 ${Math.round(148 * s)}px "Inter", sans-serif`;
      const tw = ctx.measureText(text).width;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y - 14 * s);

      ctx.font = `600 ${Math.round(24 * s)}px "Inter", sans-serif`;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(label, x, y + 72 * s);
      ctx.restore();

      bboxX = x - tw / 2 - 20;
      bboxY = y - 95 * s;
      bboxW = tw + 40;
      bboxH = 190 * s;
      break;
    }

    case 'strikethrough-fix': {
      const wrong = String(p.wrongText ?? 'You can see the Great Wall from the Moon');
      const right = String(p.rightText ?? 'Not visible to the naked eye from orbit');
      const strikeProg = easeOutExpo(clamp((sceneTime - layer.startTime - 0.25) / 0.55, 0, 1));
      const cw = 880 * s;
      const ch = 150 * s;
      const bx = x - cw / 2;
      const by = y - ch / 2;

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 18 * s;
      ctx.fillStyle = '#E4E4E7';
      ctx.font = `600 ${Math.round(34 * s)}px "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(wrong, x, y - 22 * s, cw - 40 * s);
      const tw = Math.min(cw - 40 * s, ctx.measureText(wrong).width);

      // Clean editorial crimson strike-through bar
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(x - tw / 2, y - 32 * s);
      ctx.lineTo(x - tw / 2 + tw * strikeProg, y - 32 * s);
      ctx.stroke();

      ctx.globalAlpha = alpha * strikeProg;
      ctx.fillStyle = '#FACC15';
      ctx.font = `600 ${Math.round(24 * s)}px "Inter", sans-serif`;
      ctx.fillText(right, x, y + 32 * s, cw - 40 * s);
      ctx.restore();

      bboxX = bx;
      bboxY = by;
      bboxW = cw;
      bboxH = ch;
      break;
    }

    case 'process-diagram': {
      const steps: string[] = Array.isArray(p.steps)
        ? p.steps
        : ['Dirty cash', 'Casino chips', 'Clean cheque', 'Property'];
      const cols = ['#EF4444', '#F59E0B', '#38BDF8', '#34D399'];
      const stepGap = 280 * s;
      const totalW = (steps.length - 1) * stepGap;
      const startX = x - totalW / 2;

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      steps.forEach((step, idx) => {
        const stProg = easeOutExpo(clamp((sceneTime - layer.startTime - idx * 0.22) / 0.45, 0, 1));
        const nx = startX + idx * stepGap;
        ctx.globalAlpha = alpha * stProg;

        if (idx < steps.length - 1) {
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
          ctx.lineWidth = 3 * s;
          ctx.beginPath();
          ctx.moveTo(nx + 18 * s, y);
          ctx.lineTo(lerp(nx + 18 * s, nx + stepGap - 18 * s, stProg), y);
          ctx.stroke();
        }

        ctx.fillStyle = cols[idx % cols.length];
        ctx.beginPath();
        ctx.arc(nx, y, 14 * s, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 12 * s;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${Math.round(24 * s)}px "Inter", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(step, nx, y + 48 * s);
        ctx.shadowBlur = 0;
      });
      ctx.restore();

      bboxX = startX - 80 * s;
      bboxY = y - 30 * s;
      bboxW = totalW + 160 * s;
      bboxH = 100 * s;
      break;
    }

    case 'swiss-poster': {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      drawSwissEditorialPoster(ctx, W, H, sceneTime - layer.startTime, p as any);
      ctx.restore();
      bboxX = 0;
      bboxY = 0;
      bboxW = W;
      bboxH = H;
      break;
    }

    case 'custom-js': {
      if (layer.customCode) {
        try {
          const fn = new Function(
            'ctx',
            'state',
            layer.customCode
          ) as (c: CanvasRenderingContext2D, st: Record<string, unknown>) => void;
          fn(ctx, {
            W,
            H,
            x,
            y,
            s,
            t: sceneTime,
            globalTime,
            frame,
            voiceAmp,
            enterT,
            enterEase,
            color: layer.color,
            secondaryColor: layer.secondaryColor,
            params: p,
          });
        } catch {
          // Safe error badge on canvas without crashing render loop
          ctx.fillStyle = '#FF4D42';
          ctx.font = '700 16px monospace';
          ctx.fillText(`Custom JS error in ${layer.id}`, x, y);
        }
      }
      break;
    }
  }

  ctx.restore();
  return { id: layer.id, kind: 'fx', x: bboxX, y: bboxY, w: bboxW, h: bboxH };
}
