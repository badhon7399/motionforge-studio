import { spawn, execFile } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { chromium, type Browser } from 'playwright-core';
import type { QAAuditReport, QAIssue } from '@motionforge/shared';
import { getProjectDir, loadProject } from './projectStore.js';

const execFileAsync = promisify(execFile);

export type ExportFormat = 'mp4_bt709' | 'webm_alpha' | 'prores_4444' | 'gif';

export interface RenderJob {
  id: string;
  projectId: string;
  format: ExportFormat;
  status: 'queued' | 'rendering' | 'done' | 'error';
  progress: number;
  currentFrame: number;
  totalFrames: number;
  outputPath?: string;
  error?: string;
  startedAt: string;
  finishedAt?: string;
}

const jobs = new Map<string, RenderJob>();

export function getRenderJob(jobId: string): RenderJob | undefined {
  return jobs.get(jobId);
}

export function listRenderJobs(projectId?: string): RenderJob[] {
  const arr = [...jobs.values()];
  return (projectId ? arr.filter((j) => j.projectId === projectId) : arr).sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt)
  );
}

async function launchBrowser(): Promise<Browser> {
  try {
    return await chromium.launch({
      executablePath: '/usr/bin/google-chrome',
      args: ['--enable-gpu', '--force-color-profile=srgb', '--no-sandbox'],
    });
  } catch {
    return await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
  }
}

export function buildRenderHarnessHtml(projectId: string): string {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
@font-face { font-family: 'Anton'; src: url('/assets/fonts/Anton-Regular.ttf') format('truetype'); }
@font-face { font-family: 'SpecialElite'; src: url('/assets/fonts/SpecialElite.ttf') format('truetype'); }
@font-face { font-family: 'LiberationSerifItalic'; src: url('/assets/fonts/LiberationSerif-BoldItalic.ttf') format('truetype'); font-style: italic; font-weight: 700; }
@font-face { font-family: 'LiberationSerifBold'; src: url('/assets/fonts/LiberationSerif-Bold.ttf') format('truetype'); font-weight: 700; }
@font-face { font-family: 'JetBrainsMono'; src: url('/assets/fonts/JetBrainsMono-Bold.ttf') format('truetype'); font-weight: 700; }
@font-face { font-family: 'Inter'; src: url('/assets/fonts/inter.ttf') format('truetype'); font-weight: 100 900; }
@font-face { font-family: 'NotoSerifBengali'; src: url('/assets/fonts/NotoSerifBengali-Bold.ttf') format('truetype'); font-weight: 700; }
@font-face { font-family: 'NotoSansBengali'; src: url('/assets/fonts/NotoSansBengali-Bold.ttf') format('truetype'); font-weight: 700; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 100%; height: 100%; overflow: hidden; background: transparent; }
canvas { display: block; }
</style>
<script type="importmap">
{
  "imports": {
    "@motionforge/shared": "/__shared/browser.js",
    "@motionforge/compositor": "/__compositor/index.js"
  }
}
</script>
</head>
<body>
<canvas id="stage"></canvas>
<script type="module">
import { renderFrame, auditFrameTelemetry } from '@motionforge/compositor';

const project = await fetch('/api/projects/${projectId}').then(r => r.json());
let voiceEnv = [];
try {
  const envRes = await fetch('/projects/${projectId}/voice_env.json');
  if (envRes.ok) voiceEnv = await envRes.json();
} catch {}

const images = new Map();
await Promise.all((project.scenes || []).map(async (sc) => {
  if (!sc.platePath) return;
  await new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { images.set(sc.platePath, img); resolve(); };
    img.onerror = () => resolve();
    img.src = '/projects/${projectId}/' + sc.platePath;
  });
}));

await document.fonts.ready;

const canvas = document.getElementById('stage');
canvas.width = project.width;
canvas.height = project.height;
const ctx = canvas.getContext('2d', { alpha: true });

window.MF_INFO = {
  width: project.width,
  height: project.height,
  fps: project.fps,
  frames: Math.max(1, Math.round(project.duration * project.fps)),
  transparent: Boolean(project.transparentBackground),
};

window.MF_DRAW = (frame, opts = {}) => {
  const telemetry = renderFrame(ctx, project, frame, {
    images,
    voiceEnv,
    showCoordGrid: Boolean(opts.showCoordGrid),
    showStudioHandles: false,
  });
  const issues = auditFrameTelemetry(project, telemetry);
  return { telemetry, issues };
};

window.MF_READY = true;
</script>
</body>
</html>`;
}

export async function renderCoordinateGridStill(
  projectId: string,
  sceneIndex: number,
  baseUrl: string
): Promise<{ path: string; frame: number; timeSec: number }> {
  const proj = loadProject(projectId);
  const scene = proj.scenes[sceneIndex] ?? proj.scenes[0];
  if (!scene) throw new Error('Project has no scenes');
  const t = scene.startTime + Math.min(0.6, Math.max(0.1, (scene.endTime - scene.startTime) * 0.2));
  const frame = Math.round(t * proj.fps);

  const qaDir = join(getProjectDir(projectId), 'qa');
  mkdirSync(qaDir, { recursive: true });
  const outPath = join(qaDir, `grid_scene_${scene.index}.jpg`);

  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ viewport: { width: proj.width, height: proj.height } });
    await page.goto(`${baseUrl}/__render_harness/${projectId}`);
    await page.waitForFunction('window.MF_READY === true', { timeout: 30000 });
    await page.evaluate((f) => (window as any).MF_DRAW(f, { showCoordGrid: true }), frame);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    writeFileSync(outPath, buf);
    return { path: outPath, frame, timeSec: Number(t.toFixed(3)) };
  } finally {
    await browser.close();
  }
}

export async function runVisualQA(
  projectId: string,
  timestampsSec: number[] | undefined,
  baseUrl: string
): Promise<QAAuditReport> {
  const proj = loadProject(projectId);
  const qaDir = join(getProjectDir(projectId), 'qa');
  mkdirSync(qaDir, { recursive: true });

  const times =
    timestampsSec && timestampsSec.length > 0
      ? timestampsSec
      : Array.from({ length: 8 }, (_, i) =>
          Number(((proj.duration * (i + 0.5)) / 8).toFixed(2))
        );

  const frames = times.map((t) =>
    Math.min(Math.max(0, Math.round(t * proj.fps)), Math.max(0, Math.round(proj.duration * proj.fps) - 1))
  );

  const browser = await launchBrowser();
  const issues: QAIssue[] = [];
  const stillPaths: string[] = [];

  try {
    const page = await browser.newPage({ viewport: { width: proj.width, height: proj.height } });
    await page.goto(`${baseUrl}/__render_harness/${projectId}`);
    await page.waitForFunction('window.MF_READY === true', { timeout: 30000 });

    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const res = (await page.evaluate((fr) => (window as any).MF_DRAW(fr, {}), f)) as {
        issues: QAIssue[];
      };
      issues.push(...res.issues);
      const fname = join(qaDir, `still_${String(i + 1).padStart(2, '0')}_f${String(f).padStart(4, '0')}.jpg`);
      const buf = await page.screenshot({ type: 'jpeg', quality: 90 });
      writeFileSync(fname, buf);
      stillPaths.push(fname);
    }
  } finally {
    await browser.close();
  }

  // Build 4x2 contact sheet if we have >= 2 stills
  let contactSheetPath: string | undefined;
  if (stillPaths.length >= 2) {
    contactSheetPath = join(qaDir, 'contact_sheet.jpg');
    const cols = Math.min(4, stillPaths.length);
    const rows = Math.ceil(stillPaths.length / cols);
    const inputs: string[] = [];
    stillPaths.forEach((p) => inputs.push('-i', p));
    const filter = `concat=n=${stillPaths.length}:v=1:a=0,scale=480:-1,tile=${cols}x${rows}`;
    try {
      await execFileAsync('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        ...inputs,
        '-filter_complex',
        filter,
        '-frames:v',
        '1',
        contactSheetPath,
      ]);
    } catch {
      contactSheetPath = undefined;
    }
  }

  return {
    projectId,
    auditedFrames: frames,
    passed: issues.filter((i) => i.severity === 'error').length === 0,
    issues,
    stillPaths,
    contactSheetPath,
  };
}

export function startExportJob(
  projectId: string,
  format: ExportFormat,
  baseUrl: string,
  onProgress?: (job: RenderJob) => void
): RenderJob {
  const proj = loadProject(projectId);
  const totalFrames = Math.max(1, Math.round(proj.duration * proj.fps));
  const jobId = `job_${Date.now().toString(36)}`;
  const ext =
    format === 'webm_alpha'
      ? 'webm'
      : format === 'prores_4444'
      ? 'mov'
      : format === 'gif'
      ? 'gif'
      : 'mp4';

  const exportsDir = join(getProjectDir(projectId), 'exports');
  mkdirSync(exportsDir, { recursive: true });
  const outPath = join(exportsDir, `${proj.slug}-${jobId}.${ext}`);

  const job: RenderJob = {
    id: jobId,
    projectId,
    format,
    status: 'rendering',
    progress: 0,
    currentFrame: 0,
    totalFrames,
    outputPath: outPath,
    startedAt: new Date().toISOString(),
  };
  jobs.set(jobId, job);

  (async () => {
    const browser = await launchBrowser();
    try {
      const page = await browser.newPage({ viewport: { width: proj.width, height: proj.height } });
      await page.goto(`${baseUrl}/__render_harness/${projectId}`);
      await page.waitForFunction('window.MF_READY === true', { timeout: 30000 });

      const masterWav = join(getProjectDir(projectId), proj.audio.masterWavPath || 'audio/master_mix.wav');
      const hasAudio = existsSync(masterWav) && format !== 'gif';
      const isAlpha = format === 'webm_alpha' || format === 'prores_4444';

      const ffArgs: string[] = [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        String(proj.fps),
        '-c:v',
        isAlpha ? 'png' : 'mjpeg',
        '-i',
        'pipe:0',
      ];

      if (hasAudio) {
        ffArgs.push('-i', masterWav, '-map', '0:v:0', '-map', '1:a:0');
      }

      if (format === 'mp4_bt709') {
        ffArgs.push(
          '-vf',
          'scale=out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p',
          '-colorspace',
          'bt709',
          '-color_primaries',
          'bt709',
          '-color_trc',
          'bt709',
          '-c:v',
          'libx264',
          '-preset',
          'fast',
          '-crf',
          '17',
          ...(hasAudio ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
          '-movflags',
          '+faststart',
          outPath
        );
      } else if (format === 'webm_alpha') {
        ffArgs.push(
          '-c:v',
          'libvpx-vp9',
          '-pix_fmt',
          'yuva420p',
          '-auto-alt-ref',
          '0',
          '-b:v',
          '4M',
          ...(hasAudio ? ['-c:a', 'libopus', '-shortest'] : []),
          outPath
        );
      } else if (format === 'prores_4444') {
        ffArgs.push(
          '-c:v',
          'prores_ks',
          '-profile:v',
          '4444',
          '-pix_fmt',
          'yuva444p10le',
          ...(hasAudio ? ['-c:a', 'pcm_s16le', '-shortest'] : []),
          outPath
        );
      } else {
        // GIF
        ffArgs.push(
          '-vf',
          'fps=15,scale=960:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse',
          outPath
        );
      }

      const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
      let stderrBuf = '';
      ff.stderr.on('data', (d) => {
        stderrBuf += d.toString();
      });

      const done = new Promise<number>((resolve) => ff.on('close', (c) => resolve(c ?? 1)));

      for (let f = 0; f < totalFrames; f++) {
        await page.evaluate((fr) => (window as any).MF_DRAW(fr, {}), f);
        const buf = await page.screenshot(
          isAlpha ? { type: 'png', omitBackground: true } : { type: 'jpeg', quality: 92 }
        );
        if (!ff.stdin.write(buf)) {
          await new Promise<void>((r) => ff.stdin.once('drain', () => r()));
        }
        job.currentFrame = f + 1;
        job.progress = Number(((job.currentFrame / totalFrames) * 100).toFixed(1));
        if (f % 10 === 0 || f === totalFrames - 1) {
          onProgress?.(job);
        }
      }

      ff.stdin.end();
      const code = await done;
      if (code !== 0) {
        throw new Error(`FFmpeg exited ${code}: ${stderrBuf.slice(0, 300)}`);
      }
      job.status = 'done';
      job.progress = 100;
      job.finishedAt = new Date().toISOString();
      onProgress?.(job);
    } catch (err: any) {
      job.status = 'error';
      job.error = err?.message || String(err);
      job.finishedAt = new Date().toISOString();
      onProgress?.(job);
    } finally {
      await browser.close();
    }
  })();

  return job;
}
