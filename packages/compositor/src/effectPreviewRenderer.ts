import { clamp, easeInOutCubic, easeOutExpo, lerp, type DocumentaryEffect } from '@motionforge/shared';
import {
  cinemaAssets,
  draw3DCrowdSilhouettes,
  drawArchivalNewspaperScan,
  drawEvidenceCorkboard,
  drawParticleDispersalNumber,
  drawPhotoCover,
  drawPocketWatchToGlobeMatchCut,
  drawPortraitPullQuote,
  drawRealSatelliteMap,
} from './cinemaAssets.js';
import { drawCaptionKitCard } from './captionKitRenderer.js';

/**
 * Cinema-Grade Live Moving Preview Renderer for all 188 Documentary Effects.
 * Every card renders real archival photography, real NASA Blue Marble + 1:50m Natural Earth GeoJSON,
 * real broadsheet print, real particle physics, or real editorial typography — never toy boxes.
 */
export function drawEffectPreview(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  effect: DocumentaryEffect,
  t: number
) {
  cinemaAssets.ensureLoaded();
  const s = Math.min(w / 480, h / 270);
  const loop = (t % 3.8) / 3.8;
  const p = easeOutExpo(clamp(loop / 0.65, 0, 1));
  const id = effect.id;

  ctx.save();
  ctx.fillStyle = '#141518';
  ctx.fillRect(0, 0, w, h);

  // Route specific signature effects for authentic documentary variety across all 188 cards!
  if (id === 'TRN-02') {
    // J-cut and L-cut: Real steel bridge archival plate + clean NLE Picture / Sound overlap bars!
    const showB = loop > 0.48;
    drawPhotoCover(ctx, cinemaAssets.images.get(showB ? 'bridge' : 'crowd'), 0, 0, w, h * 0.68, {
      filter: showB ? 'contrast(108%)' : 'grayscale(100%) contrast(115%)',
      zoom: 1.06,
    });
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.font = `700 ${Math.round(10 * s)}px "Inter", sans-serif`;
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('Picture', 12 * s, h * 0.78);
    ctx.fillText('Sound', 12 * s, h * 0.92);
    // Picture cut at 50%
    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(62 * s, h * 0.72, (w - 80 * s) * 0.48, 12 * s);
    ctx.fillStyle = '#60A5FA';
    ctx.fillRect(62 * s + (w - 80 * s) * 0.5, h * 0.72, (w - 80 * s) * 0.48, 12 * s);
    // J-cut audio arriving early at 30%!
    ctx.fillStyle = '#10B981';
    ctx.fillRect(62 * s, h * 0.86, (w - 80 * s) * 0.28, 12 * s);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(62 * s + (w - 80 * s) * 0.3, h * 0.86, (w - 80 * s) * 0.68, 12 * s);
    // Playhead
    const px = 62 * s + (w - 80 * s) * loop;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px, h * 0.69, 2, h * 0.3);
    ctx.restore();
    return;
  }

  if (id === 'TRN-03' || effect.previewKind === 'match-cut') {
    drawPocketWatchToGlobeMatchCut(ctx, w, h, t);
    ctx.restore();
    return;
  }

  if (id === 'MGR-05') {
    // Clean SWIFT Bank Payment Recreation ("One letter saved $20 million")
    ctx.fillStyle = '#E8E6E1';
    ctx.fillRect(0, 0, w, h);
    const cw = w * 0.82;
    const ch = h * 0.76;
    const cx = (w - cw) / 2;
    const cy = (h - ch) / 2 - 6 * s;
    ctx.shadowColor = 'rgba(0,0,0,0.16)';
    ctx.shadowBlur = 16 * s;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 8 * s);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#18181B';
    ctx.font = `700 ${Math.round(13 * s)}px "Inter", sans-serif`;
    ctx.fillText('Payment order', cx + 18 * s, cy + 26 * s);
    const rows = [
      ['From', 'Bangladesh Bank, New York account'],
      ['Amount', '$20,000,000'],
      ['To', 'Shalika Fandation'],
    ];
    rows.forEach(([k, v], i) => {
      const ry = cy + (54 + i * 28) * s;
      ctx.fillStyle = '#71717A';
      ctx.font = `500 ${Math.round(10.5 * s)}px "Inter", sans-serif`;
      ctx.fillText(k, cx + 18 * s, ry);
      ctx.fillStyle = '#18181B';
      ctx.font = `600 ${Math.round(11 * s)}px "Inter", sans-serif`;
      ctx.fillText(v, cx + 82 * s, ry);
    });
    // Red spell-error underline box around "Fandation"
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 1.6 * s;
    ctx.strokeRect(cx + 124 * s, cy + 98 * s, 64 * s * p, 16 * s);
    ctx.fillStyle = '#FEF2F2';
    ctx.fillRect(cx + 18 * s, cy + ch - 32 * s, 110 * s, 18 * s);
    ctx.fillStyle = '#DC2626';
    ctx.font = `700 ${Math.round(9.5 * s)}px "Inter", sans-serif`;
    ctx.fillText('Stopped for a query', cx + 24 * s, cy + ch - 20 * s);
    ctx.restore();
    return;
  }

  if (id === 'MGR-08') {
    drawParticleDispersalNumber(ctx, w, h, { text: '565', subtitle: 'princely states', progress: loop });
    ctx.restore();
    return;
  }

  if (id === 'MGR-09') {
    drawEvidenceCorkboard(ctx, w, h, t, 'network');
    ctx.restore();
    return;
  }

  if (id === 'MGR-10') {
    drawEvidenceCorkboard(ctx, w, h, t, 'board');
    ctx.restore();
    return;
  }

  if (id === 'TYP-07') {
    // Restrained documentary lower-third over archival monochrome portrait ("Cyril Radcliffe")
    drawPhotoCover(ctx, cinemaAssets.images.get('portrait'), 0, 0, w, h, {
      filter: 'grayscale(90%) contrast(115%) brightness(88%)',
      zoom: 1.05,
    });
    const vg = ctx.createLinearGradient(0, h * 0.55, 0, h);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.78)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);

    const lx = 22 * s;
    const ly = h - 48 * s;
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(lx, ly, 3 * s, 32 * s * p);
    ctx.globalAlpha = p;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(16 * s)}px "Inter", sans-serif`;
    ctx.fillText('Cyril Radcliffe', lx + 11 * s, ly + 13 * s);
    ctx.fillStyle = '#D4D4D8';
    ctx.font = `500 ${Math.round(10 * s)}px "Inter", sans-serif`;
    ctx.fillText('Chairman of the Boundary Commissions, 1947', lx + 11 * s, ly + 28 * s);
    ctx.restore();
    return;
  }

  if (id === 'ARC-03') {
    // Colourisation reveal: B&W archival bridge wiping smoothly left-to-right into rich colour!
    drawPhotoCover(ctx, cinemaAssets.images.get('bridge'), 0, 0, w, h, {
      filter: 'grayscale(100%) contrast(115%)',
      zoom: 1.04,
    });
    const wipeW = w * easeInOutCubic(clamp(loop * 1.25, 0, 1));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, wipeW, h);
    ctx.clip();
    drawPhotoCover(ctx, cinemaAssets.images.get('bridge'), 0, 0, w, h, {
      filter: 'saturate(135%) contrast(108%)',
      zoom: 1.04,
    });
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(wipeW - 1, 0, 2, h);
    ctx.restore();
    return;
  }

  if (id === 'ARC-07' || id === 'ARC-08' || id === 'ARC-09') {
    // Framed archival photographs resting on warm textured paper / pillarbox fill
    if (id === 'ARC-09') {
      // Pillarbox fill: blurred 16:9 flanks + crisp 4:3 center historical plate
      drawPhotoCover(ctx, cinemaAssets.images.get('crowd'), 0, 0, w, h, {
        filter: 'blur(12px) brightness(55%) grayscale(80%)',
        zoom: 1.25,
      });
      const cw = h * (4 / 3);
      drawPhotoCover(ctx, cinemaAssets.images.get('crowd'), (w - cw) / 2, 0, cw, h, {
        filter: 'grayscale(100%) sepia(15%) contrast(118%)',
      });
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.strokeRect((w - cw) / 2, 0, cw, h);
    } else {
      ctx.fillStyle = id === 'ARC-07' ? '#A89B84' : '#232428';
      ctx.fillRect(0, 0, w, h);
      const count = id === 'ARC-07' ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const fw = count === 3 ? w * 0.25 : w * 0.56;
        const fh = count === 3 ? h * 0.54 : h * 0.64;
        const fx = count === 3 ? w * (0.1 + i * 0.275) : (w - fw) / 2;
        const fy = (h - fh) / 2;
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 14 * s;
        ctx.fillStyle = '#F7F4EC';
        ctx.fillRect(fx, fy, fw, fh);
        ctx.shadowBlur = 0;
        const imgs = ['portrait', 'crowd', 'bridge'];
        drawPhotoCover(ctx, cinemaAssets.images.get(imgs[i % 3]), fx + 5 * s, fy + 5 * s, fw - 10 * s, fh - 10 * s, {
          filter: 'grayscale(100%) sepia(20%) contrast(115%)',
        });
      }
    }
    ctx.restore();
    return;
  }

  // Category & PreviewKind rich documentary routing
  if (effect.category === 'maps' || effect.previewKind === 'map-route' || effect.previewKind === 'map-3d-pin') {
    const idx = parseInt(id.split('-')[1] || '1', 10);
    if (idx === 2) {
      // Hannibal 218 BC 2.5D tilted Mediterranean relief map!
      drawRealSatelliteMap(ctx, w, h, {
        bbox: [-6, 35, 19, 47.5],
        tilted: true,
        route: { from: [-0.9, 37.6], to: [11.2, 44.5], fromLabel: 'Iberia', toLabel: 'Italia', distLabel: 'Hannibal, 218 BC' },
        progress: p,
      });
    } else if (idx === 3) {
      // South/East Asia maritime + overland trade route!
      drawRealSatelliteMap(ctx, w, h, {
        bbox: [76, 5, 124, 34],
        route: { from: [88.36, 22.57], to: [121.47, 31.23], fromLabel: 'Calcutta', toLabel: 'Shanghai', distLabel: '3,420 km' },
        progress: p,
      });
    } else if (idx === 4) {
      // Vietnam glowing territory border draw & crimson flood!
      drawRealSatelliteMap(ctx, w, h, {
        bbox: [97, 7.5, 115, 24],
        highlightIso: 'VNM',
        highlightColor: '#EF4444',
        progress: p,
      });
    } else if (idx === 5) {
      // Africa 1980 spreading control!
      drawRealSatelliteMap(ctx, w, h, {
        bbox: [-20, -35, 53, 38],
        highlightIso: 'ETH',
        highlightColor: '#F59E0B',
        yearLabel: String(1960 + Math.round(28 * p)),
        progress: p,
      });
    } else {
      // Default signature: 2.5D tilted Bengal Delta & Himalayas with glossy 3D red pushpin on Dhaka!
      drawRealSatelliteMap(ctx, w, h, {
        bbox: [84.5, 20.0, 94.8, 27.8],
        highlightIso: 'BGD',
        highlightColor: '#34D399',
        tilted: effect.previewKind === 'map-3d-pin',
        pin: { coord: [90.41, 23.81], label: 'Dhaka' },
        route: idx % 2 === 1 ? { from: [88.36, 22.57], to: [90.41, 23.81], fromLabel: 'Hooghly' } : undefined,
        progress: p,
      });
    }
    ctx.restore();
    return;
  }

  switch (effect.previewKind) {
    case 'evidence-circle': {
      drawEvidenceCorkboard(ctx, w, h, t, 'scribble');
      break;
    }

    case 'newspaper-zoom': {
      drawArchivalNewspaperScan(ctx, w, h, {
        masthead: 'THE RIVER GAZETTE',
        headline: 'HARDINGE BRIDGE OPENED',
        mode: id === 'ARC-06' ? 'memo' : 'newspaper',
        progress: p,
      });
      break;
    }

    case 'highlighter-quote': {
      drawPortraitPullQuote(ctx, w, h, { progress: p });
      break;
    }

    case 'headline-match': {
      const kits = ['first-press-1778', 'manuscript-puthi', 'masthead-verdict', 'blackboard-chalk', 'nawab-gold'];
      const kitIdx = parseInt(id.split('-')[1] || '1', 10) % kits.length;
      drawCaptionKitCard(ctx, w, h, {
        kitId: kits[kitIdx],
        lang: kitIdx === 2 ? 'bn' : 'en',
        progress: p,
        timeSec: t,
      });
      break;
    }

    case 'isotype-grid': {
      if (id === 'INF-12') {
        draw3DCrowdSilhouettes(ctx, w, h, { countLabel: '1,400', subtitle: 'DOCUMENTED CASES', progress: p });
      } else {
        // Vox-style clean 10x10 human/dot unit proportion grid ("71% of the Earth's surface")
        ctx.fillStyle = '#18222D';
        ctx.fillRect(0, 0, w, h);
        const cols = 10;
        const rows = 10;
        const cell = Math.min(w * 0.5, h * 0.78) / 10;
        const sx = w * 0.09;
        const sy = (h - rows * cell) / 2 + cell * 0.5;
        const filled = Math.round(71 * p);
        for (let i = 0; i < 100; i++) {
          const r = Math.floor(i / cols);
          const c = i % cols;
          ctx.fillStyle = i < filled ? '#38BDF8' : 'rgba(148, 163, 184, 0.22)';
          ctx.beginPath();
          ctx.arc(sx + c * cell, sy + r * cell, cell * 0.33, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#38BDF8';
        ctx.font = `700 ${Math.round(38 * s)}px "Inter", sans-serif`;
        ctx.fillText(`${filled}%`, w * 0.62, h * 0.48);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `500 ${Math.round(11 * s)}px "Inter", sans-serif`;
        ctx.fillText('of total recorded share', w * 0.62, h * 0.6);
      }
      break;
    }

    case 'bar-race': {
      ctx.fillStyle = '#161920';
      ctx.fillRect(0, 0, w, h);
      const rows = [
        { name: 'Bengal Delta', val: 0.88, col: '#F59E0B' },
        { name: 'Upper Ganges', val: 0.67, col: '#38BDF8' },
        { name: 'Assam Valley', val: 0.51, col: '#34D399' },
        { name: 'Maritime Port', val: 0.36, col: '#94A3B8' },
      ];
      rows.forEach((r, i) => {
        const y = h * (0.18 + i * 0.19);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `600 ${Math.round(11 * s)}px "Inter", sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText(r.name, w * 0.28, y + 11 * s);
        const bw = w * 0.54 * r.val * p;
        ctx.fillStyle = r.col;
        ctx.beginPath();
        ctx.roundRect(w * 0.31, y, Math.max(3, bw), 14 * s, 3 * s);
        ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = `700 ${Math.round(24 * s)}px "Inter", sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(String(1950 + Math.round(46 * p)), w - 18 * s, h - 18 * s);
      break;
    }

    case 'process-flow': {
      // Clean dark editorial cause-to-effect process diagram (MGR-03: Dirty cash -> Casino chips -> Clean cheque -> Property)
      ctx.fillStyle = '#171A21';
      ctx.fillRect(0, 0, w, h);
      const steps = ['Dirty cash', 'Casino chips', 'Clean cheque', 'Property'];
      const cols = ['#EF4444', '#F59E0B', '#38BDF8', '#34D399'];
      steps.forEach((st, idx) => {
        const nx = w * (0.14 + idx * 0.24);
        const ny = h * 0.46;
        const vis = clamp(p * 1.5 - idx * 0.25, 0, 1);
        ctx.globalAlpha = vis;
        ctx.fillStyle = cols[idx];
        ctx.beginPath();
        ctx.arc(nx, ny, 7 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E2E8F0';
        ctx.font = `600 ${Math.round(10.5 * s)}px "Inter", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(st, nx, ny + 22 * s);
        if (idx < 3) {
          ctx.strokeStyle = 'rgba(226,232,240,0.45)';
          ctx.lineWidth = 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(nx + 11 * s, ny);
          ctx.lineTo(nx + w * 0.24 - 11 * s, ny);
          ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
      break;
    }

    case 'big-counter': {
      // Hero count-up directly over real golden river bridge aerial photography (TYP-10: 1,303)!
      drawPhotoCover(ctx, cinemaAssets.images.get('bridge'), 0, 0, w, h, {
        zoom: 1.04 + 0.05 * p,
        filter: 'brightness(78%) contrast(112%)',
      });
      const val = Math.round(1303 * p).toLocaleString();
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 18 * s;
      ctx.font = `700 ${Math.round(62 * s)}px "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(val, w / 2, h * 0.48);
      ctx.font = `600 ${Math.round(12 * s)}px "Inter", sans-serif`;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText('metres across the main span', w / 2, h * 0.68);
      break;
    }

    case 'strike-fix': {
      // Minimalist black editorial myth strike-through (TYP-11)
      ctx.fillStyle = '#121316';
      ctx.fillRect(0, 0, w, h);
      const claim = 'You can see the Great Wall from the Moon.';
      ctx.font = `600 ${Math.round(15 * s)}px "Inter", sans-serif`;
      ctx.fillStyle = '#E4E4E7';
      ctx.textAlign = 'center';
      ctx.fillText(claim, w / 2, h * 0.46);
      const tw = ctx.measureText(claim).width;
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.8 * s;
      ctx.beginPath();
      ctx.moveTo(w / 2 - tw / 2, h * 0.44);
      ctx.lineTo(w / 2 - tw / 2 + tw * p, h * 0.44);
      ctx.stroke();
      if (p > 0.55) {
        ctx.globalAlpha = (p - 0.55) / 0.45;
        ctx.fillStyle = '#A1A1AA';
        ctx.font = `500 ${Math.round(12 * s)}px "Inter", sans-serif`;
        ctx.fillText('Too narrow to resolve with the unaided eye.', w / 2, h * 0.64);
      }
      break;
    }

    case 'whip-pan': {
      // Real photographic whip-pan across two cinema stills with motion-blur streak!
      const u = easeInOutCubic(clamp((loop - 0.25) / 0.35, 0, 1));
      const offset = -u * w;
      drawPhotoCover(ctx, cinemaAssets.images.get('bridge'), offset, 0, w, h);
      drawPhotoCover(ctx, cinemaAssets.images.get('city'), offset + w, 0, w, h);
      if (u > 0.05 && u < 0.95) {
        ctx.fillStyle = 'rgba(255, 220, 160, 0.22)';
        for (let y = 0; y < h; y += 18 * s) {
          ctx.fillRect(0, y, w, 4 * s);
        }
      }
      break;
    }

    case 'light-leak': {
      const showB = loop > 0.45;
      drawPhotoCover(ctx, cinemaAssets.images.get(showB ? 'city' : 'bridge'), 0, 0, w, h, { zoom: 1.06 });
      const flash = Math.exp(-Math.pow((loop - 0.45) * 9, 2));
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const lg = ctx.createRadialGradient(w * 0.2, h * 0.3, 10, w * 0.4, h * 0.5, w * 0.85);
      lg.addColorStop(0, `rgba(255, 165, 50, ${flash * 0.95})`);
      lg.addColorStop(0.5, `rgba(255, 85, 20, ${flash * 0.65})`);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'dolly-parallax': {
      drawPhotoCover(ctx, cinemaAssets.images.get('bridge'), 0, 0, w, h, {
        zoom: 1.02 + 0.18 * loop,
        panX: (loop - 0.5) * 0.04,
      });
      break;
    }

    case 'stamp-ledger': {
      drawPhotoCover(ctx, cinemaAssets.images.get('desk'), 0, 0, w, h, {
        filter: 'brightness(65%) contrast(110%)',
      });
      // Open stitched archival ledger book on desk
      const bw = w * 0.64;
      const bh = h * 0.56;
      ctx.save();
      ctx.translate(w / 2, h * 0.54);
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 18 * s;
      ctx.fillStyle = '#F3EFE4';
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.moveTo(0, -bh / 2);
      ctx.lineTo(0, bh / 2);
      ctx.stroke();

      // Crimson ink stamp slam on right page
      const slam = lerp(2.1, 1.0, p);
      ctx.translate(bw * 0.24, 0);
      ctx.rotate(-0.14);
      ctx.scale(slam, slam);
      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = 2.6 * s;
      ctx.strokeRect(-42 * s, -17 * s, 84 * s, 34 * s);
      ctx.fillStyle = '#B91C1C';
      ctx.font = `400 ${Math.round(18 * s)}px "Anton", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('APPROVED', 0, 1 * s);
      ctx.restore();
      break;
    }

    case 'hud-target': {
      // Tactical aerial reconnaissance plate + subtle restrained targeting reticle (MGR-06)
      drawPhotoCover(ctx, cinemaAssets.images.get('aerial'), 0, 0, w, h, {
        zoom: 1.05 + 0.06 * loop,
        filter: 'contrast(112%) saturate(85%)',
      });
      const cx = w * 0.54;
      const cy = h * 0.52;
      const rr = 28 * s;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.4 * s;
      // Corner brackets only (used sparingly like real satellite docs!)
      const b = 9 * s;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(cx + sx * rr, cy + sy * (rr - b));
        ctx.lineTo(cx + sx * rr, cy + sy * rr);
        ctx.lineTo(cx + sx * (rr - b), cy + sy * rr);
        ctx.stroke();
      }
      ctx.fillStyle = '#FACC15';
      ctx.font = `700 ${Math.round(10 * s)}px "JetBrainsMono", monospace`;
      ctx.fillText('37°14′N 115°48′W', cx + rr + 8 * s, cy - rr + 8 * s);
      break;
    }

    case 'split-screen': {
      drawPhotoCover(ctx, cinemaAssets.images.get('noir'), 0, 0, w / 2, h, { filter: 'grayscale(100%)' });
      drawPhotoCover(ctx, cinemaAssets.images.get('city'), w / 2, 0, w / 2, h);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(w / 2 - 1, 0, 2, h);
      break;
    }

    case 'grade-swatch': {
      const filters: Record<string, string> = {
        'GRD-01': 'contrast(115%) saturate(135%) sepia(18%)',
        'GRD-02': 'contrast(125%) saturate(120%)',
        'GRD-03': 'sepia(45%) contrast(122%) brightness(88%)',
        'GRD-04': 'hue-rotate(75deg) saturate(130%) contrast(115%)',
        'GRD-05': 'saturate(95%) contrast(105%)',
        'GRD-06': 'hue-rotate(155deg) saturate(145%) contrast(120%)',
        'GRD-07': 'sepia(85%) contrast(110%)',
        'GRD-08': 'saturate(35%) contrast(140%)',
      };
      drawPhotoCover(ctx, cinemaAssets.images.get('bridge'), 0, 0, w, h, {
        filter: filters[id] || 'contrast(115%) saturate(125%)',
      });
      break;
    }

    case 'sound-wave': {
      drawPhotoCover(ctx, cinemaAssets.images.get('noir'), 0, 0, w, h, {
        filter: 'brightness(42%) blur(2px)',
      });
      // Multi-band documentary audio waveform + dB spectrum
      const bars = 40;
      const bw = (w * 0.76) / bars;
      const sx = w * 0.12;
      for (let i = 0; i < bars; i++) {
        const u = i / bars;
        const env = Math.sin(u * Math.PI);
        const amp = (0.25 + 0.75 * Math.abs(Math.sin(i * 0.45 + t * 7.5))) * env;
        const bh = h * 0.48 * amp;
        ctx.fillStyle = i % 3 === 0 ? '#F59E0B' : '#38BDF8';
        ctx.fillRect(sx + i * bw, h / 2 - bh / 2, bw * 0.65, bh);
      }
      break;
    }
  }

  ctx.restore();
}
