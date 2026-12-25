#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  ART_DIRECTION_PRESETS,
  ArtDirectionPresetIdSchema,
  BUILTIN_SKILLS,
  buildKineticSubtitleClusters,
  CAPTION_KITS,
  DOCUMENTARY_EFFECTS,
  EFFECT_CATEGORIES,
  FXTypeSchema,
  SkillIdSchema,
  SubtitleZoneSchema,
  type MotionProject,
} from '@motionforge/shared';

const __dirname = dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = resolve(__dirname, '../../..');
const SERVER_PORT = Number(process.env.MOTIONFORGE_PORT || 4322);
const API_BASE = `http://127.0.0.1:${SERVER_PORT}`;

async function isServerHealthy(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, { signal: AbortSignal.timeout(1200) });
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureStudioServer(): Promise<void> {
  if (await isServerHealthy()) return;

  const projectsDir = join(WORKSPACE_ROOT, 'projects');
  mkdirSync(projectsDir, { recursive: true });
  const logFd = openSync(join(projectsDir, '.studio-server.log'), 'a');
  const serverEntry = join(WORKSPACE_ROOT, 'packages/studio-server/dist/index.js');

  const child = spawn(process.execPath, [serverEntry], {
    cwd: WORKSPACE_ROOT,
    detached: true,
    stdio: ['ignore', logFd, logFd],
    env: { ...process.env, MOTIONFORGE_PORT: String(SERVER_PORT) },
  });
  child.unref();

  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 250));
    if (await isServerHealthy()) return;
  }
  throw new Error(`MotionForge Studio Server failed to boot on ${API_BASE}`);
}

async function api<T = any>(path: string, init?: RequestInit): Promise<T> {
  await ensureStudioServer();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    throw new Error(data?.error || `HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  return data as T;
}

function ok(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

const server = new McpServer({
  name: 'motionforge',
  version: '1.0.0',
});

// Register all 12 built-in skill blueprints as MCP Resources
server.resource(
  'skill-blueprint',
  new ResourceTemplate('motionforge://skills/{skillId}', {
    list: async () => ({
      resources: BUILTIN_SKILLS.map((s) => ({
        uri: `motionforge://skills/${s.id}`,
        name: s.name,
        description: s.tagline,
        mimeType: 'text/markdown',
      })),
    }),
  }),
  async (uri, { skillId }) => {
    const meta = BUILTIN_SKILLS.find((s) => s.id === skillId);
    if (!meta) {
      return { contents: [{ uri: uri.href, text: `Skill not found: ${skillId}` }] };
    }
    let skillMd = `# ${meta.name}\n\n${meta.description}`;
    const resolvedSkillPath = meta.sourceSkillPath.replace(/^~/, homedir());
    if (existsSync(resolvedSkillPath)) {
      skillMd = readFileSync(resolvedSkillPath, 'utf-8');
    }
    return { contents: [{ uri: uri.href, mimeType: 'text/markdown', text: skillMd }] };
  }
);

// 1. Skills, 188-Effect Documentary Library & 15 Bilingual Caption Kits
server.tool(
  'skill_list_blueprints',
  'List all 12 built-in MotionForge motion-graphics skills and 6 art-direction presets.',
  {},
  async () => ok({ skills: BUILTIN_SKILLS, artPresets: Object.keys(ART_DIRECTION_PRESETS) })
);

server.tool(
  'library_search_effects',
  'Search the 188-effect Documentary Effects Library by category (openings, transitions, motion-graphics, typography, maps, charts, archive, camera, vfx, compositing, layouts, grading, sound), keyword query, or difficulty.',
  {
    category: z.string().optional(),
    query: z.string().optional(),
    difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional(),
  },
  async ({ category, query, difficulty }) => {
    let list = DOCUMENTARY_EFFECTS;
    if (category) list = list.filter((e) => e.category === category);
    if (difficulty) list = list.filter((e) => e.difficulty === difficulty);
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(
        (e) =>
          e.id.toLowerCase().includes(q) ||
          e.title.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q)
      );
    }
    return ok({
      totalMatching: list.length,
      categories: EFFECT_CATEGORIES,
      effects: list.slice(0, 40).map((e) => ({
        id: e.id,
        category: e.category,
        title: e.title,
        difficulty: e.difficulty,
        description: e.description,
      })),
    });
  }
);

server.tool(
  'library_apply_effect',
  'Apply any effect from the 188-effect Documentary Effects Library by ID (e.g. OPN-01, TRN-11, MGR-03, TYP-06, MAP-02, INF-04, ARC-05, CAM-10) directly onto a scene. Live-syncs to Studio UI.',
  {
    projectId: z.string(),
    effectId: z.string(),
    sceneIndex: z.number().int().min(0).default(0),
    overrides: z.record(z.any()).optional(),
  },
  async ({ projectId, effectId, sceneIndex, overrides }) =>
    ok(
      await api(`/api/projects/${projectId}/effects/apply`, {
        method: 'POST',
        body: JSON.stringify({ effectId, sceneIndex, overrides }),
      })
    )
);

server.tool(
  'caption_kit_list',
  'List all 15 built-in bilingual (English + Bangla) historical & editorial Caption Kits.',
  {},
  async () =>
    ok({
      total: CAPTION_KITS.length,
      kits: CAPTION_KITS.map((k) => ({
        id: k.id,
        nameEn: k.nameEn,
        nameBn: k.nameBn,
        era: k.era,
        sampleEn: `${k.sampleSmallEn} — ${k.sampleMainEn}`,
        sampleBn: `${k.sampleSmallBn} — ${k.sampleMainBn}`,
        useCases: k.useCases,
      })),
    })
);

server.tool(
  'caption_kit_add',
  'Drop a styled bilingual (English or Bangla) historical Caption Kit title card onto a scene.',
  {
    projectId: z.string(),
    sceneIndex: z.number().int().min(0).default(0),
    kitId: z.string().default('first-press-1778'),
    lang: z.enum(['en', 'bn']).default('en'),
    smallLine: z.string().optional(),
    mainWord: z.string(),
    texture: z.string().default('kit'),
    background: z.string().default('kit'),
    fullFrame: z.boolean().default(true),
    startTime: z.number().min(0).default(0.2),
    endTime: z.number().min(0).default(4.5),
  },
  async ({ projectId, sceneIndex, kitId, lang, smallLine, mainWord, texture, background, fullFrame, startTime, endTime }) => {
    const proj = await api<MotionProject>(`/api/projects/${projectId}`);
    const sc = proj.scenes[sceneIndex];
    if (!sc) throw new Error(`Scene ${sceneIndex} not found`);
    const id = `fx-kit-${Date.now().toString(36).slice(-4)}`;
    sc.fxLayers.push({
      id,
      type: 'caption-kit',
      label: `Caption Kit: ${mainWord}`,
      enabled: true,
      worldAnchored: !fullFrame,
      ux: 0.5,
      uy: 0.5,
      scale: 1,
      rotationDeg: 0,
      startTime,
      endTime,
      enterDur: 0.6,
      exitDur: 0.35,
      easing: 'easeOutExpo',
      color: proj.artDirection.primaryAccent,
      secondaryColor: proj.artDirection.secondaryAccent,
      opacity: 1,
      blendMode: 'source-over',
      params: { kitId, lang, smallLine: smallLine ?? '', mainWord, texture, background, fullFrame },
    });
    await api(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    return ok({ layerId: id, kitId, lang, mainWord });
  }
);

// 2. Project Lifecycle
server.tool('project_list', 'List all MotionForge Studio projects.', {}, async () =>
  ok(await api('/api/projects'))
);

server.tool(
  'project_create',
  'Create a new motion graphics project from one of the 12 built-in skill blueprints. Live-syncs to Studio UI.',
  {
    name: z.string(),
    skillBlueprint: SkillIdSchema.default('cinematic-motion-doc'),
    description: z.string().optional(),
  },
  async ({ name, skillBlueprint, description }) =>
    ok(await api('/api/projects', { method: 'POST', body: JSON.stringify({ name, skillBlueprint, description }) }))
);

server.tool(
  'project_get',
  'Get the full MotionProject scene graph JSON for a project.',
  { projectId: z.string() },
  async ({ projectId }) => ok(await api(`/api/projects/${projectId}`))
);

server.tool(
  'project_delete',
  'Delete a MotionForge project by ID.',
  { projectId: z.string() },
  async ({ projectId }) => ok(await api(`/api/projects/${projectId}`, { method: 'DELETE' }))
);

server.tool(
  'project_undo',
  'Undo the last edit on a project.',
  { projectId: z.string() },
  async ({ projectId }) => ok(await api(`/api/projects/${projectId}/undo`, { method: 'POST' }))
);

server.tool(
  'project_redo',
  'Redo a previously undone edit on a project.',
  { projectId: z.string() },
  async ({ projectId }) => ok(await api(`/api/projects/${projectId}/redo`, { method: 'POST' }))
);

server.tool(
  'scratch_list_and_import',
  'List existing video projects in ~/.gemini/antigravity/scratch or import one by slug into MotionForge Studio.',
  { importSlug: z.string().optional() },
  async ({ importSlug }) => {
    if (importSlug) {
      return ok(await api('/api/scratch/import', { method: 'POST', body: JSON.stringify({ slug: importSlug }) }));
    }
    return ok(await api('/api/scratch'));
  }
);

// 3. Scenes, Plates & Coordinate Grounding
server.tool(
  'scene_add',
  'Append a new scene to a project with default 3-angle 2.5D camera track.',
  {
    projectId: z.string(),
    title: z.string(),
    durationSec: z.number().min(1).default(12),
    transition: z.enum(['light-leak', 'whip-cut', 'crossfade', 'hard-cut']).default('light-leak'),
    handheldAmp: z.number().min(0).max(2).default(0.65),
  },
  async ({ projectId, title, durationSec, transition, handheldAmp }) => {
    const proj = await api<MotionProject>(`/api/projects/${projectId}`);
    const idx = proj.scenes.length;
    const startTime = idx === 0 ? 0 : proj.scenes[idx - 1].endTime;
    const endTime = Number((startTime + durationSec).toFixed(3));
    proj.scenes.push({
      id: `scene-${idx}`,
      index: idx,
      title,
      startTime,
      endTime,
      backgroundColor: proj.artDirection.background,
      handheldAmp,
      transition,
      cameraTrack: [
        { id: `c${idx}-0`, t: 0, ux: 0.48, uy: 0.5, zoom: 1.06, tiltDeg: -1.4, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.65, shakeImpulse: 0 },
        { id: `c${idx}-1`, t: Number((durationSec * 0.35).toFixed(2)), ux: 0.55, uy: 0.47, zoom: 1.22, tiltDeg: 1.7, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.78, shakeImpulse: 0.35 },
        { id: `c${idx}-2`, t: Number((durationSec * 0.7).toFixed(2)), ux: 0.45, uy: 0.53, zoom: 1.15, tiltDeg: -1.2, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.7, shakeImpulse: 0 },
      ],
      fxLayers: [],
    });
    proj.duration = Math.max(proj.duration, endTime);
    const saved = await api<MotionProject>(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    return ok({ sceneIndex: idx, totalScenes: saved.scenes.length, duration: saved.duration });
  }
);

server.tool(
  'scene_set_plate',
  'Attach a local image file (e.g. from image-generator) as the photographic cinema plate for a scene.',
  {
    projectId: z.string(),
    sceneIndex: z.number().int().min(0),
    sourcePath: z.string(),
  },
  async ({ projectId, sceneIndex, sourcePath }) =>
    ok(
      await api(`/api/projects/${projectId}/scenes/${sceneIndex}/plate`, {
        method: 'POST',
        body: JSON.stringify({ sourcePath }),
      })
    )
);

server.tool(
  'scene_render_coord_grid',
  'Render a scene plate with a calibrated 0.0-1.0 (ux, uy) coordinate grid overlay and return the JPEG path for visual inspection via read_file.',
  {
    projectId: z.string(),
    sceneIndex: z.number().int().min(0),
  },
  async ({ projectId, sceneIndex }) =>
    ok(await api(`/api/projects/${projectId}/qa/grid`, { method: 'POST', body: JSON.stringify({ sceneIndex }) }))
);

// 4. Art Direction & 2.5D Camera
server.tool(
  'art_direction_apply',
  'Apply an art-direction preset (kodachrome-35mm, kinetic-sharp, noir-tungsten, cold-war-phosphor, editorial-clean, cyber-signal) and optional overrides.',
  {
    projectId: z.string(),
    preset: ArtDirectionPresetIdSchema,
    filmGrain: z.number().min(0).max(1).optional(),
    vignette: z.number().min(0).max(1).optional(),
    lightLeaks: z.boolean().optional(),
    enforceNonBottomSubtitles: z.boolean().optional(),
  },
  async ({ projectId, preset, filmGrain, vignette, lightLeaks, enforceNonBottomSubtitles }) => {
    const proj = await api<MotionProject>(`/api/projects/${projectId}`);
    proj.artDirection = {
      ...ART_DIRECTION_PRESETS[preset],
      ...(filmGrain !== undefined ? { filmGrain } : {}),
      ...(vignette !== undefined ? { vignette } : {}),
      ...(lightLeaks !== undefined ? { lightLeaks } : {}),
      ...(enforceNonBottomSubtitles !== undefined ? { enforceNonBottomSubtitles } : {}),
    };
    const saved = await api<MotionProject>(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    return ok({ artDirection: saved.artDirection });
  }
);

server.tool(
  'camera_set_track',
  'Set exact 2.5D camera keyframes (ux, uy, zoom, tiltDeg, whipDur, easing, shakeImpulse) for a scene.',
  {
    projectId: z.string(),
    sceneIndex: z.number().int().min(0),
    keyframes: z.array(
      z.object({
        t: z.number().min(0),
        ux: z.number().min(0).max(1).default(0.5),
        uy: z.number().min(0).max(1).default(0.5),
        zoom: z.number().min(0.8).max(3.5).default(1.12),
        tiltDeg: z.number().min(-12).max(12).default(0),
        whipDur: z.number().min(0.05).max(3).default(0.45),
        easing: z.enum(['linear', 'easeOutExpo', 'easeInOutCubic', 'easeOutBack', 'springPop', 'cubicBezier']).default('easeOutExpo'),
        whipBlur: z.number().min(0).max(1).default(0.7),
        shakeImpulse: z.number().min(0).max(2).default(0),
      })
    ),
  },
  async ({ projectId, sceneIndex, keyframes }) => {
    const proj = await api<MotionProject>(`/api/projects/${projectId}`);
    const sc = proj.scenes[sceneIndex];
    if (!sc) throw new Error(`Scene ${sceneIndex} not found`);
    sc.cameraTrack = keyframes.map((k, i) => ({ ...k, id: `cam-${sceneIndex}-${i}` }));
    await api(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    return ok({ sceneIndex, keyframes: sc.cameraTrack.length });
  }
);

// 5. Procedural In-Image FX, Charts, Custom JS & Signal Run
server.tool(
  'fx_add_layer',
  'Add a live procedural FX widget (callout-pin, stamp-slam, redaction-bar, detective-string, radar-hud, energy-arc, blueprint-caliper, voice-oscilloscope, analog-gauge, inventory-matrix, spinning-rotor, animated-chart, infographic-card, lower-third-strap, code-terminal, custom-js) to a scene.',
  {
    projectId: z.string(),
    sceneIndex: z.number().int().min(0),
    type: FXTypeSchema,
    label: z.string().default('FX Layer'),
    worldAnchored: z.boolean().default(true),
    ux: z.number().min(0).max(1).default(0.5),
    uy: z.number().min(0).max(1).default(0.5),
    ux2: z.number().min(0).max(1).optional(),
    uy2: z.number().min(0).max(1).optional(),
    scale: z.number().min(0.2).max(4).default(1),
    rotationDeg: z.number().min(-180).max(180).default(0),
    startTime: z.number().min(0).default(0.3),
    endTime: z.number().min(0).default(999),
    color: z.string().default('#3CF0FF'),
    secondaryColor: z.string().default('#FFB82E'),
    blendMode: z.enum(['source-over', 'screen', 'lighter', 'multiply']).default('source-over'),
    params: z.record(z.any()).default({}),
    customCode: z.string().optional(),
  },
  async (input) => {
    const proj = await api<MotionProject>(`/api/projects/${input.projectId}`);
    const sc = proj.scenes[input.sceneIndex];
    if (!sc) throw new Error(`Scene ${input.sceneIndex} not found`);
    const id = `fx-${input.type}-${Date.now().toString(36).slice(-4)}`;
    sc.fxLayers.push({
      id,
      type: input.type,
      label: input.label,
      enabled: true,
      worldAnchored: input.worldAnchored,
      ux: input.ux,
      uy: input.uy,
      ux2: input.ux2,
      uy2: input.uy2,
      scale: input.scale,
      rotationDeg: input.rotationDeg,
      startTime: input.startTime,
      endTime: input.endTime,
      enterDur: input.type === 'stamp-slam' ? 0.28 : 0.45,
      exitDur: 0.3,
      easing: input.type === 'stamp-slam' ? 'easeOutExpo' : 'springPop',
      color: input.color,
      secondaryColor: input.secondaryColor,
      opacity: 1,
      blendMode: input.blendMode,
      params: input.params,
      customCode: input.customCode,
    });
    await api(`/api/projects/${input.projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    return ok({ layerId: id, sceneIndex: input.sceneIndex });
  }
);

server.tool(
  'fx_update_layer',
  'Update properties (ux, uy, scale, timing, color, params, customCode, enabled) of an existing FX layer.',
  {
    projectId: z.string(),
    sceneIndex: z.number().int().min(0),
    layerId: z.string(),
    patch: z.record(z.any()),
  },
  async ({ projectId, sceneIndex, layerId, patch }) => {
    const proj = await api<MotionProject>(`/api/projects/${projectId}`);
    const sc = proj.scenes[sceneIndex];
    if (!sc) throw new Error(`Scene ${sceneIndex} not found`);
    const idx = sc.fxLayers.findIndex((l) => l.id === layerId);
    if (idx < 0) throw new Error(`FX layer not found: ${layerId}`);
    sc.fxLayers[idx] = { ...sc.fxLayers[idx], ...patch, id: layerId };
    await api(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    return ok({ updated: sc.fxLayers[idx] });
  }
);

server.tool(
  'fx_delete_layer',
  'Remove an FX layer from a scene.',
  {
    projectId: z.string(),
    sceneIndex: z.number().int().min(0),
    layerId: z.string(),
  },
  async ({ projectId, sceneIndex, layerId }) => {
    const proj = await api<MotionProject>(`/api/projects/${projectId}`);
    const sc = proj.scenes[sceneIndex];
    if (!sc) throw new Error(`Scene ${sceneIndex} not found`);
    sc.fxLayers = sc.fxLayers.filter((l) => l.id !== layerId);
    await api(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    return ok({ ok: true, remaining: sc.fxLayers.length });
  }
);

server.tool(
  'signal_run_configure',
  'Configure the 3D Signal Run flying-TV reel words (5 opening words, 4 gate messages, 4 studio labels, action label, and final 4-letter TV rack keyword).',
  {
    projectId: z.string(),
    openingWords: z.array(z.string()).length(5).optional(),
    gateMessages: z.array(z.string()).length(4).optional(),
    studioLabels: z.array(z.string()).length(4).optional(),
    actionLabel: z.string().optional(),
    finalKeyword: z.string().optional(),
  },
  async ({ projectId, openingWords, gateMessages, studioLabels, actionLabel, finalKeyword }) => {
    const proj = await api<MotionProject>(`/api/projects/${projectId}`);
    proj.signalRun = {
      openingWords: openingWords ?? proj.signalRun?.openingWords ?? ['WATCH', 'THIS', 'WORLD', 'WAKE', 'UP'],
      gateMessages: gateMessages ?? proj.signalRun?.gateMessages ?? ['SIGNAL LOCKED', 'FREQUENCY LIVE', 'ZERO LATENCY', 'OVERRIDE'],
      studioLabels: studioLabels ?? proj.signalRun?.studioLabels ?? ['CAM 01', 'V-SYNC', 'CRT-ARRAY', 'MASTER'],
      actionLabel: actionLabel ?? proj.signalRun?.actionLabel ?? 'COMMENT',
      finalKeyword: finalKeyword ?? proj.signalRun?.finalKeyword ?? 'CODE',
    };
    await api(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    return ok({ signalRun: proj.signalRun });
  }
);

server.tool(
  'repo_extract_facts',
  'Extract real project name, description, scripts, and README highlights from a local repository to drive a repo-launch-video.',
  { repoPath: z.string() },
  async ({ repoPath }) => {
    const pkgPath = join(repoPath, 'package.json');
    const readmePath = join(repoPath, 'README.md');
    const pkg = existsSync(pkgPath) ? JSON.parse(readFileSync(pkgPath, 'utf-8')) : null;
    const readme = existsSync(readmePath) ? readFileSync(readmePath, 'utf-8').slice(0, 3500) : '';
    return ok({
      repoPath,
      packageName: pkg?.name,
      version: pkg?.version,
      description: pkg?.description,
      scripts: pkg?.scripts,
      readmeExcerpt: readme,
    });
  }
);

// 6. Narration Phrases, Kinetic Subtitles, AI TTS & Audio Mastering
server.tool(
  'phrases_set_script',
  'Set narration phrases (sceneIndex, voice text, non-bottom subtitle zone), display numeral substitutions, and highlight keywords, then rebuild kinetic subtitle clusters.',
  {
    projectId: z.string(),
    phrases: z.array(
      z.object({
        id: z.string(),
        sceneIndex: z.number().int().min(0),
        voice: z.string(),
        displayText: z.string().optional(),
        zone: SubtitleZoneSchema.default('top-left'),
      })
    ),
    displaySubs: z.array(z.tuple([z.string(), z.string()])).optional(),
    highlightRed: z.array(z.string()).optional(),
    highlightCyan: z.array(z.string()).optional(),
    highlightGold: z.array(z.string()).optional(),
  },
  async ({ projectId, phrases, displaySubs, highlightRed, highlightCyan, highlightGold }) => {
    const proj = await api<MotionProject>(`/api/projects/${projectId}`);
    let cur = proj.audio.introGap;
    proj.phrases = phrases.map((p) => {
      const estDur = Math.max(1.8, p.voice.split(/\s+/).length * 0.38);
      const start = Number(cur.toFixed(3));
      const end = Number((cur + estDur).toFixed(3));
      cur = end + proj.audio.phraseGap;
      return { ...p, start, dur: Number(estDur.toFixed(3)), end };
    });
    if (displaySubs) proj.displaySubs = displaySubs;
    if (highlightRed) proj.highlightKeywords.red = highlightRed;
    if (highlightCyan) proj.highlightKeywords.cyan = highlightCyan;
    if (highlightGold) proj.highlightKeywords.gold = highlightGold;
    proj.subtitleClusters = buildKineticSubtitleClusters(
      proj.phrases,
      proj.displaySubs,
      proj.highlightKeywords,
      proj.artDirection
    );
    const saved = await api<MotionProject>(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    return ok({ phraseCount: saved.phrases.length, clusterCount: saved.subtitleClusters.length });
  }
);

server.tool('tts_list_voices', 'List all available EasyVoice kokoro-82m and edge-tts neural voices.', {}, async () =>
  ok(await api('/api/tts/voices'))
);

server.tool(
  'tts_synthesize',
  'Synthesize phrase-locked AI TTS narration (hash-cached per phrase), ripple scene cuts, and lock kinetic subtitle timestamps.',
  {
    projectId: z.string(),
    voice: z.string().optional(),
    speed: z.number().min(0.7).max(1.5).optional(),
    provider: z.enum(['easyvoice-kokoro', 'edge-tts']).optional(),
    force: z.boolean().default(false),
  },
  async ({ projectId, voice, speed, provider, force }) => {
    if (voice || speed || provider) {
      const proj = await api<MotionProject>(`/api/projects/${projectId}`);
      if (voice) proj.audio.voice = voice;
      if (speed) proj.audio.speed = speed;
      if (provider) proj.audio.ttsProvider = provider;
      await api(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    }
    const updated = await api<MotionProject>(`/api/projects/${projectId}/tts/synthesize`, {
      method: 'POST',
      body: JSON.stringify({ force }),
    });
    return ok({
      duration: updated.duration,
      phrases: updated.phrases.map((p) => ({ id: p.id, start: p.start, end: p.end, dur: p.dur })),
      scenes: updated.scenes.map((s) => ({ index: s.index, startTime: s.startTime, endTime: s.endTime })),
    });
  }
);

server.tool(
  'audio_mix_master',
  'Synthesize procedural score + frame-locked whip/stamp SFX + 30fps voice_env.json + sidechain-ducked master_mix.wav.',
  {
    projectId: z.string(),
    scoreStyle: z.enum(['thriller-120bpm', 'ambient-pulse', 'saas-uplift', 'dark-cyber', 'none']).optional(),
    scoreBpm: z.number().min(60).max(180).optional(),
    duckingDepth: z.number().min(0).max(0.95).optional(),
  },
  async ({ projectId, scoreStyle, scoreBpm, duckingDepth }) => {
    if (scoreStyle || scoreBpm || duckingDepth !== undefined) {
      const proj = await api<MotionProject>(`/api/projects/${projectId}`);
      if (scoreStyle) proj.audio.scoreStyle = scoreStyle;
      if (scoreBpm) proj.audio.scoreBpm = scoreBpm;
      if (duckingDepth !== undefined) proj.audio.duckingDepth = duckingDepth;
      await api(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(proj) });
    }
    return ok(await api(`/api/projects/${projectId}/audio/mix`, { method: 'POST' }));
  }
);

// 7. Automated Visual QA & Video Export
server.tool(
  'qa_run_visual_audit',
  'Render 8 stills + 4x2 contact sheet and run automated layout/clipping/overlap/non-bottom-subtitle QA checks.',
  {
    projectId: z.string(),
    timestamps: z.array(z.number()).optional(),
  },
  async ({ projectId, timestamps }) =>
    ok(await api(`/api/projects/${projectId}/qa/audit`, { method: 'POST', body: JSON.stringify({ timestamps }) }))
);

server.tool(
  'render_export_video',
  'Start a full video export job (mp4_bt709, webm_alpha, prores_4444, or gif). Returns jobId.',
  {
    projectId: z.string(),
    format: z.enum(['mp4_bt709', 'webm_alpha', 'prores_4444', 'gif']).default('mp4_bt709'),
  },
  async ({ projectId, format }) =>
    ok(await api(`/api/projects/${projectId}/render`, { method: 'POST', body: JSON.stringify({ format }) }))
);

server.tool(
  'render_job_status',
  'Check the progress and output file path of a render job.',
  { jobId: z.string() },
  async ({ jobId }) => ok(await api(`/api/jobs/${jobId}`))
);

server.tool(
  'review_list_comments',
  'List all Draw-on-Frame visual review comments placed by the user (includes frame, timeSec, note text, and annotatedImagePath JPEG showing the user pen markings for inspection via read_file).',
  {
    projectId: z.string(),
    onlyOpen: z.boolean().default(true),
  },
  async ({ projectId, onlyOpen }) => {
    const data = await api<{ comments: any[] }>(`/api/projects/${projectId}/comments`);
    const list = onlyOpen ? data.comments.filter((c) => c.status === 'open') : data.comments;
    return ok({ projectId, count: list.length, comments: list });
  }
);

server.tool(
  'review_resolve_comment',
  'Mark a user Draw-on-Frame review comment as resolved after applying the requested visual edit.',
  {
    projectId: z.string(),
    commentId: z.string(),
  },
  async ({ projectId, commentId }) =>
    ok(await api(`/api/projects/${projectId}/comments/${commentId}/resolve`, { method: 'POST', body: '{}' }))
);

const transport = new StdioServerTransport();
await server.connect(transport);
