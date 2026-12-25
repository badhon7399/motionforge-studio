import { clamp, easeOutBack, easeOutExpo, lerp, seededRng } from '@motionforge/shared';
import { cinemaAssets, drawPhotoCover } from './cinemaAssets.js';

export interface SwissPosterParams {
  tone?: 'paper' | 'night' | 'vermilion' | 'emerald';
  accent?: string;
  dateBadge?: string;
  smallLine?: string;
  heroTitle?: string;
  giantWord?: string;
  layout?: 'sun-disc' | 'red-panel' | 'dark-halftone' | 'split-curtain';
  imageKey?: string;
  footer?: string;
}

/**
 * Renders a high-craft Swiss International Editorial Motion Poster frame
 * (warm kraft paper / obsidian night / vermilion disc / halftone print subject / tight-tracked display type).
 */
export function drawSwissEditorialPoster(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  params: SwissPosterParams = {}
) {
  cinemaAssets.ensureLoaded();
  const tone = params.tone ?? 'paper';
  const accent = params.accent ?? '#D3211D';
  const layout = params.layout ?? 'sun-disc';
  const s = Math.min(w / 1080, h / 1920);
  const enter = easeOutExpo(clamp(t / 0.55, 0, 1));
  const pop = easeOutBack(clamp(t / 0.65, 0, 1), 1.4);

  const bgMap = {
    paper: '#E6D9BA',
    night: '#161615',
    vermilion: '#D3211D',
    emerald: '#12261C',
  };
  const fgMap = {
    paper: '#171715',
    night: '#EFE6D0',
    vermilion: '#FAF4E6',
    emerald: '#E8F2E6',
  };

  const bg = bgMap[tone];
  const fg = fgMap[tone];

  ctx.save();
  // 1. Tactile paper / matte obsidian ground
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle organic paper grain
  const rng = seededRng(2026);
  ctx.fillStyle = tone === 'paper' ? 'rgba(40, 28, 12, 0.045)' : 'rgba(255, 255, 255, 0.03)';
  for (let i = 0; i < 240; i++) {
    ctx.fillRect(rng() * w, rng() * h, (1.5 + rng() * 2.5) * s, (1.5 + rng() * 2.5) * s);
  }

  // 2. Crisp Swiss 1px architectural registration rules
  ctx.strokeStyle = tone === 'paper' ? 'rgba(23, 23, 21, 0.16)' : 'rgba(239, 230, 208, 0.14)';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  const pad = 64 * s;
  ctx.beginPath();
  ctx.moveTo(pad, h * 0.12);
  ctx.lineTo(w - pad, h * 0.12);
  ctx.moveTo(pad, h * 0.88);
  ctx.lineTo(w - pad, h * 0.88);
  ctx.stroke();

  // Top Swiss Date Pill ("● ■ 25 DEC")
  if (params.dateBadge) {
    const bx = w - pad - 150 * s;
    const by = h * 0.068;
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(bx - 36 * s, by + 16 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(bx - 18 * s, by + 7 * s, 18 * s, 18 * s);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 2 * s;
    ctx.strokeRect(bx + 10 * s, by, 140 * s, 32 * s);
    ctx.font = `700 ${Math.round(18 * s)}px "JetBrainsMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(params.dateBadge, bx + 80 * s, by + 17 * s);
  }

  // 3. Signature Swiss Geometric Graphic (Rising Sun Disc / Sliding Red Panel / Dark Halftone)
  if (layout === 'sun-disc' || layout === 'dark-halftone') {
    const discR = Math.min(w, h) * 0.34 * pop;
    const discY = lerp(h * 0.72, h * 0.58, enter);
    ctx.fillStyle = tone === 'vermilion' ? '#141413' : accent;
    ctx.beginPath();
    ctx.arc(w * 0.5, discY, Math.max(1, discR), 0, Math.PI * 2);
    ctx.fill();

    // Small orbiting accent satellite dot
    ctx.beginPath();
    ctx.arc(w * 0.14, h * 0.42, 22 * s * enter, 0, Math.PI * 2);
    ctx.fill();

    // Halftone archival photograph cutout framed cleanly over the disc
    const imgKey = params.imageKey || (layout === 'dark-halftone' ? 'portrait' : 'bridge');
    const img = cinemaAssets.images.get(imgKey);
    if (img) {
      const pw = w * 0.64;
      const ph = h * 0.44;
      const px = (w - pw) / 2;
      const py = lerp(h * 0.52, h * 0.42, enter);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 6 * s);
      ctx.clip();
      drawPhotoCover(ctx, img, px, py, pw, ph, {
        filter: 'grayscale(100%) contrast(138%) brightness(102%) sepia(18%)',
        zoom: 1.05 + 0.04 * enter,
      });
      // Halftone dot screen overlay
      ctx.fillStyle = tone === 'night' ? 'rgba(20,20,18,0.22)' : 'rgba(23,23,21,0.14)';
      const step = Math.max(6, Math.round(9 * s));
      for (let gy = py; gy < py + ph; gy += step) {
        for (let gx = px; gx < px + pw; gx += step) {
          ctx.fillRect(gx, gy, step * 0.36, step * 0.36);
        }
      }
      ctx.restore();
    }
  } else if (layout === 'red-panel') {
    const pw = w * 0.66;
    const ph = h * 0.36;
    const px = lerp(-pw, w * 0.17, enter);
    const py = h * 0.28;
    ctx.fillStyle = accent;
    ctx.fillRect(px, py, pw, ph);

    // Small top-left accent swatch
    ctx.fillStyle = accent;
    ctx.fillRect(0, h * 0.18, w * 0.14 * enter, h * 0.07);

    // Tight Swiss headline inside the red panel
    ctx.fillStyle = '#FAF4E6';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `500 ${Math.round(52 * s)}px "Inter", sans-serif`;
    ctx.fillText(params.smallLine ?? 'Comment', px + 44 * s, py + 74 * s);
    ctx.font = `800 ${Math.round(118 * s)}px "Inter", sans-serif`;
    ctx.fillText(params.heroTitle ?? 'CUT', px + 40 * s, py + 132 * s);
  } else if (layout === 'split-curtain') {
    const gapW = w * 0.36 * enter;
    drawPhotoCover(ctx, cinemaAssets.images.get(params.imageKey || 'portrait'), (w - gapW) / 2, 0, gapW, h, {
      filter: 'contrast(118%) saturate(110%)',
    });
  }

  // 4. Tight-Tracked Swiss Editorial Typography (for non-red-panel layouts)
  if (layout !== 'red-panel') {
    ctx.save();
    const textY = lerp(h * 0.28, h * 0.24, enter);
    ctx.globalAlpha = enter;
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (params.smallLine) {
      ctx.font = `500 ${Math.round(48 * s)}px "Inter", sans-serif`;
      ctx.fillText(params.smallLine, w / 2, textY - 62 * s);
    }
    if (params.heroTitle) {
      ctx.font = `800 ${Math.round(124 * s)}px "Inter", sans-serif`;
      ctx.fillText(params.heroTitle, w / 2, textY + 14 * s, w - pad * 2);
    }
    ctx.restore();
  }

  // 5. Giant Bottom Poster Anchor Word ("CUT", "XMAS", "LIVE")
  if (params.giantWord) {
    ctx.save();
    ctx.fillStyle = fg;
    ctx.font = `400 ${Math.round(250 * s)}px "Anton", Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const gy = lerp(h * 1.06, h * 0.96, enter);
    ctx.fillText(params.giantWord.toUpperCase(), w / 2, gy, w - pad);
    ctx.restore();
  }

  // Micro editorial footer
  ctx.fillStyle = tone === 'paper' ? 'rgba(23,23,21,0.55)' : 'rgba(239,230,208,0.55)';
  ctx.font = `600 ${Math.round(18 * s)}px "JetBrainsMono", monospace`;
  ctx.textAlign = 'left';
  ctx.fillText(params.footer ?? 'MADE WITH MOTIONFORGE STUDIO', pad, h * 0.92);

  ctx.restore();
}
