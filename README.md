# MotionForge Studio

An AI-native **Documentary & Motion Graphics Video Creator + NLE Studio** connected two-way with AI coding agents via **Model Context Protocol (MCP)**.

Both **human editors (via the dark-mode Studio Web UI)** and **AI agents (via 31 MCP tools & 12 Skill Blueprint resources)** share a live WebSocket-synced declarative Scene Graph (`project.mfg.json`) rendered deterministically through an isomorphic 2.5D Canvas/WebGL2 + Headless Chromium + FFmpeg pipeline.

---

## Highlights

- **188-Effect Documentary Effects Library** (`13 categories`): Live moving demos & 1-click scene recipes across *Openings & Outros*, *Transitions* (J/L-cuts, pocket-watch-to-globe match cuts, light leaks, whip pans), *Motion Graphics* (SWIFT payment UI recreations, 900-grain pixel-shatter particle dispersal, corkboard evidence webs, 12fps cel-boiling chalk circles), *Typography*, *Maps*, *Charts & Infographics* (Vox unit/isotype grids, 3D lit crowd fields), *Archive & History* (colourisation wipes, 3-column broadsheet newspaper zoom, wrinkled-paper portrait pull-quotes with multiply-blended felt-tip highlighter), *Camera Moves*, *VFX*, *Compositing*, *Layouts*, *Colour Grading*, and *Sound Design*.
- **Real NASA Satellite Relief + 1:50m Natural Earth GeoJSON Cartography**: True trapezoidal 2.5D perspective tilted relief maps, animated border traces & territory fills, parabolic route splines, and 3D glossy red pushpins with ground contact shadows.
- **15 Bilingual (`English` + `বাংলা`) Historical & Editorial Caption Kits**: Interactive title-card designer bundling `Noto Serif Bengali`, `Noto Sans Bengali`, `Anton`, `SpecialElite`, `Liberation Serif`, `JetBrains Mono`, and `Inter` across cotton paper, Puthi manuscript ochre, ruled poet's notebook, broadsheet newsprint, rubber stamp, carved stone, Nawab gold, 35mm cinema, and slate chalkboard textures.
- **Draw-on-Frame Pen (`P`) Visual Review → Agent MCP Loop**: Pause on any frame, press `P`, circle or sketch adjustments directly on the canvas, add a note, and let your MCP-connected AI agent read the exact pen-annotated JPEG (`review_list_comments`) and resolve edits (`review_resolve_comment`).
- **12 Built-In Skill Blueprints**: `cinematic-motion-doc`, `signal-run` (Three.js portrait flying-TVs), `chart-animation`, `animated-infographic`, `explainer-video`, `javascript-animation`, `lower-thirds` (transparent WebM VP9 & ProRes 4444), `remotion-video`, `repo-launch-video`, `talking-head-b-roll`, `motion-art-direction`, and `animation-principles`.
- **Phrase-Locked AI TTS & Procedural Score/SFX DAW**: Hash-cached per-phrase neural voiceover (`EasyVoice kokoro-82m` + Microsoft `edge-tts` fallback), automatic ripple timeline & non-bottom kinetic subtitle clustering, `30fps` RMS `voice_env.json` for voice-reactive visuals, and multi-genre NumPy/SciPy procedural scores (`120 BPM thriller`, `ambient-pulse`, `saas-uplift`, `dark-cyber`) with frame-locked whip/stamp SFX and sidechain voice ducking.
- **Automated 8-Still Visual QA & Multi-Format Export**: Headless Chromium + FFmpeg `bt709` H.264 MP4, transparent **WebM VP9 Alpha**, **Apple ProRes 4444 `.mov`**, and palette-optimized **GIF**, guarded by an automated 4×2 contact-sheet & bounding-box collision/clipping auditor.

---

## Prerequisites

- **Node.js** `>= 20` & `npm`
- **Python 3** with `numpy` and `scipy` (optional `edge-tts` or `EASYVOICE_API_KEY` for neural TTS)
- **FFmpeg** (`ffmpeg` & `ffprobe` in `PATH`)
- **Google Chrome / Chromium** (used by `playwright-core` for deterministic frame capture)

---

## Quick Start

```bash
# 1. Install dependencies & build all 5 workspace packages
npm install
npm run build

# 2a. Launch Production Studio (UI + API + WebSocket on http://127.0.0.1:4322)
npm run studio:prod

# 2b. Or launch Development Mode (Hot-reload Vite UI on :4321 + Server on :4322)
npm run studio
```

---

## MCP Configuration

Add `motionforge` to your agent's `mcp_config.json` (e.g. `~/.gemini/config/mcp_config.json`):

```json
{
  "mcpServers": {
    "motionforge": {
      "command": "node",
      "args": ["/absolute/path/to/motionforge-studio/packages/mcp-server/dist/index.js"],
      "env": {
        "MOTIONFORGE_PORT": "4322"
      }
    }
  }
}
```

*(If the Studio Server is not already running when an MCP tool is invoked, `motionforge-mcp` automatically boots it in the background on port `4322`.)*

---

## Monorepo Architecture

```text
├── packages/
│   ├── shared/          # Zod Scene Graph schema, motion/spring math, 12 Skill Blueprints, 15 Caption Kits, 188 Effects
│   ├── compositor/      # Isomorphic 2.5D Canvas + GeoJSON Map + Archival/Particle FX + Kinetic Subtitles + QA Auditor
│   ├── studio-server/   # Express + WebSocket live sync, Undo/Redo store, Python TTS/Audio bridge, Playwright+FFmpeg farm
│   ├── studio-ui/       # React 19 + Vite + Tailwind v4 NLE Editor, Caption Kits Studio, 188-Effect Library & Pen Review
│   └── mcp-server/      # @modelcontextprotocol/sdk Stdio server (31 tools + 12 skill blueprint resources)
├── engine-py/
│   ├── tts_engine.py    # Cached EasyVoice Kokoro-82m & Edge-TTS phrase synthesizer + ripple timeline builder
│   └── audio_synth.py   # Procedural score synthesizer, whip/stamp SFX generator & sidechain masterer
└── assets/
    ├── fonts/           # Bundled English & Bengali documentary fonts (Anton, SpecialElite, Noto Bengali, etc.)
    ├── demo/            # Bundled NASA Blue Marble relief, SRTM topology, 1:50m Natural Earth GeoJSON & archival plates
    └── templates/       # Signal Run WebGL2 portrait template
```
