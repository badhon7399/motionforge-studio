import {
  clamp,
  seededRng,
  type MotionProject,
  type QAIssue,
  type Scene,
} from '@motionforge/shared';
import { evaluateCamera } from './camera.js';
import { drawFXLayer } from './fxWidgets.js';
import { drawKineticSubtitles, type RenderedBBox } from './subtitles.js';

export interface RenderOptions {
  /** Map from scene.platePath (or scene.id) -> HTMLImageElement / ImageBitmap */
  images?: Map<string, CanvasImageSource>;
  /** 30/60fps RMS voice envelope array (0..1) */
  voiceEnv?: number[];
  /** Draw calibrated 0.0-1.0 (ux, uy) coordinate grid for visual grounding */
  showCoordGrid?: boolean;
  /** Draw interactive anchor pins & camera frustum boxes in Studio UI */
  showStudioHandles?: boolean;
  /** Currently selected FX layer ID for highlight ring */
  selectedLayerId?: string | null;
}

export interface FrameTelemetry {
  frame: number;
  timeSec: number;
  sceneIndex: number;
  boxes: RenderedBBox[];
}

function findActiveScene(project: MotionProject, t: number): Scene | null {
  if (project.scenes.length === 0) return null;
  for (const s of project.scenes) {
    if (t >= s.startTime && t < s.endTime) return s;
  }
  return project.scenes[project.scenes.length - 1];
}

function drawProceduralBackdrop(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  project: MotionProject,
  W: number,
  H: number,
  t: number
) {
  const grad = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.05, W * 0.5, H * 0.5, W * 0.72);
  grad.addColorStop(0, '#182132');
  grad.addColorStop(1, scene.backgroundColor || project.artDirection.background);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural blueprint grid
  ctx.strokeStyle = 'rgba(60, 240, 255, 0.06)';
  ctx.lineWidth = 1;
  const step = 80;
  const shift = (t * 8) % step;
  for (let gx = -step; gx < W + step; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx + shift, 0);
    ctx.lineTo(gx + shift, H);
    ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += step) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }
}

function drawPlateCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  W: number,
  H: number
) {
  const iw = (img as HTMLImageElement).naturalWidth || (img as HTMLImageElement).width || W;
  const ih = (img as HTMLImageElement).naturalHeight || (img as HTMLImageElement).height || H;
  const scale = Math.max(W / iw, H / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  project: MotionProject,
  frame: number,
  options: RenderOptions = {}
): FrameTelemetry {
  const W = project.width;
  const H = project.height;
  const fps = Math.max(1, project.fps);
  const t = frame / fps;
  const voiceEnv = options.voiceEnv ?? [];
  const voiceAmp = voiceEnv[frame] ?? (0.18 + 0.14 * Math.abs(Math.sin(t * 7.5)));

  // 1. Clear canvas (transparent for alpha overlays, solid background otherwise)
  ctx.clearRect(0, 0, W, H);
  if (!project.transparentBackground) {
    ctx.fillStyle = project.artDirection.background;
    ctx.fillRect(0, 0, W, H);
  }

  const scene = findActiveScene(project, t);
  if (!scene) {
    return { frame, timeSec: t, sceneIndex: 0, boxes: [] };
  }

  const sceneTime = Math.max(0, t - scene.startTime);
  const cam = evaluateCamera(scene, sceneTime, t);
  const boxes: RenderedBBox[] = [];

  // 2. 2.5D World-Space Camera Transform
  ctx.save();
  ctx.translate(W / 2 + cam.shakeX, H / 2 + cam.shakeY);
  ctx.rotate(cam.tiltRad);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.ux * W, -cam.uy * H);

  // Plate or procedural backdrop
  const img =
    (scene.platePath ? options.images?.get(scene.platePath) : undefined) ??
    options.images?.get(scene.id);

  if (!project.transparentBackground) {
    if (img) {
      drawPlateCover(ctx, img, W, H);
      // Directional whip-blur ghost pass during peak whip velocity
      if (cam.whipVel > 0.12) {
        ctx.save();
        ctx.globalAlpha = cam.whipVel * 0.28;
        ctx.translate(cam.whipDirX * cam.whipVel, cam.whipDirY * cam.whipVel);
        drawPlateCover(ctx, img, W, H);
        ctx.restore();
      }
    } else {
      drawProceduralBackdrop(ctx, scene, project, W, H, t);
    }
  }

  // World-anchored FX layers (move organically with the 2.5D camera!)
  for (const fx of scene.fxLayers) {
    if (!fx.worldAnchored) continue;
    const b = drawFXLayer({
      ctx,
      project,
      layer: fx,
      sceneTime,
      globalTime: t,
      frame,
      voiceAmp,
      W,
      H,
    });
    if (b) {
      // Transform world bbox approximately to screen coords for QA bounds checking
      const sx = (b.x - cam.ux * W) * cam.zoom + W / 2;
      const sy = (b.y - cam.uy * H) * cam.zoom + H / 2;
      boxes.push({ ...b, x: sx, y: sy, w: b.w * cam.zoom, h: b.h * cam.zoom });
    }
  }

  // Optional per-scene custom JS hook
  if (scene.customSceneJS) {
    try {
      const fn = new Function('ctx', 'state', scene.customSceneJS) as (
        c: CanvasRenderingContext2D,
        st: Record<string, unknown>
      ) => void;
      fn(ctx, { W, H, t: sceneTime, globalTime: t, frame, voiceAmp, cam });
    } catch {
      // Keep rendering safe
    }
  }

  ctx.restore();

  // 3. Screen-Space FX Layers (Lower Thirds, Full-Frame Charts, HUDs)
  for (const fx of scene.fxLayers) {
    if (fx.worldAnchored) continue;
    const b = drawFXLayer({
      ctx,
      project,
      layer: fx,
      sceneTime,
      globalTime: t,
      frame,
      voiceAmp,
      W,
      H,
    });
    if (b) boxes.push(b);
  }

  // 4. Foreground 1.35x Dust / Spark Parallax Layer
  if (!project.transparentBackground && project.artDirection.dustParallax > 0) {
    const rng = seededRng(4201 + scene.index * 31);
    const pMul = project.artDirection.dustParallax;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 28; i++) {
      const bx = rng() * W;
      const by = rng() * H;
      const sz = 1.5 + rng() * 3.2;
      const px = ((bx - (cam.ux - 0.5) * W * pMul + t * (12 + rng() * 24)) % W + W) % W;
      const py = ((by - (cam.uy - 0.5) * H * pMul - t * (8 + rng() * 14)) % H + H) % H;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 184, 46, 0.35)' : 'rgba(250, 240, 220, 0.25)';
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. 16mm Kodachrome Light-Leak Flash across Scene Cuts
  if (!project.transparentBackground && project.artDirection.lightLeaks && scene.index > 0) {
    if (sceneTime < 0.38 && scene.transition === 'light-leak') {
      const flash = Math.sin((1 - sceneTime / 0.38) * Math.PI * 0.5);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const lg = ctx.createLinearGradient(0, 0, W * 0.65, H);
      lg.addColorStop(0, `rgba(255, 120, 36, ${flash * 0.62})`);
      lg.addColorStop(0.5, `rgba(255, 198, 74, ${flash * 0.36})`);
      lg.addColorStop(1, 'rgba(255, 80, 30, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // 6. Vignette & Cinematic Letterbox
  if (!project.transparentBackground && project.artDirection.vignette > 0) {
    const v = project.artDirection.vignette;
    const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, W * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(0,0,0,${v})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  if (!project.transparentBackground && project.artDirection.letterbox > 0) {
    const bar = Math.round(H * project.artDirection.letterbox);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, bar);
    ctx.fillRect(0, H - bar, W, bar);
  }

  // 7. Kinetic Subtitles (5-Font Multi-Color, Non-Bottom)
  const subBoxes = drawKineticSubtitles(ctx, project, t);
  boxes.push(...subBoxes);

  // 8. Optional Calibrated (ux, uy) Coordinate Grid Overlay (for Antigravity & Precision Anchoring)
  if (options.showCoordGrid) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(60, 240, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.font = '700 18px "JetBrainsMono", monospace';
    for (let i = 1; i < 10; i++) {
      const gx = (W * i) / 10;
      const gy = (H * i) / 10;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();

      ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.fillRect(gx - 24, 6, 48, 22);
      ctx.fillRect(6, gy - 11, 48, 22);
      ctx.fillStyle = '#3CF0FF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0.${i}`, gx, 17);
      ctx.fillText(`0.${i}`, 30, gy);
    }
    ctx.restore();
  }

  // 9. Optional Interactive Studio Handles (Anchor Crosshairs)
  if (options.showStudioHandles) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (const fx of scene.fxLayers) {
      if (!fx.enabled) continue;
      const isSel = options.selectedLayerId === fx.id;
      const px = fx.worldAnchored ? (fx.ux * W - cam.ux * W) * cam.zoom + W / 2 : fx.ux * W;
      const py = fx.worldAnchored ? (fx.uy * H - cam.uy * H) * cam.zoom + H / 2 : fx.uy * H;
      ctx.strokeStyle = isSel ? '#FFB82E' : 'rgba(60, 240, 255, 0.85)';
      ctx.lineWidth = isSel ? 3 : 2;
      ctx.beginPath();
      ctx.arc(px, py, isSel ? 16 : 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isSel ? '#FFB82E' : '#3CF0FF';
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return { frame, timeSec: Number(t.toFixed(3)), sceneIndex: scene.index, boxes };
}

/**
 * Automated Visual QA Layout Auditor:
 * Inspects rendered bounding boxes for clipping, overlapping FX callouts,
 * or non-bottom subtitle rule violations.
 */
export function auditFrameTelemetry(
  project: MotionProject,
  telemetry: FrameTelemetry
): QAIssue[] {
  const issues: QAIssue[] = [];
  const margin = 12;

  for (const b of telemetry.boxes) {
    if (b.x < -margin || b.y < -margin || b.x + b.w > project.width + margin || b.y + b.h > project.height + margin) {
      issues.push({
        severity: 'warning',
        code: 'CLIPPED_BOUNDS',
        frame: telemetry.frame,
        timeSec: telemetry.timeSec,
        sceneIndex: telemetry.sceneIndex,
        layerId: b.id,
        message: `${b.kind} "${b.id}" extends outside frame bounds (${Math.round(b.x)}, ${Math.round(b.y)}, ${Math.round(b.w)}x${Math.round(b.h)}). Shift (ux, uy) inward or reduce scale.`,
      });
    }

    if (
      b.kind === 'subtitle' &&
      project.artDirection.enforceNonBottomSubtitles &&
      b.y + b.h > project.height * 0.62
    ) {
      issues.push({
        severity: 'error',
        code: 'BOTTOM_SUBTITLE_VIOLATION',
        frame: telemetry.frame,
        timeSec: telemetry.timeSec,
        sceneIndex: telemetry.sceneIndex,
        layerId: b.id,
        message: `Subtitle "${b.id}" is placed in the bottom zone (y=${Math.round(b.y)}). Move to top-left, mid-left, top-right, mid-right, or center-high.`,
      });
    }
  }

  // Pairwise overlap check between FX widgets & subtitles
  for (let i = 0; i < telemetry.boxes.length; i++) {
    for (let j = i + 1; j < telemetry.boxes.length; j++) {
      const a = telemetry.boxes[i];
      const b = telemetry.boxes[j];
      const ox = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
      const oy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      const interArea = ox * oy;
      const minArea = Math.max(1, Math.min(a.w * a.h, b.w * b.h));
      if (interArea / minArea > 0.32) {
        issues.push({
          severity: 'warning',
          code: 'ELEMENT_OVERLAP',
          frame: telemetry.frame,
          timeSec: telemetry.timeSec,
          sceneIndex: telemetry.sceneIndex,
          layerId: `${a.id}+${b.id}`,
          message: `"${a.id}" overlaps "${b.id}" by ${Math.round((interArea / minArea) * 100)}% at t=${telemetry.timeSec}s.`,
        });
      }
    }
  }

  return issues;
}
