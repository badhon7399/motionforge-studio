import {
  clamp,
  easeOutExpo,
  springPop,
  type FontFamilyKey,
  type MotionProject,
  type SubtitleCluster,
  type SubtitleZone,
} from '@motionforge/shared';

export interface RenderedBBox {
  id: string;
  kind: 'fx' | 'subtitle';
  x: number;
  y: number;
  w: number;
  h: number;
  zone?: SubtitleZone;
}

const FONT_CSS_MAP: Record<FontFamilyKey, (size: number) => string> = {
  Anton: (s) => `400 ${s}px "Anton", Impact, sans-serif`,
  SpecialElite: (s) => `400 ${s}px "SpecialElite", "Courier New", monospace`,
  SerifBoldIt: (s) => `italic 700 ${s}px "LiberationSerifItalic", Georgia, serif`,
  SerifBold: (s) => `700 ${s}px "LiberationSerifBold", Georgia, serif`,
  MonoBold: (s) => `700 ${s}px "JetBrainsMono", monospace`,
  InterBold: (s) => `800 ${s}px "Inter", system-ui, sans-serif`,
};

function getZoneAnchor(zone: SubtitleZone, W: number, H: number): { x: number; y: number; align: 'left' | 'right' | 'center' } {
  const sx = W / 1920;
  const sy = H / 1080;
  switch (zone) {
    case 'top-left':
      return { x: 105 * sx, y: 135 * sy, align: 'left' };
    case 'upper-left':
      return { x: 115 * sx, y: 205 * sy, align: 'left' };
    case 'mid-left':
      return { x: 105 * sx, y: 345 * sy, align: 'left' };
    case 'top-right':
      return { x: W - 105 * sx, y: 140 * sy, align: 'right' };
    case 'mid-right':
      return { x: W - 105 * sx, y: 355 * sy, align: 'right' };
    case 'center-high':
      return { x: W * 0.5, y: 185 * sy, align: 'center' };
    case 'center':
      return { x: W * 0.5, y: H * 0.5, align: 'center' };
    case 'lower-third':
      return { x: W * 0.5, y: H - 150 * sy, align: 'center' };
    default:
      return { x: 105 * sx, y: 140 * sy, align: 'left' };
  }
}

export function drawKineticSubtitles(
  ctx: CanvasRenderingContext2D,
  project: MotionProject,
  t: number
): RenderedBBox[] {
  const boxes: RenderedBBox[] = [];
  const W = project.width;
  const H = project.height;
  const scaleFactor = Math.min(W / 1920, H / 1080);

  const activeClusters: SubtitleCluster[] = project.subtitleClusters.filter(
    (c) => t >= c.start - 0.04 && t <= c.end + 0.22
  );

  for (const cluster of activeClusters) {
    const visibleWords = cluster.words.filter((w) => t >= w.start - 0.03);
    if (visibleWords.length === 0) continue;

    const fadeOut = t > cluster.end ? clamp(1 - (t - cluster.end) / 0.2, 0, 1) : 1;
    if (fadeOut <= 0.01) continue;

    const anchor = getZoneAnchor(cluster.zone, W, H);
    const baseFontSize = Math.round(58 * scaleFactor);
    const gap = Math.round(18 * scaleFactor);
    const padX = Math.round(24 * scaleFactor);
    const padY = Math.round(16 * scaleFactor);

    // Measure ONLY revealed words so the smoked-glass backing card wraps tightly!
    const measured = visibleWords.map((w) => {
      const fk = w.font ?? 'Anton';
      const isAnton = fk === 'Anton';
      const fSize = Math.round(baseFontSize * (isAnton ? 1.12 : fk === 'MonoBold' ? 0.92 : 0.98));
      ctx.font = FONT_CSS_MAP[fk](fSize);
      const metrics = ctx.measureText(w.text);
      const width = metrics.width;
      return { word: w, fontCss: ctx.font, fontSize: fSize, width };
    });

    const totalTextW =
      measured.reduce((acc, m) => acc + m.width, 0) + Math.max(0, measured.length - 1) * gap;
    const cardW = totalTextW + padX * 2;
    const cardH = Math.round(baseFontSize * 1.38) + padY * 2;

    let cardX = anchor.x;
    if (anchor.align === 'right') cardX = anchor.x - cardW;
    else if (anchor.align === 'center') cardX = anchor.x - cardW / 2;
    const cardY = anchor.y - cardH / 2;

    // Gentle floating motion + slight editorial tilt
    const floatY = Math.sin(t * 2.6 + cluster.start) * 4 * scaleFactor;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = fadeOut;
    ctx.translate(cardX + cardW / 2, cardY + cardH / 2 + floatY);
    ctx.rotate((cluster.tiltDeg * Math.PI) / 180);

    // Tight dynamically-expanding smoked-glass backing card
    const rx = -cardW / 2;
    const ry = -cardH / 2;
    const r = Math.round(10 * scaleFactor);
    ctx.fillStyle = 'rgba(10, 12, 18, 0.78)';
    ctx.beginPath();
    ctx.roundRect(rx, ry, cardW, cardH, r);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = Math.max(1, 1.5 * scaleFactor);
    ctx.stroke();

    // Accent left edge bar
    ctx.fillStyle = project.artDirection.primaryAccent;
    ctx.beginPath();
    ctx.roundRect(rx, ry, Math.max(4, 5 * scaleFactor), cardH, [r, 0, 0, r]);
    ctx.fill();

    // Draw each revealed word with spring pop & active boost
    let cursorX = rx + padX;
    for (const m of measured) {
      const age = clamp((t - m.word.start) / 0.24, 0, 1);
      const pop = springPop(age, 18, 5.5);
      const isActive = t >= m.word.start && t <= m.word.end;
      const boost = isActive ? 1.07 : 1.0;
      const sc = (0.72 + 0.28 * pop) * boost;

      ctx.save();
      ctx.translate(cursorX + m.width / 2, 0);
      ctx.scale(sc, sc);

      if (m.word.highlightBg) {
        const hPad = 7 * scaleFactor;
        const hH = m.fontSize * 1.1;
        ctx.fillStyle = m.word.highlightBg;
        ctx.beginPath();
        ctx.roundRect(-m.width / 2 - hPad, -hH / 2, m.width + hPad * 2, hH, 6 * scaleFactor);
        ctx.fill();
      }

      ctx.font = m.fontCss;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 10 * scaleFactor;
      ctx.fillStyle = m.word.color || project.artDirection.creamText;
      ctx.fillText(m.word.text, 0, 2 * scaleFactor);

      // Live underline wipe for emphasized or active words
      if (m.word.underline || isActive) {
        const uProg = easeOutExpo(clamp((t - m.word.start) / Math.max(0.15, m.word.end - m.word.start), 0, 1));
        ctx.shadowBlur = 0;
        ctx.fillStyle = m.word.color || project.artDirection.primaryAccent;
        const uW = m.width * uProg;
        ctx.fillRect(-m.width / 2, m.fontSize * 0.46, uW, Math.max(3, 4 * scaleFactor));
      }

      ctx.restore();
      cursorX += m.width + gap;
    }

    ctx.restore();

    boxes.push({
      id: cluster.id,
      kind: 'subtitle',
      x: cardX,
      y: cardY + floatY,
      w: cardW,
      h: cardH,
      zone: cluster.zone,
    });
  }

  return boxes;
}
