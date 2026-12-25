import { clamp, easeInOutCubic, easeOutExpo, lerp, seededRng } from '@motionforge/shared';

export interface GeoCountry {
  iso: string;
  name: string;
  type: 'Polygon' | 'MultiPolygon';
  coordinates: any;
}

class CinemaAssetStore {
  loaded = false;
  loading: Promise<void> | null = null;
  images = new Map<string, HTMLImageElement>();
  countries: GeoCountry[] = [];
  private listeners = new Set<() => void>();

  onReady(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  ensureLoaded(): Promise<void> {
    if (typeof window === 'undefined') return Promise.resolve();
    if (this.loaded) return Promise.resolve();
    if (this.loading) return this.loading;

    const imgKeys: Record<string, string> = {
      earth: '/assets/demo/earth_relief.jpg',
      topo: '/assets/demo/earth_topology.png',
      bridge: '/assets/demo/bridge_truss.jpg',
      portrait: '/assets/demo/portrait_archival.jpg',
      desk: '/assets/demo/study_desk.jpg',
      crowd: '/assets/demo/archival_crowd.jpg',
      aerial: '/assets/demo/aerial.jpg',
      noir: '/assets/demo/noir_room.jpg',
      city: '/assets/demo/golden_city.jpg',
      hangar: '/assets/demo/hangar_dawn.jpg',
      vault: '/assets/demo/archive_vault.jpg',
    };

    this.loading = (async () => {
      await Promise.all([
        ...Object.entries(imgKeys).map(
          ([key, url]) =>
            new Promise<void>((resolve) => {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => {
                this.images.set(key, img);
                resolve();
              };
              img.onerror = () => resolve();
              img.src = url;
            })
        ),
        fetch('/assets/demo/countries_50m_compact.json')
          .then((r) => (r.ok ? r.json() : { countries: [] }))
          .then((d) => {
            this.countries = d.countries || [];
          })
          .catch(() => {}),
      ]);
      this.loaded = true;
      this.listeners.forEach((fn) => fn());
    })();

    return this.loading;
  }
}

export const cinemaAssets = new CinemaAssetStore();

/** Draw an image cropped to cover (dx, dy, dw, dh) with optional grayscale / sepia tone */
export function drawPhotoCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  opts: { zoom?: number; panX?: number; panY?: number; filter?: string } = {}
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  if (!img || !img.naturalWidth) {
    const g = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
    g.addColorStop(0, '#232730');
    g.addColorStop(1, '#12141a');
    ctx.fillStyle = g;
    ctx.fillRect(dx, dy, dw, dh);
    ctx.restore();
    return;
  }

  if (opts.filter) ctx.filter = opts.filter;
  const zoom = opts.zoom ?? 1;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const scale = Math.max(dw / iw, dh / ih) * zoom;
  const rw = iw * scale;
  const rh = ih * scale;
  const ox = dx + (dw - rw) / 2 + (opts.panX ?? 0) * dw;
  const oy = dy + (dh - rh) / 2 + (opts.panY ?? 0) * dh;
  ctx.drawImage(img, ox, oy, rw, rh);
  ctx.filter = 'none';
  ctx.restore();
}

/**
 * 1. REAL NASA SATELLITE TOPO+BATHY + 1:50m NATURAL EARTH GEOJSON MAP ENGINE
 * Supports 2.5D tilted perspective projection, animated border trace, territory tint,
 * parabolic flight/march route spline, and photorealistic 3D spherical red pushpin.
 */
export function drawRealSatelliteMap(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: {
    bbox?: [number, number, number, number]; // [minLon, minLat, maxLon, maxLat]
    highlightIso?: string;
    highlightColor?: string;
    tilted?: boolean;
    zoom?: number;
    route?: { from: [number, number]; to: [number, number]; fromLabel?: string; toLabel?: string; distLabel?: string };
    pin?: { coord: [number, number]; label?: string };
    yearLabel?: string;
    progress?: number;
    t?: number;
  } = {}
) {
  cinemaAssets.ensureLoaded();
  const [minLon, minLat, maxLon, maxLat] = opts.bbox ?? [84.5, 19.5, 95.5, 27.5]; // Bengal & Himalayas default
  const prog = clamp(opts.progress ?? 1, 0, 1);
  const ease = easeOutExpo(prog);
  const zoom = (opts.zoom ?? 1) * (1 + 0.06 * ease);

  // Offscreen flat cartographic canvas (projected cleanly before optional 2.5D perspective tilt)
  const mw = Math.max(320, Math.round(w));
  const mh = Math.max(180, Math.round(h));
  const off = document.createElement('canvas');
  off.width = mw;
  off.height = mh;
  const mctx = off.getContext('2d')!;

  const projectLonLat = (lon: number, lat: number): [number, number] => {
    const ux = (lon - minLon) / (maxLon - minLon);
    const uy = 1 - (lat - minLat) / (maxLat - minLat);
    return [ux * mw, uy * mh];
  };

  // Draw real NASA Blue Marble equirectangular relief crop
  const earth = cinemaAssets.images.get('earth');
  const topo = cinemaAssets.images.get('topo');
  if (earth && earth.naturalWidth) {
    const ew = earth.naturalWidth;
    const eh = earth.naturalHeight;
    const sx = ((minLon + 180) / 360) * ew;
    const sy = ((90 - maxLat) / 180) * eh;
    const sw = ((maxLon - minLon) / 360) * ew;
    const sh = ((maxLat - minLat) / 180) * eh;
    mctx.drawImage(earth, sx, sy, sw, sh, 0, 0, mw, mh);

    // Layer subtle SRTM elevation bump contrast for crisp mountain shadows
    if (topo && topo.naturalWidth) {
      mctx.save();
      mctx.globalCompositeOperation = 'overlay';
      mctx.globalAlpha = 0.48;
      const tw = topo.naturalWidth;
      const th = topo.naturalHeight;
      mctx.drawImage(
        topo,
        ((minLon + 180) / 360) * tw,
        ((90 - maxLat) / 180) * th,
        ((maxLon - minLon) / 360) * tw,
        ((maxLat - minLat) / 180) * th,
        0,
        0,
        mw,
        mh
      );
      mctx.restore();
    }
  } else {
    const og = mctx.createLinearGradient(0, 0, 0, mh);
    og.addColorStop(0, '#0E2A47');
    og.addColorStop(1, '#081A2E');
    mctx.fillStyle = og;
    mctx.fillRect(0, 0, mw, mh);
  }

  // Draw subtle country boundaries & highlighted territory from 1:50m Natural Earth GeoJSON
  const traceRings = (rings: number[][][], close = true) => {
    for (const ring of rings) {
      if (!ring.length) continue;
      ring.forEach(([lon, lat], idx) => {
        const [px, py] = projectLonLat(lon, lat);
        if (idx === 0) mctx.moveTo(px, py);
        else mctx.lineTo(px, py);
      });
      if (close) mctx.closePath();
    }
  };

  for (const c of cinemaAssets.countries) {
    const isHi = opts.highlightIso && c.iso === opts.highlightIso;
    mctx.save();
    mctx.beginPath();
    if (c.type === 'Polygon') {
      traceRings(c.coordinates);
    } else if (c.type === 'MultiPolygon') {
      for (const poly of c.coordinates) traceRings(poly);
    }

    if (isHi) {
      const col = opts.highlightColor ?? '#EF4444';
      mctx.fillStyle =
        col === '#34D399'
          ? `rgba(52, 211, 153, ${0.32 * ease})`
          : col === '#F59E0B'
          ? `rgba(245, 158, 11, ${0.32 * ease})`
          : `rgba(239, 68, 68, ${0.34 * ease})`;
      mctx.fill();
      mctx.shadowColor = col;
      mctx.shadowBlur = 10 * (mw / 640);
      mctx.strokeStyle = '#FFFFFF';
      mctx.lineWidth = Math.max(1.6, 2.4 * (mw / 640));
      mctx.stroke();
    } else {
      mctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      mctx.lineWidth = Math.max(0.7, 1.0 * (mw / 640));
      mctx.stroke();
    }
    mctx.restore();
  }

  // Composite onto target canvas (either flat zoom or genuine 2.5D perspective strip projection!)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();

  const s = Math.min(w / 640, h / 360);

  if (opts.tilted) {
    // Deep atmospheric horizon sky
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#09131F');
    sky.addColorStop(0.25, '#12263A');
    sky.addColorStop(1, '#081018');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // True scanline trapezoidal 3D ground plane projection!
    const strips = 72;
    const topY = h * 0.08;
    const botY = h * 1.02;
    for (let i = 0; i < strips; i++) {
      const v0 = i / strips;
      const v1 = (i + 1.4) / strips;
      // Perspective foreshortening: closer rows expand wider & taller
      const p0 = Math.pow(v0, 1.28);
      const p1 = Math.pow(v1, 1.28);
      const y0 = lerp(topY, botY, p0);
      const y1 = lerp(topY, botY, p1);
      const spread = lerp(0.76, 1.26, p0) * zoom;
      const dw = w * spread;
      const dx = (w - dw) / 2;
      const sy = v0 * mh;
      const sh = Math.max(1, (v1 - v0) * mh);
      ctx.drawImage(off, 0, sy, mw, sh, dx, y0, dw, Math.max(1.5, y1 - y0));
    }

    // Horizon atmospheric mist fade
    const mist = ctx.createLinearGradient(0, 0, 0, h * 0.32);
    mist.addColorStop(0, 'rgba(11, 22, 36, 0.82)');
    mist.addColorStop(1, 'rgba(11, 22, 36, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, w, h * 0.32);
  } else {
    const dw = w * zoom;
    const dh = h * zoom;
    ctx.drawImage(off, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  // Helper to project lon/lat into final screen space (accounting for tilt!)
  const toScreen = (lon: number, lat: number): [number, number] => {
    const ux = (lon - minLon) / (maxLon - minLon);
    const uy = clamp(1 - (lat - minLat) / (maxLat - minLat), 0, 1);
    if (opts.tilted) {
      const p = Math.pow(uy, 1.28);
      const sy = lerp(h * 0.08, h * 1.02, p);
      const spread = lerp(0.76, 1.26, p) * zoom;
      const dw = w * spread;
      const sx = (w - dw) / 2 + ux * dw;
      return [sx, sy];
    }
    const dw = w * zoom;
    const dh = h * zoom;
    return [(w - dw) / 2 + ux * dw, (h - dh) / 2 + uy * dh];
  };

  // Animated curved route arc + distance pill
  if (opts.route) {
    const [x1, y1] = toScreen(opts.route.from[0], opts.route.from[1]);
    const [x2, y2] = toScreen(opts.route.to[0], opts.route.to[1]);
    const cx = (x1 + x2) / 2;
    const cy = Math.min(y1, y2) - Math.hypot(x2 - x1, y2 - y1) * 0.24;

    // Ground shadow under arc
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 4 * s);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 4 * s, lerp(x1, x2, ease), lerp(y1, y2, ease) + 4 * s);
    ctx.stroke();

    // Glowing parabolic route spline sampled up to `ease`
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.8 * s;
    ctx.beginPath();
    const steps = 32;
    let tipX = x1;
    let tipY = y1;
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * ease;
      const px = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * cx + u * u * x2;
      const py = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * cy + u * u * y2;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      tipX = px;
      tipY = py;
    }
    ctx.stroke();

    // Origin & leading head dots
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(x1, y1, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 10 * s;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Clean cartographic labels
    ctx.font = `700 ${Math.max(10, Math.round(13 * s))}px "Inter", sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 6 * s;
    if (opts.route.fromLabel) ctx.fillText(opts.route.fromLabel, x1 + 8 * s, y1 + 4 * s);
    if (opts.route.toLabel && ease > 0.7) ctx.fillText(opts.route.toLabel, x2 + 8 * s, y2 + 4 * s);
    if (opts.route.distLabel && ease > 0.4) {
      ctx.fillStyle = '#FACC15';
      ctx.font = `700 ${Math.max(10, Math.round(12 * s))}px "JetBrainsMono", monospace`;
      ctx.fillText(opts.route.distLabel, cx, cy - 4 * s);
    }
    ctx.shadowBlur = 0;
  }

  // Photorealistic 3D glossy red pushpin (just like Tahmid's 1.21.17 AM Delhi/Bangladesh map!)
  if (opts.pin) {
    const [px, py] = toScreen(opts.pin.coord[0], opts.pin.coord[1]);
    const drop = (1 - easeOutExpo(clamp(prog * 1.3, 0, 1))) * 38 * s;
    const pinHeadR = 13 * s;
    const needleH = 26 * s;

    // Glowing ground anchor point + ripple
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.ellipse(px, py, 5 * s, 2.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Angled soft ground shadow
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - 22 * s, py + 9 * s);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(px - 25 * s, py + 10 * s, 10 * s, 5 * s, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Metallic steel needle
    const ny = py - drop;
    const ng = ctx.createLinearGradient(px - 2 * s, ny - needleH, px + 2 * s, ny);
    ng.addColorStop(0, '#64748B');
    ng.addColorStop(0.5, '#F8FAFC');
    ng.addColorStop(1, '#334155');
    ctx.strokeStyle = ng;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(px, ny);
    ctx.lineTo(px, ny - needleH);
    ctx.stroke();

    // Glossy 3D crimson sphere head
    const headY = ny - needleH - pinHeadR * 0.65;
    const rg = ctx.createRadialGradient(
      px - pinHeadR * 0.35,
      headY - pinHeadR * 0.35,
      pinHeadR * 0.1,
      px,
      headY,
      pinHeadR
    );
    rg.addColorStop(0, '#FCA5A5');
    rg.addColorStop(0.28, '#EF4444');
    rg.addColorStop(0.78, '#991B1B');
    rg.addColorStop(1, '#450A0A');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(px, headY, pinHeadR, 0, Math.PI * 2);
    ctx.fill();

    if (opts.pin.label) {
      ctx.font = `700 ${Math.max(12, Math.round(18 * s))}px "NotoSansBengali", "Inter", sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,0.92)';
      ctx.shadowBlur = 10 * s;
      ctx.textAlign = 'left';
      ctx.fillText(opts.pin.label, px + 16 * s, py + 18 * s);
      ctx.shadowBlur = 0;
    }
  }

  // Optional corner epoch year readout (1980 / 2024)
  if (opts.yearLabel) {
    ctx.font = `700 ${Math.max(16, Math.round(28 * s))}px "Inter", sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 8 * s;
    ctx.textAlign = 'left';
    ctx.fillText(opts.yearLabel, 18 * s, h - 18 * s);
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}

/**
 * 2. REAL WRINKLED BROADSHEET NEWSPAPER / SCANNED DOCUMENT WITH MULTIPLY HIGHLIGHTER
 */
export function drawArchivalNewspaperScan(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: {
    masthead?: string;
    headline?: string;
    highlightPhrase?: string;
    mode?: 'newspaper' | 'memo';
    progress?: number;
  } = {}
) {
  cinemaAssets.ensureLoaded();
  const s = Math.min(w / 640, h / 360);
  const prog = clamp(opts.progress ?? 1, 0, 1);
  const zoom = 1 + 0.14 * easeInOutCubic(prog);

  ctx.save();
  // Dark wooden archival table backdrop
  ctx.fillStyle = '#191715';
  ctx.fillRect(0, 0, w, h);

  ctx.translate(w / 2, h / 2);
  ctx.scale(zoom, zoom);
  ctx.rotate(-0.022);

  const pw = w * 0.78;
  const ph = h * 0.86;
  const px = -pw / 2;
  const py = -ph / 2;

  // Soft realistic drop shadow on desk
  ctx.shadowColor = 'rgba(0,0,0,0.72)';
  ctx.shadowBlur = 26 * s;
  ctx.shadowOffsetY = 10 * s;
  const pg = ctx.createLinearGradient(px, py, px + pw, py + ph);
  pg.addColorStop(0, '#EAE4D3');
  pg.addColorStop(0.52, '#DFD8C5');
  pg.addColorStop(1, '#CFC6B0');
  ctx.fillStyle = pg;
  ctx.fillRect(px, py, pw, ph);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Subtle fold crease shadow across middle
  const crease = ctx.createLinearGradient(0, -10 * s, 0, 12 * s);
  crease.addColorStop(0, 'rgba(0,0,0,0)');
  crease.addColorStop(0.5, 'rgba(60,45,25,0.11)');
  crease.addColorStop(1, 'rgba(255,255,255,0.16)');
  ctx.fillStyle = crease;
  ctx.fillRect(px, -10 * s, pw, 22 * s);

  const pad = 24 * s;
  if (opts.mode === 'memo') {
    // Typewritten scanned intelligence memorandum with hand-brushed amber highlighter!
    ctx.fillStyle = '#292524';
    ctx.font = `700 ${Math.max(10, Math.round(13 * s))}px "SpecialElite", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(opts.masthead ?? 'CONFIDENTIAL DISPATCH — ARCHIVE COPY', px + pad, py + 32 * s);

    const lines = [
      '1. Further to the boundary survey of the eastern river basin,',
      '   records confirm the spanwithstood full monsoon flood levels.',
      `2. ${opts.headline ?? 'Directive approved under emergency treasury authority.'}`,
      '3. All original ledger schedules transferred to central vault.',
      '4. No public communiqué to be issued prior to gazette notice.',
    ];
    ctx.font = `400 ${Math.max(9, Math.round(12.5 * s))}px "SpecialElite", monospace`;
    lines.forEach((ln, idx) => {
      ctx.fillStyle = '#27241F';
      ctx.fillText(ln, px + pad, py + (68 + idx * 32) * s, pw - pad * 2);
    });

    // Organic multiply-blended yellow/orange felt-tip highlighter sweep on line 2!
    const hi = easeOutExpo(clamp((prog - 0.18) / 0.65, 0, 1));
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.beginPath();
    ctx.roundRect(px + pad + 18 * s, py + 118 * s, (pw - pad * 2.6) * hi, 22 * s, 4 * s);
    ctx.fill();
    ctx.restore();
  } else {
    // Authentic Broadsheet Newspaper (THE RIVER GAZETTE / HARDINGE BRIDGE OPENED)
    ctx.fillStyle = '#18181B';
    ctx.font = `700 ${Math.max(10, Math.round(14 * s))}px "LiberationSerifBold", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(opts.masthead ?? 'THE RIVER GAZETTE', 0, py + 26 * s);

    // Double editorial rule
    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(px + pad, py + 35 * s);
    ctx.lineTo(px + pw - pad, py + 35 * s);
    ctx.moveTo(px + pad, py + 39 * s);
    ctx.lineTo(px + pw - pad, py + 39 * s);
    ctx.stroke();

    // Bold serif headline + optional wet-ink highlighter
    const hl = opts.headline ?? 'HARDINGE BRIDGE OPENED';
    const hi = easeOutExpo(clamp((prog - 0.2) / 0.65, 0, 1));
    if (opts.highlightPhrase !== '') {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(253, 224, 71, 0.65)';
      ctx.fillRect(-pw * 0.38, py + 48 * s, pw * 0.76 * hi, 28 * s);
      ctx.restore();
    }

    ctx.fillStyle = '#141413';
    ctx.font = `700 ${Math.max(14, Math.round(25 * s))}px "LiberationSerifBold", Georgia, serif`;
    ctx.fillText(hl, 0, py + 70 * s, pw - pad * 2);

    // Embedded B&W halftone archival photograph + 3 newspaper text columns!
    const photoW = pw * 0.46;
    const photoH = ph * 0.46;
    drawPhotoCover(ctx, cinemaAssets.images.get('bridge'), -photoW / 2, py + 86 * s, photoW, photoH, {
      filter: 'grayscale(100%) sepia(22%) contrast(118%)',
    });
    ctx.strokeStyle = '#3F3F46';
    ctx.lineWidth = 1 * s;
    ctx.strokeRect(-photoW / 2, py + 86 * s, photoW, photoH);

    // Left & right simulated justified serif newspaper columns
    const rng = seededRng(1915);
    ctx.fillStyle = 'rgba(28, 25, 23, 0.55)';
    for (const colX of [px + pad, photoW / 2 + 12 * s]) {
      const colW = pw / 2 - photoW / 2 - pad - 12 * s;
      if (colW > 20) {
        for (let row = 0; row < 16; row++) {
          const lw = row % 6 === 5 ? colW * 0.62 : colW * (0.88 + rng() * 0.12);
          ctx.fillRect(colX, py + (88 + row * 9) * s, lw, 3.2 * s);
        }
      }
    }
  }

  ctx.restore();
}

/**
 * 3. MUSEUM PORTRAIT + WRINKLED PAPER PULL-QUOTE WITH MULTIPLY HIGHLIGHTER (TYP-09)
 */
export function drawPortraitPullQuote(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: {
    quote?: string;
    highlight?: string;
    source?: string;
    progress?: number;
  } = {}
) {
  cinemaAssets.ensureLoaded();
  const s = Math.min(w / 640, h / 360);
  const prog = clamp(opts.progress ?? 1, 0, 1);

  ctx.save();
  // Wrinkled warm museum cotton paper background
  const pg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.75);
  pg.addColorStop(0, '#DFDDD6');
  pg.addColorStop(1, '#C4C0B5');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal paper wrinkle shadows
  const rng = seededRng(1947);
  for (let i = 0; i < 7; i++) {
    const x1 = rng() * w;
    const y1 = rng() * h;
    const lg = ctx.createLinearGradient(x1, y1, x1 + 90 * s, y1 + 45 * s);
    lg.addColorStop(0, 'rgba(0,0,0,0)');
    lg.addColorStop(0.5, 'rgba(40,35,28,0.05)');
    lg.addColorStop(1, 'rgba(255,255,255,0.08)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, w, h);
  }

  // Left: White-bordered silver-gelatin archival portrait with soft shadow
  const frameX = w * 0.1;
  const frameY = h * 0.16;
  const frameW = w * 0.27;
  const frameH = h * 0.68;
  const border = 8 * s;

  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18 * s;
  ctx.shadowOffsetY = 6 * s;
  ctx.fillStyle = '#F5F3EC';
  ctx.fillRect(frameX, frameY, frameW, frameH);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  drawPhotoCover(
    ctx,
    cinemaAssets.images.get('portrait'),
    frameX + border,
    frameY + border,
    frameW - border * 2,
    frameH - border * 2,
    { filter: 'grayscale(100%) contrast(115%)' }
  );

  // Right: Classical serif quotation + live multiply yellow marker stroke
  const qx = w * 0.43;
  const qw = w * 0.48;
  const rawQuote =
    opts.quote ??
    'At the stroke of the midnight hour, when the world sleeps, India will awake to life and freedom.';
  const words = rawQuote.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  ctx.font = `400 ${Math.max(12, Math.round(20 * s))}px "LiberationSerifBold", Georgia, serif`;
  for (const wd of words) {
    const test = cur ? `${cur} ${wd}` : wd;
    if (ctx.measureText(test).width > qw && cur) {
      lines.push(cur);
      cur = wd;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);

  const lineH = 29 * s;
  const startY = h * 0.31;
  const hiProg = easeOutExpo(clamp((prog - 0.15) / 0.7, 0, 1));

  // Highlight last 2 decisive lines with organic multiply yellow marker!
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgba(250, 204, 21, 0.68)';
  lines.forEach((ln, idx) => {
    if (idx >= Math.max(0, lines.length - 2)) {
      const lw = ctx.measureText(ln).width;
      const localP = clamp(hiProg * 2 - (idx - Math.max(0, lines.length - 2)), 0, 1);
      ctx.beginPath();
      ctx.roundRect(qx - 4 * s, startY + idx * lineH - 16 * s, (lw + 8 * s) * localP, 23 * s, 3 * s);
      ctx.fill();
    }
  });
  ctx.restore();

  ctx.fillStyle = '#1C1917';
  ctx.textAlign = 'left';
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, qx, startY + idx * lineH);
  });

  // Quiet source citation
  ctx.fillStyle = '#57534E';
  ctx.font = `italic 700 ${Math.max(9, Math.round(12.5 * s))}px "LiberationSerifItalic", Georgia, serif`;
  ctx.fillText(opts.source ?? 'Jawaharlal Nehru, 14 August 1947', qx, startY + lines.length * lineH + 14 * s);

  ctx.restore();
}

/**
 * 4. REAL CORKBOARD EVIDENCE WEB & 12FPS HAND-DRAWN BOILING SCRIBBLE (MGR-10 / MGR-12)
 */
export function drawEvidenceCorkboard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  mode: 'board' | 'network' | 'scribble' = 'board'
) {
  cinemaAssets.ensureLoaded();
  const s = Math.min(w / 640, h / 360);
  const loop = (t % 3.6) / 3.6;
  const prog = easeOutExpo(clamp(loop / 0.7, 0, 1));

  ctx.save();
  if (mode === 'scribble') {
    // Archival B&W film plate + 12fps hand-drawn boiling yellow chalk scribble circle!
    drawPhotoCover(ctx, cinemaAssets.images.get('crowd'), 0, 0, w, h, {
      filter: 'grayscale(100%) contrast(115%) brightness(88%)',
      zoom: 1.06,
    });
    const steppedFrame = Math.floor(t * 12); // authentic 12fps hand-drawn cel boil!
    const rng = seededRng(steppedFrame * 131 + 7);
    const cx = w * 0.68;
    const cy = h * 0.52;
    const rx = 42 * s;
    const ry = 66 * s;

    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 3.6 * s;
    ctx.shadowColor = 'rgba(250, 204, 21, 0.55)';
    ctx.shadowBlur = 8 * s;
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      const maxAng = Math.PI * 2.15 * prog;
      for (let a = 0; a <= maxAng; a += 0.25) {
        const jx = (rng() - 0.5) * 4.5 * s;
        const jy = (rng() - 0.5) * 4.5 * s;
        const px = cx + Math.cos(a + pass * 0.3) * rx + jx;
        const py = cy + Math.sin(a + pass * 0.3) * ry + jy;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Warm corkboard / dark graphite background
  ctx.fillStyle = mode === 'network' ? '#17191E' : '#A98E6B';
  ctx.fillRect(0, 0, w, h);

  if (mode === 'board') {
    const rng = seededRng(88);
    ctx.fillStyle = 'rgba(70, 48, 24, 0.12)';
    for (let i = 0; i < 220; i++) {
      ctx.fillRect(rng() * w, rng() * h, 2 * s, 2 * s);
    }
  }

  const cards = [
    { x: w * 0.2, y: h * 0.56, rot: -0.07, img: 'bridge', label: 'Paksey, 1915' },
    { x: w * 0.52, y: h * 0.36, rot: 0.04, img: 'portrait', label: 'Radcliffe' },
    { x: w * 0.8, y: h * 0.62, rot: -0.03, img: 'aerial', label: 'Sector 04' },
  ];

  // Draw Polaroid prints with white borders & shadows
  cards.forEach((c) => {
    const cw = 136 * s;
    const ch = 112 * s;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 14 * s;
    ctx.shadowOffsetY = 5 * s;
    ctx.fillStyle = '#F5F2EB';
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    drawPhotoCover(ctx, cinemaAssets.images.get(c.img), -cw / 2 + 6 * s, -ch / 2 + 6 * s, cw - 12 * s, ch - 24 * s, {
      filter: 'grayscale(85%) sepia(18%) contrast(112%)',
    });
    ctx.restore();
  });

  // Catenary sagging red thread + 3D red thumbtacks!
  ctx.strokeStyle = mode === 'network' ? '#E2E8F0' : '#DC2626';
  ctx.lineWidth = 2.6 * s;
  for (let i = 0; i < cards.length - 1; i++) {
    const a = cards[i];
    const b = cards[i + 1];
    const pLocal = clamp(prog * 2 - i, 0, 1);
    if (pLocal <= 0) continue;
    const ax = a.x;
    const ay = a.y - 46 * s;
    const bx = lerp(ax, b.x, pLocal);
    const by = lerp(ay, b.y - 46 * s, pLocal);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 16 * s, bx, by);
    ctx.stroke();
  }

  cards.forEach((c) => {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(c.x, c.y - 46 * s, 5.5 * s, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

/**
 * 5. REAL PIXEL-SHATTER PARTICLE DISPERSAL ("565 princely states" — MGR-08)
 */
const glyphParticleCache = new Map<string, Array<{ rx: number; ry: number; seed: number }>>();

export function drawParticleDispersalNumber(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: { text?: string; subtitle?: string; progress?: number } = {}
) {
  const text = opts.text ?? '565';
  const sub = opts.subtitle ?? 'princely states';
  const s = Math.min(w / 640, h / 360);
  const prog = clamp(opts.progress ?? 0.35, 0, 1);

  ctx.save();
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.7);
  bg.addColorStop(0, '#1B2D36');
  bg.addColorStop(1, '#0B1319');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Sample real glyph pixels once into cache
  if (!glyphParticleCache.has(text)) {
    const gw = 320;
    const gh = 140;
    const off = document.createElement('canvas');
    off.width = gw;
    off.height = gh;
    const octx = off.getContext('2d')!;
    octx.fillStyle = '#FFFFFF';
    octx.font = '400 104px "Anton", Impact, sans-serif';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText(text, gw / 2, gh / 2);
    const data = octx.getImageData(0, 0, gw, gh).data;
    const pts: Array<{ rx: number; ry: number; seed: number }> = [];
    const rng = seededRng(565);
    for (let y = 0; y < gh; y += 3) {
      for (let x = 0; x < gw; x += 3) {
        if (data[(y * gw + x) * 4 + 3] > 128) {
          pts.push({ rx: x - gw / 2, ry: y - gh / 2, seed: rng() });
        }
      }
    }
    glyphParticleCache.set(text, pts);
  }

  const pts = glyphParticleCache.get(text)!;
  const disperse = clamp((prog - 0.28) / 0.72, 0, 1);

  for (const pt of pts) {
    // Sweep wave from right to left so digits crumble organically into wind grains!
    const normX = (pt.rx + 160) / 320;
    const localD = clamp((disperse * 1.45 - (1 - normX) * 0.45), 0, 1);
    const easeD = localD * localD;
    const angle = (pt.seed - 0.5) * 1.8 - 0.35;
    const dist = easeD * (95 + pt.seed * 130) * s;
    const px = w / 2 + pt.rx * s + Math.cos(angle) * dist;
    const py = h * 0.46 + pt.ry * s + Math.sin(angle) * dist - easeD * 22 * s;
    const alpha = 1 - easeD * 0.92;
    if (alpha <= 0.03) continue;

    ctx.fillStyle = `rgba(235, 240, 245, ${alpha.toFixed(2)})`;
    const sz = Math.max(1.4, 2.7 * s * (1 - easeD * 0.35));
    ctx.fillRect(px, py, sz, sz);
  }

  ctx.fillStyle = `rgba(226, 232, 240, ${(1 - disperse * 0.7).toFixed(2)})`;
  ctx.font = `700 ${Math.max(11, Math.round(16 * s))}px "Inter", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(sub, w / 2, h * 0.74);
  ctx.restore();
}

/**
 * 6. 3D SPOTLIGHTED CROWD OF LIT HUMAN SILHOUETTES ("১,৪০০" / "1,400")
 */
export function draw3DCrowdSilhouettes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: { countLabel?: string; subtitle?: string; progress?: number } = {}
) {
  const s = Math.min(w / 640, h / 360);
  const prog = easeOutExpo(clamp(opts.progress ?? 1, 0, 1));

  ctx.save();
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.62, 10, w * 0.5, h * 0.55, w * 0.68);
  bg.addColorStop(0, '#232834');
  bg.addColorStop(1, '#090C12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Perspective rows of warm-lit 3D human figures (back-to-front painter's order!)
  const rows = 11;
  const rng = seededRng(1400);
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    const persp = lerp(0.54, 1.0, v);
    const yBase = lerp(h * 0.46, h * 0.94, Math.pow(v, 1.15));
    const cols = Math.round(lerp(28, 20, v));
    const rowW = w * lerp(0.58, 0.92, v);
    const startX = (w - rowW) / 2;

    for (let c = 0; c < cols; c++) {
      const idxFrac = (r * cols + c) / (rows * 24);
      if (idxFrac > prog) continue;
      const jitterX = (rng() - 0.5) * 6 * s;
      const px = startX + (c / Math.max(1, cols - 1)) * rowW + jitterX;
      const headR = 4.5 * s * persp;
      const bodyW = 11 * s * persp;
      const bodyH = 24 * s * persp;

      // Warm overhead spotlight rim gradient
      const shade = Math.round(lerp(145, 235, 1 - Math.abs(c / cols - 0.5) * 1.1));
      ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.86)}, ${Math.round(shade * 0.66)})`;

      // Shoulders / torso
      ctx.beginPath();
      ctx.roundRect(px - bodyW / 2, yBase - bodyH, bodyW, bodyH, [bodyW * 0.45, bodyW * 0.45, 2, 2]);
      ctx.fill();

      // Head
      ctx.beginPath();
      ctx.arc(px, yBase - bodyH - headR * 1.15, headR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Editorial count header above the crowd
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FAF0DC';
  ctx.font = `700 ${Math.max(20, Math.round(38 * s))}px "NotoSerifBengali", "LiberationSerifBold", serif`;
  ctx.fillText(opts.countLabel ?? '1,400', w / 2, h * 0.2);

  ctx.fillStyle = '#94A3B8';
  ctx.font = `600 ${Math.max(10, Math.round(14 * s))}px "NotoSansBengali", "Inter", sans-serif`;
  ctx.fillText(opts.subtitle ?? 'DOCUMENTED LIVES', w / 2, h * 0.29);

  ctx.restore();
}

/**
 * 7. GRAPHIC MATCH-CUT: VINTAGE POCKET WATCH <-> SPINNING SATELLITE EARTH GLOBE (TRN-03)
 */
export function drawPocketWatchToGlobeMatchCut(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  cinemaAssets.ensureLoaded();
  const s = Math.min(w / 640, h / 360);
  const loop = (t % 3.4) / 3.4;
  const isGlobe = loop >= 0.5;
  const r = Math.min(w, h) * 0.31;
  const cx = w / 2;
  const cy = h / 2;

  ctx.save();
  ctx.fillStyle = isGlobe ? '#070D18' : '#151517';
  ctx.fillRect(0, 0, w, h);

  if (!isGlobe) {
    // Shot A: Crisp ivory enamel pocket watch with brass rim & sweeping hands
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 5 * s;
    ctx.fillStyle = '#F5F2EA';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const inner = i % 5 === 0 ? r * 0.82 : r * 0.9;
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = (i % 5 === 0 ? 2.2 : 0.9) * s;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95);
      ctx.stroke();
    }

    // Sweeping minute & hour hands
    const minAng = -Math.PI / 2 + loop * Math.PI * 2.4;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAng) * r * 0.74, cy + Math.sin(minAng) * r * 0.74);
    ctx.stroke();
  } else {
    // Shot B: Exact circular match cut -> Lit 3D NASA Satellite Globe!
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const earth = cinemaAssets.images.get('earth');
    if (earth && earth.naturalWidth) {
      const pan = ((loop - 0.5) * 0.35) % 1;
      const gw = r * 4.2;
      const gh = r * 2.1;
      ctx.drawImage(earth, cx - r * 1.6 - pan * r * 1.5, cy - r * 1.05, gw, gh);
    } else {
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    // 3D spherical limb darkening & specular ocean glow
    const shade = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    shade.addColorStop(0, 'rgba(255,255,255,0.16)');
    shade.addColorStop(0.65, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,5,15,0.78)');
    ctx.fillStyle = shade;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    // Subtle atmosphere rim
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
