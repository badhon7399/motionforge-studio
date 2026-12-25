#!/usr/bin/env python3
"""
MotionForge Studio — Procedural Score, Frame-Locked SFX & Sidechain Voice Masterer
Reads project.mfg.json (and phrase WAVs in <project_dir>/audio/), outputs:
  - <project_dir>/voice_env.json  (fps-synced RMS voice envelope 0..1)
  - <project_dir>/audio/master_mix.wav (48kHz stereo limited at 0.95)
"""
import argparse
import json
import os
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000


def add_whip_whoosh(L: np.ndarray, R: np.ndarray, t_sec: float, rng: np.random.Generator):
    dur = 0.36
    i0 = max(0, int(round(t_sec * SR)))
    nlen = int(dur * SR)
    i1 = min(len(L), i0 + nlen)
    if i1 <= i0:
        return
    lt = np.arange(i1 - i0, dtype=np.float32) / SR
    noise = rng.standard_normal(i1 - i0).astype(np.float32)
    sos = butter(3, [260.0, 1800.0], btype="band", fs=SR, output="sos")
    filtered = sosfilt(sos, noise)
    env = np.sin(np.clip(lt / dur, 0, 1) * np.pi) ** 1.6
    pan = 0.5 + 0.35 * np.sin(lt / dur * np.pi * 2)
    sig = filtered * env * 0.28
    L[i0:i1] += sig * (1.0 - pan * 0.4)
    R[i0:i1] += sig * (0.6 + pan * 0.4)


def add_stamp_slam(L: np.ndarray, R: np.ndarray, t_sec: float, rng: np.random.Generator):
    dur = 0.55
    i0 = max(0, int(round(t_sec * SR)))
    nlen = int(dur * SR)
    i1 = min(len(L), i0 + nlen)
    if i1 <= i0:
        return
    lt = np.arange(i1 - i0, dtype=np.float32) / SR
    # Pitch-dropping sub impact + paper/metal transient
    freq = 115.0 * np.exp(-lt * 10.0) + 36.0
    phase = 2.0 * np.pi * np.cumsum(freq) / SR
    sub = np.sin(phase) * np.exp(-lt * 7.5) * 0.55
    crack = rng.standard_normal(i1 - i0).astype(np.float32) * np.exp(-lt * 45.0) * 0.32
    sig = sub + crack
    L[i0:i1] += sig
    R[i0:i1] += sig


def synth_score(N: int, dur: float, style: str, bpm: float):
    L = np.zeros(N, dtype=np.float32)
    R = np.zeros(N, dtype=np.float32)
    if style == "none":
        return L, R

    beat = 60.0 / max(60.0, bpm)
    step = beat / 2.0

    if style == "saas-uplift":
        roots = [130.81, 146.83, 164.81, 196.00]  # C3 D3 E3 G3
        chords = [
            [261.63, 329.63, 392.00, 493.88],
            [293.66, 349.23, 440.00, 523.25],
            [220.00, 261.63, 329.63, 392.00],
            [196.00, 246.94, 293.66, 392.00],
        ]
        cutoff = 720.0
    elif style == "dark-cyber":
        roots = [55.00, 61.74, 49.00, 51.91]  # A1 B1 G1 Ab1
        chords = [
            [110.00, 164.81, 220.00, 261.63],
            [123.47, 185.00, 246.94, 293.66],
            [98.00, 146.83, 196.00, 233.08],
            [103.83, 155.56, 207.65, 261.63],
        ]
        cutoff = 560.0
    elif style == "ambient-pulse":
        roots = [73.42, 65.41, 55.00, 65.41]
        chords = [
            [146.83, 220.00, 293.66, 349.23],
            [130.81, 196.00, 261.63, 329.63],
            [110.00, 164.81, 220.00, 261.63],
            [130.81, 196.00, 246.94, 293.66],
        ]
        cutoff = 360.0
    else:
        # Default: 120 BPM Retro Analog Mystery Thriller (Dm -> Bb -> Gm -> A7)
        roots = [73.42, 58.27, 49.00, 55.00]
        chords = [
            [146.83, 174.61, 220.00, 329.63],
            [116.54, 174.61, 220.00, 293.66],
            [196.00, 233.08, 293.66, 349.23],
            [110.00, 164.81, 196.00, 277.18],
        ]
        cutoff = 420.0

    # Analog bassline
    sos_bass = butter(3, cutoff, btype="low", fs=SR, output="sos")
    t_step = 0.0
    step_i = 0
    while t_step < dur - 0.8:
        bar_idx = int(t_step / (beat * 4.0)) % len(roots)
        f0 = roots[bar_idx] * (2.0 if step_i % 4 == 2 else 1.0)
        i0 = int(t_step * SR)
        nlen = int(step * 0.9 * SR)
        i1 = min(N, i0 + nlen)
        if i1 > i0:
            lt = np.arange(i1 - i0, dtype=np.float32) / SR
            saw = (
                np.sin(2 * np.pi * f0 * lt)
                + 0.48 * np.sin(2 * np.pi * f0 * 2 * lt)
                + 0.25 * np.sin(2 * np.pi * f0 * 3 * lt)
            )
            env = (1.0 - np.exp(-lt * 85.0)) * np.exp(-lt * 8.0)
            sig = sosfilt(sos_bass, saw * env) * 0.16
            L[i0:i1] += sig
            R[i0:i1] += sig
        t_step += step
        step_i += 1

    # Vintage tape-mellotron pads with subtle wow
    sos_pad = butter(2, 950.0, btype="low", fs=SR, output="sos")
    t_ch = 0.0
    ci = 0
    while t_ch < dur:
        c_dur = beat * 8.0
        i0 = int(t_ch * SR)
        i1 = min(N, int((t_ch + c_dur + 0.8) * SR))
        if i1 > i0:
            lt = np.arange(i1 - i0, dtype=np.float32) / SR
            wow = 1.0 + 0.002 * np.sin(2 * np.pi * 1.25 * lt)
            pad = np.zeros(i1 - i0, dtype=np.float32)
            for freq in chords[ci % len(chords)]:
                pad += np.sin(2 * np.pi * freq * lt * wow)
            fade = np.minimum(1.0, lt / 0.4) * np.minimum(1.0, (lt[-1] - lt + 1e-4) / 0.6)
            pad = sosfilt(sos_pad, pad * fade) * 0.045
            L[i0:i1] += pad
            R[i0:i1] += pad * 0.96
        t_ch += c_dur
        ci += 1

    return L, R


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project-dir", required=True)
    args = ap.parse_args()

    proj_path = os.path.join(args.project_dir, "project.mfg.json")
    with open(proj_path, "r", encoding="utf-8") as f:
        proj = json.load(f)

    dur = float(proj.get("duration", 16.0))
    fps = int(proj.get("fps", 30))
    aud_cfg = proj.get("audio", {})
    N = int(round(dur * SR))

    # 1. Assemble frame-locked voice track
    voL = np.zeros(N, dtype=np.float32)
    voR = np.zeros(N, dtype=np.float32)

    for p in proj.get("phrases", []):
        rel = p.get("audioPath") or f"audio/{p['id']}.wav"
        wp = os.path.join(args.project_dir, rel)
        if not os.path.exists(wp):
            continue
        _, data = wavfile.read(wp)
        arr = data.astype(np.float32) / 32768.0
        if arr.ndim == 1:
            arr = np.stack([arr, arr], axis=1)
        i0 = int(round(float(p.get("start", 0.0)) * SR))
        i1 = min(N, i0 + len(arr))
        if i1 <= i0:
            continue
        seg = arr[: i1 - i0]
        fn = min(int(0.015 * SR), max(1, len(seg) // 4))
        env = np.ones(len(seg), dtype=np.float32)
        env[:fn] = np.linspace(0, 1, fn)
        env[-fn:] = np.linspace(1, 0, fn)
        seg = seg * env[:, None]
        voL[i0:i1] += seg[:, 0]
        voR[i0:i1] += seg[:, 1]

    # 2. Compute fps-synced RMS voice envelope for live reactive visuals
    total_frames = int(round(dur * fps))
    spf = max(1, SR // fps)
    env_frames = []
    for f_idx in range(total_frames):
        s0 = f_idx * spf
        s1 = min(N, s0 + spf)
        rms = float(np.sqrt(np.mean(voL[s0:s1] ** 2) + 1e-9)) if s1 > s0 else 0.0
        env_frames.append(round(min(1.0, rms * 5.2), 3))

    env_path = os.path.join(args.project_dir, "voice_env.json")
    with open(env_path, "w", encoding="utf-8") as f:
        json.dump(env_frames, f)

    # 3. Synthesize procedural score + frame-locked SFX
    style = aud_cfg.get("scoreStyle", "thriller-120bpm")
    bpm = float(aud_cfg.get("scoreBpm", 120.0))
    score_gain = float(aud_cfg.get("scoreGain", 0.42))
    duck_depth = float(aud_cfg.get("duckingDepth", 0.68))

    scL, scR = synth_score(N, dur, style, bpm)
    sfxL = np.zeros(N, dtype=np.float32)
    sfxR = np.zeros(N, dtype=np.float32)
    rng = np.random.default_rng(2026)

    if aud_cfg.get("whipSfxEnabled", True):
        for sc in proj.get("scenes", []):
            st = float(sc.get("startTime", 0.0))
            if st > 0.2:
                add_whip_whoosh(sfxL, sfxR, st - 0.12, rng)
            for kf in sc.get("cameraTrack", [])[1:]:
                add_whip_whoosh(sfxL, sfxR, st + float(kf.get("t", 0.0)) - 0.06, rng)

    if aud_cfg.get("stampSfxEnabled", True):
        for sc in proj.get("scenes", []):
            st = float(sc.get("startTime", 0.0))
            for fx in sc.get("fxLayers", []):
                if fx.get("enabled", True) and fx.get("type") == "stamp-slam":
                    impact = st + float(fx.get("startTime", 0.0)) + float(fx.get("enterDur", 0.28)) * 0.85
                    add_stamp_slam(sfxL, sfxR, impact, rng)

    # 4. Smooth sidechain voice ducking on the music bed
    voice_abs = np.maximum(np.abs(voL), np.abs(voR))
    sos_env = butter(2, 6.0, btype="low", fs=SR, output="sos")
    smooth_env = np.clip(sosfilt(sos_env, voice_abs) * 6.0, 0.0, 1.0)
    duck_gain = 1.0 - duck_depth * smooth_env

    outL = voL * 0.96 + scL * score_gain * duck_gain + sfxL * 0.85
    outR = voR * 0.96 + scR * score_gain * duck_gain + sfxR * 0.85

    # Soft limiter at 0.95
    peak = float(max(np.max(np.abs(outL)), np.max(np.abs(outR)), 1e-6))
    if peak > 0.95:
        outL = np.tanh(outL / peak * 1.15) * 0.95
        outR = np.tanh(outR / peak * 1.15) * 0.95

    aud_dir = os.path.join(args.project_dir, "audio")
    os.makedirs(aud_dir, exist_ok=True)
    master_wav = os.path.join(aud_dir, "master_mix.wav")
    stereo = np.stack([outL, outR], axis=1)
    wavfile.write(master_wav, SR, np.int16(np.clip(stereo, -1.0, 1.0) * 32767))

    print(json.dumps({
        "masterWav": "audio/master_mix.wav",
        "voiceEnv": "voice_env.json",
        "duration": dur,
        "frames": total_frames,
    }))


if __name__ == "__main__":
    main()
