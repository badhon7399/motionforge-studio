import {
  clamp,
  evaluateEasing,
  lerp,
  vnoise,
  type CameraKeyframe,
  type Scene,
} from '@motionforge/shared';

export interface CameraState {
  ux: number;
  uy: number;
  zoom: number;
  tiltRad: number;
  whipVel: number; // 0..1 normalized peak velocity for directional whip-blur
  whipDirX: number;
  whipDirY: number;
  shakeX: number;
  shakeY: number;
}

export function evaluateCamera(scene: Scene, sceneTime: number, globalTime: number): CameraState {
  const track: CameraKeyframe[] =
    scene.cameraTrack.length > 0
      ? [...scene.cameraTrack].sort((a, b) => a.t - b.t)
      : [
          {
            id: 'default',
            t: 0,
            ux: 0.5,
            uy: 0.5,
            zoom: 1.05,
            tiltDeg: 0,
            whipDur: 0.45,
            easing: 'easeOutExpo',
            whipBlur: 0.5,
            shakeImpulse: 0,
          },
        ];

  let ux = track[0].ux;
  let uy = track[0].uy;
  let zoom = track[0].zoom;
  let tiltDeg = track[0].tiltDeg;
  let whipVel = 0;
  let whipDirX = 0;
  let whipDirY = 0;
  let shakeX = 0;
  let shakeY = 0;

  for (let i = 1; i < track.length; i++) {
    const prev = track[i - 1];
    const curr = track[i];
    if (sceneTime >= curr.t) {
      const dt = sceneTime - curr.t;
      const dur = Math.max(0.08, curr.whipDur);
      const u = clamp(dt / dur, 0, 1);
      const e = evaluateEasing(curr.easing, u, curr.bezier);
      ux = lerp(prev.ux, curr.ux, e);
      uy = lerp(prev.uy, curr.uy, e);
      zoom = lerp(prev.zoom, curr.zoom, e);
      tiltDeg = lerp(prev.tiltDeg, curr.tiltDeg, e);

      // Peak velocity impulse during whip transition
      if (u > 0 && u < 0.85 && curr.whipBlur > 0) {
        const vel = Math.sin(clamp(u / 0.85, 0, 1) * Math.PI) * curr.whipBlur;
        if (vel > whipVel) {
          whipVel = vel;
          whipDirX = (curr.ux - prev.ux) * 140;
          whipDirY = (curr.uy - prev.uy) * 90;
        }
      }

      // Decaying physical camera impact shake
      if (curr.shakeImpulse > 0 && dt >= 0 && dt < 0.75) {
        const decay = Math.exp(-dt * 9.5) * curr.shakeImpulse;
        shakeX += Math.sin(dt * 95) * 14 * decay;
        shakeY += Math.cos(dt * 112) * 11 * decay;
      }
    }
  }

  // Also check stamp-slam FX layers for synchronized physical camera impact shake
  for (const fx of scene.fxLayers) {
    if (!fx.enabled || fx.type !== 'stamp-slam') continue;
    const slamImpactT = fx.startTime + fx.enterDur * 0.85;
    const dt = sceneTime - slamImpactT;
    if (dt >= 0 && dt < 0.55) {
      const decay = Math.exp(-dt * 11.5) * 1.1;
      shakeX += Math.sin(dt * 108) * 16 * decay;
      shakeY += Math.cos(dt * 127) * 13 * decay;
    }
  }

  // Continuous organic handheld cameraman breathing (never frozen!)
  const amp = scene.handheldAmp ?? 0.65;
  if (amp > 0) {
    const breathX = vnoise(globalTime * 0.42, 11) * 0.008 * amp;
    const breathY = vnoise(globalTime * 0.37, 29) * 0.007 * amp;
    const breathTilt = vnoise(globalTime * 0.28, 71) * 0.45 * amp;
    const driftZoom = Math.sin(globalTime * 0.22) * 0.014 * amp;
    ux = clamp(ux + breathX, 0.08, 0.92);
    uy = clamp(uy + breathY, 0.08, 0.92);
    zoom = Math.max(0.92, zoom + driftZoom);
    tiltDeg += breathTilt;
  }

  return {
    ux,
    uy,
    zoom,
    tiltRad: (tiltDeg * Math.PI) / 180,
    whipVel,
    whipDirX,
    whipDirY,
    shakeX,
    shakeY,
  };
}
