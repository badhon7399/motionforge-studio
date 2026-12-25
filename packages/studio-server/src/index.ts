import http from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  ART_DIRECTION_PRESETS,
  BUILTIN_SKILLS,
  buildKineticSubtitleClusters,
  CAPTION_KITS,
  DOCUMENTARY_EFFECTS,
  EFFECT_CATEGORIES,
  MotionProjectSchema,
  type SkillId,
} from '@motionforge/shared';
import {
  ASSETS_DIR,
  COMPOSITOR_DIST,
  FONTS_DIR,
  PROJECTS_DIR,
  STUDIO_UI_DIST,
  WORKSPACE_ROOT,
} from './paths.js';
import {
  createProject,
  deleteProject,
  getProjectDir,
  importScratchProject,
  listProjects,
  listScratchImportables,
  loadProject,
  redoProject,
  saveProject,
  undoProject,
} from './projectStore.js';
import { buildProjectAudioMix, listTTSVoices, synthesizeProjectTTS } from './audioBridge.js';
import {
  buildRenderHarnessHtml,
  getRenderJob,
  listRenderJobs,
  renderCoordinateGridStill,
  runVisualQA,
  startExportJob,
  type ExportFormat,
} from './renderEngine.js';

const PORT = Number(process.env.MOTIONFORGE_PORT || 4322);
const BASE_URL = `http://127.0.0.1:${PORT}`;

const app = express();
app.use(cors());
app.use(express.json({ limit: '25mb' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const clients = new Set<WebSocket>();

function broadcast(event: string, payload: unknown) {
  const msg = JSON.stringify({ event, payload, ts: Date.now() });
  for (const ws of clients) {
    if (ws.readyState === ws.OPEN) ws.send(msg);
  }
}

wss.on('connection', (ws) => {
  clients.add(ws);
  ws.send(JSON.stringify({ event: 'connected', payload: { port: PORT } }));
  ws.on('close', () => clients.delete(ws));
});

// Static assets: fonts, demo plates/GeoJSON, project media, isomorphic compositor ESM modules
app.use('/assets', express.static(ASSETS_DIR));
app.use('/assets/fonts', express.static(FONTS_DIR));
app.use('/projects', express.static(PROJECTS_DIR));
app.use('/__shared', express.static(resolve(WORKSPACE_ROOT, 'packages/shared/dist')));
app.use('/__compositor', express.static(COMPOSITOR_DIST));

// Headless Chromium Render Harness
app.get('/__render_harness/:id', (req, res) => {
  res.type('html').send(buildRenderHarnessHtml(req.params.id));
});

// Health & Metadata
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, name: 'MotionForge Studio Server', port: PORT, skills: BUILTIN_SKILLS.length });
});

app.get('/api/skills', (_req, res) => {
  res.json({ skills: BUILTIN_SKILLS, artPresets: ART_DIRECTION_PRESETS });
});

app.get('/api/library/effects', (_req, res) => {
  res.json({ categories: EFFECT_CATEGORIES, effects: DOCUMENTARY_EFFECTS, total: DOCUMENTARY_EFFECTS.length });
});

app.get('/api/library/caption-kits', (_req, res) => {
  res.json({ kits: CAPTION_KITS, total: CAPTION_KITS.length });
});

app.post('/api/projects/:id/effects/apply', (req, res) => {
  try {
    const proj = loadProject(String(req.params.id));
    const { effectId, sceneIndex = 0, overrides = {} } = req.body as {
      effectId: string;
      sceneIndex?: number;
      overrides?: Record<string, unknown>;
    };
    const eff = DOCUMENTARY_EFFECTS.find((e) => e.id.toUpperCase() === String(effectId).toUpperCase());
    if (!eff) return res.status(404).json({ error: `Effect not found: ${effectId}` });
    const sc = proj.scenes[sceneIndex] ?? proj.scenes[0];
    if (!sc) return res.status(404).json({ error: `Scene ${sceneIndex} not found` });

    const r = eff.applyRecipe;
    let addedLayerId: string | undefined;

    if (r.transition) sc.transition = r.transition;
    if (r.artPreset) proj.artDirection = { ...ART_DIRECTION_PRESETS[r.artPreset] };
    if (r.scoreStyle) proj.audio.scoreStyle = r.scoreStyle;

    if (r.cameraAction) {
      const dur = Math.max(2, sc.endTime - sc.startTime);
      if (r.cameraAction === 'slow-push') {
        sc.cameraTrack = [
          { id: `c-${Date.now()}-0`, t: 0, ux: 0.5, uy: 0.5, zoom: 1.02, tiltDeg: 0, whipDur: 0.4, easing: 'easeInOutCubic', whipBlur: 0, shakeImpulse: 0 },
          { id: `c-${Date.now()}-1`, t: 0.2, ux: 0.5, uy: 0.5, zoom: 1.18, tiltDeg: 0.4, whipDur: dur * 0.85, easing: 'easeInOutCubic', whipBlur: 0, shakeImpulse: 0 },
        ];
      } else if (r.cameraAction === 'pull-back') {
        sc.cameraTrack = [
          { id: `c-${Date.now()}-0`, t: 0, ux: 0.5, uy: 0.5, zoom: 1.32, tiltDeg: 0, whipDur: 0.4, easing: 'easeOutExpo', whipBlur: 0, shakeImpulse: 0 },
          { id: `c-${Date.now()}-1`, t: 0.2, ux: 0.5, uy: 0.5, zoom: 1.0, tiltDeg: 0, whipDur: dur * 0.8, easing: 'easeInOutCubic', whipBlur: 0, shakeImpulse: 0 },
        ];
      } else if (r.cameraAction === 'impact-shake') {
        sc.cameraTrack.push({
          id: `c-${Date.now()}-shk`,
          t: Number((dur * 0.4).toFixed(2)),
          ux: 0.5,
          uy: 0.5,
          zoom: 1.24,
          tiltDeg: -2.2,
          whipDur: 0.35,
          easing: 'easeOutExpo',
          whipBlur: 0.85,
          shakeImpulse: 1.4,
        });
      } else if (r.cameraAction === 'handheld-drift') {
        sc.handheldAmp = 1.25;
      } else {
        sc.cameraTrack.push({
          id: `c-${Date.now()}-whp`,
          t: Number((dur * 0.45).toFixed(2)),
          ux: 0.56,
          uy: 0.46,
          zoom: 1.28,
          tiltDeg: 2.2,
          whipDur: 0.42,
          easing: 'easeOutExpo',
          whipBlur: 0.9,
          shakeImpulse: 0.5,
        });
      }
    }

    if (r.fxType) {
      addedLayerId = `fx-${eff.id.toLowerCase()}-${Date.now().toString(36).slice(-4)}`;
      sc.fxLayers.push({
        id: addedLayerId,
        type: r.fxType,
        label: `${eff.id}: ${eff.title}`,
        enabled: true,
        worldAnchored: r.worldAnchored ?? true,
        ux: r.fxType === 'lower-third-strap' ? 0.08 : 0.5,
        uy: r.fxType === 'lower-third-strap' ? 0.8 : 0.52,
        ux2: 0.72,
        uy2: 0.42,
        scale: 1,
        rotationDeg: r.fxType === 'stamp-slam' ? -8 : 0,
        startTime: 0.4,
        endTime: Math.max(2, sc.endTime - sc.startTime - 0.2),
        enterDur: r.fxType === 'stamp-slam' ? 0.28 : 0.48,
        exitDur: 0.3,
        easing: r.fxType === 'stamp-slam' ? 'easeOutExpo' : 'springPop',
        color: r.fxColor || proj.artDirection.primaryAccent,
        secondaryColor: proj.artDirection.secondaryAccent,
        opacity: 1,
        blendMode: r.fxType === 'energy-arc' || r.fxType === 'radar-hud' ? 'screen' : 'source-over',
        params: { ...(r.fxParams || {}), ...overrides },
      });
    }

    const saved = saveProject(proj);
    broadcast('project:updated', saved);
    res.json({ project: saved, appliedEffect: eff.id, addedLayerId });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.get('/api/tts/voices', async (_req, res) => {
  try {
    res.json(await listTTSVoices());
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Projects CRUD & Undo/Redo
app.get('/api/projects', (_req, res) => {
  res.json({ projects: listProjects() });
});

app.post('/api/projects', (req, res) => {
  try {
    const { name, skillBlueprint, description } = req.body as {
      name?: string;
      skillBlueprint?: SkillId;
      description?: string;
    };
    const proj = createProject({
      name: name || 'Untitled Motion Project',
      skillBlueprint: skillBlueprint || 'cinematic-motion-doc',
      description,
    });
    broadcast('project:created', proj);
    res.status(201).json(proj);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.get('/api/projects/:id', (req, res) => {
  try {
    res.json(loadProject(req.params.id));
  } catch (e: any) {
    res.status(404).json({ error: e.message });
  }
});

app.put('/api/projects/:id', (req, res) => {
  try {
    const parsed = MotionProjectSchema.parse({ ...req.body, id: req.params.id });
    const saved = saveProject(parsed);
    broadcast('project:updated', saved);
    res.json(saved);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.delete('/api/projects/:id', (req, res) => {
  try {
    deleteProject(req.params.id);
    broadcast('project:deleted', { id: req.params.id });
    res.json({ ok: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/projects/:id/undo', (req, res) => {
  try {
    const proj = undoProject(req.params.id);
    broadcast('project:updated', proj);
    res.json(proj);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/projects/:id/redo', (req, res) => {
  try {
    const proj = redoProject(req.params.id);
    broadcast('project:updated', proj);
    res.json(proj);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Scratch Importer
app.get('/api/scratch', (_req, res) => {
  res.json({ items: listScratchImportables() });
});

app.post('/api/scratch/import', (req, res) => {
  try {
    const { slug } = req.body as { slug: string };
    const proj = importScratchProject(slug);
    broadcast('project:created', proj);
    res.status(201).json(proj);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Plate Image Upload (from UI or local file copy)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
app.post('/api/projects/:id/scenes/:sceneIndex/plate', upload.single('file'), (req, res) => {
  try {
    const proj = loadProject(String(req.params.id));
    const idx = Number(req.params.sceneIndex);
    const scene = proj.scenes[idx];
    if (!scene) return res.status(404).json({ error: `Scene ${idx} not found` });

    const platesDir = join(getProjectDir(proj.id), 'plates');
    mkdirSync(platesDir, { recursive: true });

    let filename = `s${idx}.jpg`;
    if (req.file) {
      const ext = extname(req.file.originalname) || '.jpg';
      filename = `s${idx}_${Date.now().toString(36)}${ext}`;
      writeFileSync(join(platesDir, filename), req.file.buffer);
    } else if (req.body?.sourcePath && existsSync(req.body.sourcePath)) {
      const ext = extname(req.body.sourcePath) || '.jpg';
      filename = `s${idx}_${Date.now().toString(36)}${ext}`;
      writeFileSync(join(platesDir, filename), readFileSync(req.body.sourcePath));
    } else {
      return res.status(400).json({ error: 'Provide multipart file or body.sourcePath' });
    }

    scene.platePath = `plates/${filename}`;
    const saved = saveProject(proj);
    broadcast('project:updated', saved);
    res.json({ project: saved, platePath: scene.platePath });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Rebuild Kinetic Subtitles from current phrases
app.post('/api/projects/:id/subtitles/rebuild', (req, res) => {
  try {
    const proj = loadProject(req.params.id);
    proj.subtitleClusters = buildKineticSubtitleClusters(
      proj.phrases,
      proj.displaySubs,
      proj.highlightKeywords,
      proj.artDirection
    );
    const saved = saveProject(proj);
    broadcast('project:updated', saved);
    res.json(saved);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// AI TTS Synthesis + Ripple Timeline
app.post('/api/projects/:id/tts/synthesize', async (req, res) => {
  try {
    const updated = await synthesizeProjectTTS(req.params.id, { force: Boolean(req.body?.force) });
    broadcast('project:updated', updated);
    res.json(updated);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Procedural Score + SFX + Sidechain Mastering
app.post('/api/projects/:id/audio/mix', async (req, res) => {
  try {
    const result = await buildProjectAudioMix(req.params.id);
    broadcast('project:updated', result.project);
    res.json(result);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Visual Grounding Grid Overlay + 8-Still Automated QA
app.post('/api/projects/:id/qa/grid', async (req, res) => {
  try {
    const sceneIndex = Number(req.body?.sceneIndex ?? 0);
    const result = await renderCoordinateGridStill(req.params.id, sceneIndex, BASE_URL);
    res.json(result);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/projects/:id/qa/audit', async (req, res) => {
  try {
    const timestamps = Array.isArray(req.body?.timestamps) ? req.body.timestamps : undefined;
    const report = await runVisualQA(req.params.id, timestamps, BASE_URL);
    broadcast('qa:completed', report);
    res.json(report);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Video Rendering & Export Jobs
app.post('/api/projects/:id/render', (req, res) => {
  try {
    const format: ExportFormat = req.body?.format || 'mp4_bt709';
    const job = startExportJob(req.params.id, format, BASE_URL, (j) => {
      broadcast('render:progress', j);
    });
    res.status(202).json(job);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.get('/api/jobs', (req, res) => {
  res.json({ jobs: listRenderJobs(req.query.projectId ? String(req.query.projectId) : undefined) });
});

app.get('/api/jobs/:jobId', (req, res) => {
  const job = getRenderJob(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});

// Frame-by-Frame Pen Draw Review Comments (Synced with Antigravity MCP!)
app.get('/api/projects/:id/comments', (req, res) => {
  try {
    const cPath = join(getProjectDir(String(req.params.id)), 'review', 'comments.json');
    const comments = existsSync(cPath) ? JSON.parse(readFileSync(cPath, 'utf-8')) : [];
    res.json({ comments });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/projects/:id/comments', (req, res) => {
  try {
    const pid = String(req.params.id);
    const revDir = join(getProjectDir(pid), 'review');
    mkdirSync(revDir, { recursive: true });
    const cPath = join(revDir, 'comments.json');
    const comments: any[] = existsSync(cPath) ? JSON.parse(readFileSync(cPath, 'utf-8')) : [];

    const id = `cmt_${Date.now().toString(36)}`;
    const { frame, timeSec, sceneIndex, text, annotatedDataUrl } = req.body as {
      frame: number;
      timeSec: number;
      sceneIndex: number;
      text: string;
      annotatedDataUrl?: string;
    };

    let annotatedImagePath: string | undefined;
    if (annotatedDataUrl && annotatedDataUrl.startsWith('data:image/')) {
      const b64 = annotatedDataUrl.split(',')[1];
      annotatedImagePath = join(revDir, `${id}_f${frame}.jpg`);
      writeFileSync(annotatedImagePath, Buffer.from(b64, 'base64'));
    }

    const item = {
      id,
      frame,
      timeSec,
      sceneIndex,
      text,
      status: 'open',
      annotatedImagePath,
      annotatedUrl: annotatedImagePath ? `/projects/${pid}/review/${id}_f${frame}.jpg` : undefined,
      createdAt: new Date().toISOString(),
    };
    comments.unshift(item);
    writeFileSync(cPath, JSON.stringify(comments, null, 2), 'utf-8');
    broadcast('comments:updated', { projectId: pid, comments });
    res.status(201).json({ comment: item, comments });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/projects/:id/comments/:commentId/resolve', (req, res) => {
  try {
    const pid = String(req.params.id);
    const cPath = join(getProjectDir(pid), 'review', 'comments.json');
    const comments: any[] = existsSync(cPath) ? JSON.parse(readFileSync(cPath, 'utf-8')) : [];
    const updated = comments.map((c) =>
      c.id === req.params.commentId ? { ...c, status: req.body?.status || 'resolved' } : c
    );
    writeFileSync(cPath, JSON.stringify(updated, null, 2), 'utf-8');
    broadcast('comments:updated', { projectId: pid, comments: updated });
    res.json({ comments: updated });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Serve production built UI if available
if (existsSync(STUDIO_UI_DIST)) {
  app.use(express.static(STUDIO_UI_DIST));
  app.use((_req, res) => {
    res.sendFile(join(STUDIO_UI_DIST, 'index.html'));
  });
}

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[MotionForge Studio Server] Listening on ${BASE_URL}`);
});
