#!/usr/bin/env python3
"""
MotionForge Studio — Multi-Engine Cached AI TTS & Ripple Timeline Builder
Supports:
  - easyvoice-kokoro (kokoro-82m via $EASYVOICE_API_KEY or ~/.gemini/config/.easyvoice_key)
  - edge-tts (Microsoft Neural TTS zero-cost fallback / selectable provider)
  - Per-phrase SHA-256 caching so editing 1 line only re-synthesizes that line
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import urllib.request

KOKORO_VOICES = [
    {"id": "bm_daniel", "name": "Daniel (British Deep Documentary)", "provider": "easyvoice-kokoro", "gender": "male"},
    {"id": "am_michael", "name": "Michael (American Broadcast)", "provider": "easyvoice-kokoro", "gender": "male"},
    {"id": "am_adam", "name": "Adam (American Crisp Narrator)", "provider": "easyvoice-kokoro", "gender": "male"},
    {"id": "am_eric", "name": "Eric (American Warm Storyteller)", "provider": "easyvoice-kokoro", "gender": "male"},
    {"id": "bf_emma", "name": "Emma (British Editorial)", "provider": "easyvoice-kokoro", "gender": "female"},
    {"id": "af_heart", "name": "Heart (American Expressive)", "provider": "easyvoice-kokoro", "gender": "female"},
]

EDGE_VOICES = [
    {"id": "en-GB-RyanNeural", "name": "Ryan (Edge British Neural)", "provider": "edge-tts", "gender": "male"},
    {"id": "en-US-ChristopherNeural", "name": "Christopher (Edge US Documentary)", "provider": "edge-tts", "gender": "male"},
    {"id": "en-US-GuyNeural", "name": "Guy (Edge US Explainer)", "provider": "edge-tts", "gender": "male"},
    {"id": "en-US-AriaNeural", "name": "Aria (Edge US Studio)", "provider": "edge-tts", "gender": "female"},
    {"id": "en-GB-SoniaNeural", "name": "Sonia (Edge British Studio)", "provider": "edge-tts", "gender": "female"},
]


def load_easyvoice_key():
    if os.environ.get("EASYVOICE_API_KEY"):
        return os.environ["EASYVOICE_API_KEY"].strip()
    kp = os.path.expanduser("~/.gemini/config/.easyvoice_key")
    if os.path.exists(kp):
        with open(kp, "r", encoding="utf-8") as f:
            val = f.read().strip()
            if val:
                return val
    return None


def synth_easyvoice(text: str, out_mp3: str, key: str, voice: str = "bm_daniel", speed: float = 1.06):
    payload = json.dumps({
        "model": "kokoro-82m",
        "voice": voice,
        "speed": speed,
        "input": text,
    }).encode("utf-8")
    req = urllib.request.Request(
        "https://easyvoice.ae/api/v1/audio/speech",
        data=payload,
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "User-Agent": "MotionForgeStudio/1.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=40) as resp:
        with open(out_mp3, "wb") as f:
            f.write(resp.read())


def synth_edge_tts(text: str, out_mp3: str, voice: str = "en-GB-RyanNeural", speed: float = 1.06):
    pct = int(round((speed - 1.0) * 100))
    rate = f"+{pct}%" if pct >= 0 else f"{pct}%"
    edge_voice = voice if "-" in voice else "en-GB-RyanNeural"
    subprocess.check_call(
        ["edge-tts", "--voice", edge_voice, f"--rate={rate}", "--text", text, "--write-media", out_mp3],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def synth_silent_placeholder(out_wav: str, text: str):
    """Last-resort offline deterministic tone-free duration estimate so pipeline never crashes."""
    est_dur = max(1.4, min(12.0, len(text.split()) * 0.42))
    subprocess.check_call([
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo",
        "-t", f"{est_dur:.3f}", out_wav,
    ])


def trim_to_wav(in_mp3: str, out_wav: str):
    subprocess.check_call([
        "ffmpeg", "-y", "-loglevel", "error", "-i", in_mp3,
        "-af",
        "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-44dB,"
        "areverse,"
        "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-44dB,"
        "areverse",
        "-ar", "48000", "-ac", "2", out_wav,
    ])


def probe_duration(wav_path: str) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", wav_path,
    ]).decode().strip()
    return float(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--list-voices", action="store_true")
    ap.add_argument("--input", help="Path to phrases JSON file")
    ap.add_argument("--project-dir", help="Project directory")
    ap.add_argument("--provider", default="easyvoice-kokoro")
    ap.add_argument("--voice", default="bm_daniel")
    ap.add_argument("--speed", type=float, default=1.06)
    ap.add_argument("--intro", type=float, default=0.75)
    ap.add_argument("--scene-gap", type=float, default=0.55)
    ap.add_argument("--phrase-gap", type=float, default=0.18)
    ap.add_argument("--outro", type=float, default=2.0)
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    if args.list_voices:
        has_key = bool(load_easyvoice_key())
        print(json.dumps({"easyvoiceReady": has_key, "voices": KOKORO_VOICES + EDGE_VOICES}, indent=2))
        return

    if not args.input or not args.project_dir:
        ap.error("--input and --project-dir are required")

    with open(args.input, "r", encoding="utf-8") as f:
        phrases = json.load(f)

    aud_dir = os.path.join(args.project_dir, "audio")
    os.makedirs(aud_dir, exist_ok=True)
    cache_path = os.path.join(aud_dir, ".tts_cache.json")
    cache = {}
    if os.path.exists(cache_path):
        try:
            with open(cache_path, "r", encoding="utf-8") as cf:
                cache = json.load(cf)
        except Exception:
            cache = {}

    key = load_easyvoice_key()
    timeline = []
    cur_t = args.intro
    prev_scene = phrases[0].get("sceneIndex", 0) if phrases else 0
    scene_cuts = [0.0]

    for item in phrases:
        sc = int(item.get("sceneIndex", 0))
        if sc != prev_scene:
            cut_t = round(cur_t + args.scene_gap * 0.35, 3)
            scene_cuts.append(cut_t)
            cur_t += args.scene_gap
            prev_scene = sc

        pid = item["id"]
        text = item["voice"]
        v_id = item.get("voiceOverride") or args.voice
        spd = float(item.get("speedOverride") or args.speed)
        prov = args.provider

        sig = hashlib.sha256(f"{prov}|{v_id}|{spd:.3f}|{text}".encode("utf-8")).hexdigest()[:16]
        mp3_path = os.path.join(aud_dir, f"{pid}.mp3")
        wav_path = os.path.join(aud_dir, f"{pid}.wav")

        if args.force or cache.get(pid) != sig or not os.path.exists(wav_path):
            synthesized = False
            if prov == "easyvoice-kokoro" and key:
                try:
                    synth_easyvoice(text, mp3_path, key, voice=v_id, speed=spd)
                    trim_to_wav(mp3_path, wav_path)
                    synthesized = True
                except Exception as e:
                    print(f"[warn] EasyVoice failed for {pid}: {e}; trying edge-tts", file=sys.stderr)

            if not synthesized:
                try:
                    synth_edge_tts(text, mp3_path, voice=v_id, speed=spd)
                    trim_to_wav(mp3_path, wav_path)
                    synthesized = True
                except Exception as e:
                    print(f"[warn] edge-tts failed for {pid}: {e}; using silent timing stub", file=sys.stderr)

            if not synthesized:
                synth_silent_placeholder(wav_path, text)

            cache[pid] = sig

        dur = probe_duration(wav_path)
        item["start"] = round(cur_t, 3)
        item["dur"] = round(dur, 3)
        item["end"] = round(cur_t + dur, 3)
        item["audioPath"] = f"audio/{pid}.wav"
        timeline.append(item)
        cur_t += dur + args.phrase_gap

    total_dur = round(cur_t + args.outro, 2)
    scene_cuts.append(total_dur)

    with open(cache_path, "w", encoding="utf-8") as cf:
        json.dump(cache, cf, indent=2)

    out_meta = {
        "total_dur": total_dur,
        "scene_cuts": scene_cuts,
        "phrases": timeline,
    }
    out_file = os.path.join(args.project_dir, "timeline.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(out_meta, f, indent=2)

    print(json.dumps(out_meta))


if __name__ == "__main__":
    main()
