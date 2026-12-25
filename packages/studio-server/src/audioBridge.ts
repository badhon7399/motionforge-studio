import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { buildKineticSubtitleClusters, type MotionProject } from '@motionforge/shared';
import { ENGINE_PY_DIR } from './paths.js';
import { getProjectDir, loadProject, saveProject } from './projectStore.js';

const execFileAsync = promisify(execFile);

export async function listTTSVoices(): Promise<{
  easyvoiceReady: boolean;
  voices: Array<{ id: string; name: string; provider: string; gender: string }>;
}> {
  const { stdout } = await execFileAsync('python3', [
    join(ENGINE_PY_DIR, 'tts_engine.py'),
    '--list-voices',
  ]);
  return JSON.parse(stdout);
}

export async function synthesizeProjectTTS(
  projectId: string,
  options?: { force?: boolean }
): Promise<MotionProject> {
  const proj = loadProject(projectId);
  const dir = getProjectDir(projectId);
  const inputPath = join(dir, 'phrases_input.json');
  writeFileSync(inputPath, JSON.stringify(proj.phrases, null, 2), 'utf-8');

  const args = [
    join(ENGINE_PY_DIR, 'tts_engine.py'),
    '--input',
    inputPath,
    '--project-dir',
    dir,
    '--provider',
    proj.audio.ttsProvider,
    '--voice',
    proj.audio.voice,
    '--speed',
    String(proj.audio.speed),
    '--intro',
    String(proj.audio.introGap),
    '--scene-gap',
    String(proj.audio.sceneGap),
    '--phrase-gap',
    String(proj.audio.phraseGap),
    '--outro',
    String(proj.audio.outroGap),
  ];
  if (options?.force) args.push('--force');

  const { stdout } = await execFileAsync('python3', args, { maxBuffer: 10 * 1024 * 1024 });
  const tl = JSON.parse(stdout) as {
    total_dur: number;
    scene_cuts: number[];
    phrases: MotionProject['phrases'];
  };

  proj.phrases = tl.phrases;
  proj.duration = Math.max(2, tl.total_dur);

  // Ripple scene start/end times to lock cleanly onto new phrase durations
  const cuts = tl.scene_cuts;
  proj.scenes = proj.scenes.map((sc, idx) => {
    const st = cuts[idx] ?? sc.startTime;
    const en = cuts[idx + 1] ?? (idx === proj.scenes.length - 1 ? proj.duration : sc.endTime);
    return {
      ...sc,
      startTime: Number(st.toFixed(3)),
      endTime: Number(Math.max(st + 0.5, en).toFixed(3)),
    };
  });

  // Auto-rebuild kinetic subtitle clusters from exact phrase timings
  proj.subtitleClusters = buildKineticSubtitleClusters(
    proj.phrases,
    proj.displaySubs,
    proj.highlightKeywords,
    proj.artDirection
  );

  return saveProject(proj);
}

export async function buildProjectAudioMix(projectId: string): Promise<{
  project: MotionProject;
  masterWav: string;
  voiceEnv: string;
}> {
  const proj = loadProject(projectId);
  const dir = getProjectDir(projectId);
  const { stdout } = await execFileAsync(
    'python3',
    [join(ENGINE_PY_DIR, 'audio_synth.py'), '--project-dir', dir],
    { maxBuffer: 10 * 1024 * 1024 }
  );
  const res = JSON.parse(stdout) as { masterWav: string; voiceEnv: string };
  proj.audio.masterWavPath = res.masterWav;
  proj.audio.voiceEnvPath = res.voiceEnv;
  const saved = saveProject(proj, false);
  return { project: saved, masterWav: res.masterWav, voiceEnv: res.voiceEnv };
}
