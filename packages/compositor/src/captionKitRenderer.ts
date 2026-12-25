import {
  CAPTION_BG_OVERRIDES,
  CAPTION_KITS,
  clamp,
  easeOutExpo,
  seededRng,
  type CaptionKitBg,
  type CaptionKitSpec,
  type CaptionKitTexture,
} from '@motionforge/shared';

export interface CaptionKitRenderParams {
  kitId?: string;
  lang?: 'en' | 'bn';
  smallLine?: string;
  mainWord?: string;
  texture?: CaptionKitTexture;
  background?: CaptionKitBg;
  progress?: number; // 0..1 reveal animation
  timeSec?: number;
}

export function drawCaptionKitCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: CaptionKitRenderParams = {}
) {
  const kit: CaptionKitSpec =
    CAPTION_KITS.find((k) => k.id === params.kitId) ?? CAPTION_KITS[0];
  const lang = params.lang ?? 'en';
  const smallText =
    params.smallLine !== undefined
      ? params.smallLine
      : lang === 'bn'
      ? kit.sampleSmallBn
      : kit.sampleSmallEn;
  const mainText =
    params.mainWord !== undefined
      ? params.mainWord
      : lang === 'bn'
      ? kit.sampleMainBn
      : kit.sampleMainEn;

  const prog = clamp(params.progress ?? 1, 0, 1);
  const ease = easeOutExpo(prog);
  const t = params.timeSec ?? 0;

  const bgOverride =
    params.background && params.background !== 'kit'
      ? CAPTION_BG_OVERRIDES[params.background]
      : null;
  const bg1 = bgOverride ? bgOverride[0] : kit.bg;
  const bg2 = bgOverride ? bgOverride[1] : kit.bg2;
  const texture = params.texture && params.texture !== 'kit' ? params.texture : kit.texture;

  const scale = Math.min(w / 960, h / 540);

  ctx.save();

  // 1. Background gradient
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.08, w * 0.5, h * 0.5, w * 0.72);
  grad.addColorStop(0, bg1);
  grad.addColorStop(1, bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 2. Material surface texture
  const rng = seededRng(kit.id.length * 913 + 77);
  if (texture === 'cotton-paper' || texture === 'parchment' || texture === 'newsprint') {
    ctx.fillStyle = 'rgba(40, 28, 12, 0.05)';
    for (let i = 0; i < 160; i++) {
      ctx.fillRect(rng() * w, rng() * h, (1 + rng() * 3) * scale, (1 + rng() * 2) * scale);
    }
    if (kit.style === 'notebook') {
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.16)';
      ctx.lineWidth = Math.max(1, 1.2 * scale);
      for (let y = h * 0.14; y < h * 0.92; y += 34 * scale) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath();
      ctx.moveTo(w * 0.11, 0);
      ctx.lineTo(w * 0.11, h);
      ctx.stroke();
    }
  } else if (texture === 'chalkboard') {
    // Dusty chalk smudges
    for (let i = 0; i < 18; i++) {
      const cx = rng() * w;
      const cy = rng() * h;
      const rr = (40 + rng() * 90) * scale;
      const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
      cg.addColorStop(0, 'rgba(255,255,255,0.035)');
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    }
  } else if (texture === 'carved-stone') {
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let i = 0; i < 200; i++) {
      ctx.fillRect(rng() * w, rng() * h, 2 * scale, 2 * scale);
    }
  } else if (texture === 'cinema-35mm') {
    // Subtle vertical film scratch
    const sx = ((t * 173) % w + w) % w;
    ctx.strokeStyle = 'rgba(255, 220, 150, 0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, h);
    ctx.stroke();
  }

  // 3. Kit-specific ornamental frames & accents
  if (kit.style === 'gazette' || kit.style === 'verdict') {
    const pad = 34 * scale;
    ctx.strokeStyle = kit.accentColor;
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.moveTo(pad, h * 0.24);
    ctx.lineTo(w - pad, h * 0.24);
    ctx.moveTo(pad, h * 0.78);
    ctx.lineTo(w - pad, h * 0.78);
    ctx.stroke();
    ctx.lineWidth = 1 * scale;
    ctx.beginPath();
    ctx.moveTo(pad, h * 0.24 + 6 * scale);
    ctx.lineTo(w - pad, h * 0.24 + 6 * scale);
    ctx.stroke();
  } else if (kit.style === 'nawab-gold' || kit.style === 'old-cinema') {
    const pad = 26 * scale;
    ctx.strokeStyle = kit.accentColor;
    ctx.lineWidth = 2 * scale;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.globalAlpha = 0.45;
    ctx.strokeRect(pad + 7 * scale, pad + 7 * scale, w - (pad + 7 * scale) * 2, h - (pad + 7 * scale) * 2);
    ctx.globalAlpha = 1;
  } else if (kit.style === 'classified' || kit.style === 'wood-type') {
    ctx.fillStyle = kit.accentColor;
    ctx.fillRect(0, 0, w * ease, 6 * scale);
  }

  // 4. Typography (Small Kicker + Main Hero Word)
  const driftY = (1 - ease) * 22 * scale;
  ctx.globalAlpha = clamp(ease * 1.15, 0, 1);

  ctx.save();
  ctx.translate(w / 2, h / 2 + driftY);

  if (kit.style === 'rubber-stamp') {
    const slam = 1.9 - 0.9 * ease;
    ctx.rotate((-5 * Math.PI) / 180);
    ctx.scale(slam, slam);
  }

  // Small kicker line
  if (smallText.trim()) {
    const smallSize = Math.max(12, Math.round(24 * scale));
    ctx.font =
      lang === 'bn'
        ? `700 ${smallSize}px "NotoSansBengali", sans-serif`
        : kit.style === 'typewriter' || kit.style === 'classified'
        ? `700 ${Math.round(smallSize * 0.85)}px "JetBrainsMono", monospace`
        : `italic 700 ${smallSize}px "LiberationSerifItalic", Georgia, serif`;
    ctx.fillStyle = kit.smallColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(smallText, 0, -48 * scale);
  }

  // Main hero word (auto-fit if very long)
  const baseFont = lang === 'bn' ? kit.fontBn : kit.fontEn;
  const scaledFont = baseFont.replace(/(\d+)px/, (_, num) => `${Math.max(18, Math.round(Number(num) * scale))}px`);
  ctx.font = scaledFont;
  const measuredW = ctx.measureText(mainText).width;
  const maxW = w * 0.84;
  if (measuredW > maxW && measuredW > 1) {
    const fitRatio = maxW / measuredW;
    ctx.scale(fitRatio, fitRatio);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (kit.style === 'carved-stone') {
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowOffsetX = 2 * scale;
    ctx.shadowOffsetY = 3 * scale;
    ctx.shadowBlur = 4 * scale;
  } else if (kit.style === 'nawab-gold' || kit.style === 'old-cinema') {
    ctx.shadowColor = 'rgba(245, 208, 118, 0.28)';
    ctx.shadowBlur = 18 * scale;
  } else if (kit.style === 'rubber-stamp') {
    const padX = 26 * scale;
    const bw = Math.min(maxW, measuredW) + padX * 2;
    const bh = 96 * scale;
    ctx.strokeStyle = kit.accentColor;
    ctx.lineWidth = 5 * scale;
    ctx.strokeRect(-bw / 2, -bh / 2 + 12 * scale, bw, bh);
  }

  ctx.fillStyle = kit.textColor;
  ctx.fillText(mainText, 0, 14 * scale);

  ctx.restore();

  // 5. Soft archival vignette
  const vg = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}
