import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export const WORKSPACE_ROOT = resolve(__dirname, '../../..');
export const PROJECTS_DIR = resolve(WORKSPACE_ROOT, 'projects');
export const ASSETS_DIR = resolve(WORKSPACE_ROOT, 'assets');
export const FONTS_DIR = resolve(ASSETS_DIR, 'fonts');
export const ENGINE_PY_DIR = resolve(WORKSPACE_ROOT, 'engine-py');
export const STUDIO_UI_DIST = resolve(WORKSPACE_ROOT, 'packages/studio-ui/dist');
export const COMPOSITOR_DIST = resolve(WORKSPACE_ROOT, 'packages/compositor/dist');
export const SCRATCH_ROOT = join(homedir(), '.gemini/antigravity/scratch');
