import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  buildKineticSubtitleClusters,
  createProjectFromBlueprint,
  MotionProjectSchema,
  slugify,
  type MotionProject,
  type PhraseItem,
  type SkillId,
} from '@motionforge/shared';
import { PROJECTS_DIR, SCRATCH_ROOT } from './paths.js';

export interface ProjectListItem {
  id: string;
  name: string;
  slug: string;
  skillBlueprint: SkillId;
  duration: number;
  width: number;
  height: number;
  updatedAt: string;
  sceneCount: number;
}

const undoStacks = new Map<string, string[]>();
const redoStacks = new Map<string, string[]>();

export function ensureProjectsDir() {
  mkdirSync(PROJECTS_DIR, { recursive: true });
}

export function getProjectDir(id: string): string {
  return join(PROJECTS_DIR, id);
}

export function getProjectJsonPath(id: string): string {
  return join(getProjectDir(id), 'project.mfg.json');
}

export function listProjects(): ProjectListItem[] {
  ensureProjectsDir();
  const entries = readdirSync(PROJECTS_DIR, { withFileTypes: true });
  const items: ProjectListItem[] = [];
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const jp = getProjectJsonPath(ent.name);
    if (!existsSync(jp)) continue;
    try {
      const raw = JSON.parse(readFileSync(jp, 'utf-8')) as MotionProject;
      items.push({
        id: raw.id,
        name: raw.name,
        slug: raw.slug,
        skillBlueprint: raw.skillBlueprint,
        duration: raw.duration,
        width: raw.width,
        height: raw.height,
        updatedAt: raw.updatedAt,
        sceneCount: raw.scenes?.length ?? 0,
      });
    } catch {
      // skip invalid
    }
  }
  return items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export function loadProject(id: string): MotionProject {
  const jp = getProjectJsonPath(id);
  if (!existsSync(jp)) {
    throw new Error(`Project not found: ${id}`);
  }
  const raw = JSON.parse(readFileSync(jp, 'utf-8'));
  return MotionProjectSchema.parse(raw);
}

export function saveProject(project: MotionProject, pushUndo = true): MotionProject {
  ensureProjectsDir();
  const dir = getProjectDir(project.id);
  mkdirSync(join(dir, 'plates'), { recursive: true });
  mkdirSync(join(dir, 'audio'), { recursive: true });
  mkdirSync(join(dir, 'exports'), { recursive: true });
  mkdirSync(join(dir, 'qa'), { recursive: true });

  const jp = getProjectJsonPath(project.id);
  if (pushUndo && existsSync(jp)) {
    const prev = readFileSync(jp, 'utf-8');
    const stack = undoStacks.get(project.id) ?? [];
    stack.push(prev);
    if (stack.length > 40) stack.shift();
    undoStacks.set(project.id, stack);
    redoStacks.set(project.id, []);
  }

  const updated: MotionProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  writeFileSync(jp, JSON.stringify(updated, null, 2), 'utf-8');
  return updated;
}

export function createProject(params: {
  name: string;
  skillBlueprint: SkillId;
  description?: string;
}): MotionProject {
  const slug = slugify(params.name);
  const id = `${slug}-${randomUUID().slice(0, 6)}`;
  const proj = createProjectFromBlueprint({
    id,
    name: params.name,
    skillBlueprint: params.skillBlueprint,
    description: params.description,
  });
  return saveProject(proj, false);
}

export function deleteProject(id: string): void {
  const dir = getProjectDir(id);
  if (existsSync(dir)) {
    rmSync(dir, { recursive: true, force: true });
  }
  undoStacks.delete(id);
  redoStacks.delete(id);
}

export function undoProject(id: string): MotionProject {
  const stack = undoStacks.get(id) ?? [];
  if (stack.length === 0) throw new Error('Nothing to undo');
  const prevRaw = stack.pop()!;
  const jp = getProjectJsonPath(id);
  if (existsSync(jp)) {
    const curRaw = readFileSync(jp, 'utf-8');
    const rStack = redoStacks.get(id) ?? [];
    rStack.push(curRaw);
    redoStacks.set(id, rStack);
  }
  writeFileSync(jp, prevRaw, 'utf-8');
  return MotionProjectSchema.parse(JSON.parse(prevRaw));
}

export function redoProject(id: string): MotionProject {
  const rStack = redoStacks.get(id) ?? [];
  if (rStack.length === 0) throw new Error('Nothing to redo');
  const nextRaw = rStack.pop()!;
  const jp = getProjectJsonPath(id);
  if (existsSync(jp)) {
    const curRaw = readFileSync(jp, 'utf-8');
    const uStack = undoStacks.get(id) ?? [];
    uStack.push(curRaw);
    undoStacks.set(id, uStack);
  }
  writeFileSync(jp, nextRaw, 'utf-8');
  return MotionProjectSchema.parse(JSON.parse(nextRaw));
}

export function listScratchImportables(): Array<{ slug: string; path: string; hasTimeline: boolean; hasImages: boolean }> {
  if (!existsSync(SCRATCH_ROOT)) return [];
  const dirs = readdirSync(SCRATCH_ROOT, { withFileTypes: true }).filter((d) => d.isDirectory());
  const out: Array<{ slug: string; path: string; hasTimeline: boolean; hasImages: boolean }> = [];
  for (const d of dirs) {
    const p = join(SCRATCH_ROOT, d.name);
    const hasTimeline = existsSync(join(p, 'timeline.json'));
    const hasImages = existsSync(join(p, 'images'));
    const hasWords = existsSync(join(p, 'words.json'));
    if (hasTimeline || hasImages || hasWords) {
      out.push({ slug: d.name, path: p, hasTimeline, hasImages });
    }
  }
  return out;
}

export function importScratchProject(scratchSlug: string): MotionProject {
  const srcDir = join(SCRATCH_ROOT, scratchSlug);
  if (!existsSync(srcDir)) throw new Error(`Scratch project not found: ${scratchSlug}`);

  const isSignalRun = existsSync(join(srcDir, 'words.json'));
  const niceName = scratchSlug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  const proj = createProject({
    name: `${niceName} (Imported)`,
    skillBlueprint: isSignalRun ? 'signal-run' : 'cinematic-motion-doc',
    description: `Imported from ${srcDir}`,
  });
  const dstDir = getProjectDir(proj.id);

  // Copy images into plates/
  const srcImgDir = join(srcDir, 'images');
  const plateFiles: string[] = [];
  if (existsSync(srcImgDir)) {
    const imgs = readdirSync(srcImgDir)
      .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
      .sort();
    for (const img of imgs) {
      cpSync(join(srcImgDir, img), join(dstDir, 'plates', img));
      plateFiles.push(`plates/${img}`);
    }
  }

  // Copy audio if present
  const srcAudDir = join(srcDir, 'audio');
  if (existsSync(srcAudDir)) {
    for (const af of readdirSync(srcAudDir)) {
      if (/\.(wav|mp3)$/i.test(af)) {
        cpSync(join(srcAudDir, af), join(dstDir, 'audio', af));
      }
    }
  }
  if (existsSync(join(srcDir, 'voice_env.json'))) {
    cpSync(join(srcDir, 'voice_env.json'), join(dstDir, 'voice_env.json'));
    proj.audio.voiceEnvPath = 'voice_env.json';
  }
  if (existsSync(join(dstDir, 'audio', 'master_mix.wav'))) {
    proj.audio.masterWavPath = 'audio/master_mix.wav';
  }

  // Parse timeline.json if present
  const tlPath = join(srcDir, 'timeline.json');
  if (existsSync(tlPath)) {
    const tl = JSON.parse(readFileSync(tlPath, 'utf-8'));
    const cuts: number[] = Array.isArray(tl.scene_cuts) ? tl.scene_cuts : [0, Number(tl.total_dur || 30)];
    proj.duration = Number(tl.total_dur || cuts[cuts.length - 1] || 30);

    const phrases: PhraseItem[] = (tl.phrases || []).map((p: Record<string, unknown>, idx: number) => ({
      id: String(p.id ?? `p${idx}`),
      sceneIndex: Number(p.scene ?? p.sceneIndex ?? 0),
      voice: String(p.voice ?? ''),
      zone: (p.pos as PhraseItem['zone']) || (p.zone as PhraseItem['zone']) || 'top-left',
      start: Number(p.start ?? 0),
      dur: Number(p.dur ?? 3),
      end: Number(p.end ?? 3),
      audioPath: existsSync(join(dstDir, 'audio', `${p.id}.wav`)) ? `audio/${p.id}.wav` : undefined,
    }));
    proj.phrases = phrases;
    proj.subtitleClusters = buildKineticSubtitleClusters(
      phrases,
      proj.displaySubs,
      proj.highlightKeywords,
      proj.artDirection
    );

    const sceneCount = Math.max(1, cuts.length - 1, plateFiles.length);
    proj.scenes = [];
    for (let i = 0; i < sceneCount; i++) {
      const st = cuts[i] ?? (i * proj.duration) / sceneCount;
      const en = cuts[i + 1] ?? ((i + 1) * proj.duration) / sceneCount;
      const dur = Math.max(1, en - st);
      proj.scenes.push({
        id: `scene-${i}`,
        index: i,
        title: `Scene ${i + 1}${plateFiles[i] ? ` — ${basename(plateFiles[i])}` : ''}`,
        startTime: Number(st.toFixed(3)),
        endTime: Number(en.toFixed(3)),
        platePath: plateFiles[i],
        backgroundColor: '#0B0D12',
        handheldAmp: 0.65,
        transition: 'light-leak',
        cameraTrack: [
          { id: `c${i}-0`, t: 0, ux: 0.48, uy: 0.5, zoom: 1.06, tiltDeg: i % 2 === 0 ? -1.4 : 1.4, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.65, shakeImpulse: 0 },
          { id: `c${i}-1`, t: Number((dur * 0.36).toFixed(2)), ux: 0.55, uy: 0.46, zoom: 1.22, tiltDeg: i % 2 === 0 ? 1.8 : -1.8, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.78, shakeImpulse: 0.3 },
          { id: `c${i}-2`, t: Number((dur * 0.7).toFixed(2)), ux: 0.45, uy: 0.54, zoom: 1.15, tiltDeg: -1.1, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.7, shakeImpulse: 0 },
        ],
        fxLayers: [
          {
            id: `fx-pin-${i}`,
            type: 'callout-pin',
            label: `Scene ${i + 1} Callout`,
            enabled: true,
            worldAnchored: true,
            ux: 0.38,
            uy: 0.58,
            scale: 1,
            rotationDeg: 0,
            startTime: 0.8,
            endTime: Number(Math.max(1.5, dur - 0.5).toFixed(2)),
            enterDur: 0.45,
            exitDur: 0.3,
            easing: 'springPop',
            color: '#3CF0FF',
            secondaryColor: '#FFB82E',
            opacity: 1,
            blendMode: 'source-over',
            params: { title: `SCENE 0${i + 1}`, subtitle: niceName.toUpperCase(), side: 'right' },
          },
        ],
      });
    }
  }

  return saveProject(proj, false);
}
