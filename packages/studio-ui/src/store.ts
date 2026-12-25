import { create } from 'zustand';
import {
  ART_DIRECTION_PRESETS,
  buildKineticSubtitleClusters,
  type ArtDirectionPresetId,
  type FXLayer,
  type FXType,
  type MotionProject,
  type QAAuditReport,
  type SkillId,
} from '@motionforge/shared';

export interface ProjectSummary {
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

export interface RenderJobInfo {
  id: string;
  projectId: string;
  format: string;
  status: 'queued' | 'rendering' | 'done' | 'error';
  progress: number;
  currentFrame: number;
  totalFrames: number;
  outputPath?: string;
  error?: string;
}

export interface VoiceOption {
  id: string;
  name: string;
  provider: string;
  gender: string;
}

interface StudioState {
  projects: ProjectSummary[];
  project: MotionProject | null;
  voiceEnv: number[];
  voices: VoiceOption[];
  easyvoiceReady: boolean;
  wsConnected: boolean;
  busyMessage: string | null;
  toast: string | null;

  currentFrame: number;
  isPlaying: boolean;
  showCoordGrid: boolean;
  showHandles: boolean;
  selectedSceneIdx: number;
  selectedLayerId: string | null;
  leftTab: 'fx' | 'scenes' | 'tts' | 'skills';
  rightTab: 'layer' | 'camera' | 'qa';
  workspaceView: 'editor' | 'caption-kits' | 'effects-library';
  showNewModal: boolean;

  qaReport: QAAuditReport | null;
  renderJobs: RenderJobInfo[];

  init: () => Promise<void>;
  refreshProjects: () => Promise<void>;
  openProject: (id: string) => Promise<void>;
  createProject: (name: string, skillBlueprint: SkillId, description?: string) => Promise<void>;
  importScratch: (slug: string) => Promise<void>;
  updateProjectLocal: (updater: (p: MotionProject) => MotionProject) => void;
  undo: () => Promise<void>;
  redo: () => Promise<void>;

  setCurrentFrame: (f: number) => void;
  setIsPlaying: (v: boolean) => void;
  setShowCoordGrid: (v: boolean) => void;
  setShowHandles: (v: boolean) => void;
  setSelectedSceneIdx: (idx: number) => void;
  setSelectedLayerId: (id: string | null) => void;
  setLeftTab: (t: StudioState['leftTab']) => void;
  setRightTab: (t: StudioState['rightTab']) => void;
  setWorkspaceView: (v: StudioState['workspaceView']) => void;
  setShowNewModal: (v: boolean) => void;

  applyArtPreset: (preset: ArtDirectionPresetId) => void;
  applyLibraryEffect: (effectId: string) => Promise<void>;
  addCaptionKitLayer: (cfg: {
    kitId: string;
    lang: 'en' | 'bn';
    smallLine: string;
    mainWord: string;
    texture: string;
    background: string;
    fullFrame: boolean;
  }) => void;
  addFXLayer: (type: FXType) => void;
  updateFXLayer: (layerId: string, patch: Partial<FXLayer>) => void;
  deleteFXLayer: (layerId: string) => void;
  uploadPlate: (sceneIdx: number, file: File) => Promise<void>;
  synthesizeTTS: (force?: boolean) => Promise<void>;
  mixAudio: () => Promise<void>;
  runQA: () => Promise<void>;
  startRender: (format: 'mp4_bt709' | 'webm_alpha' | 'prores_4444' | 'gif') => Promise<void>;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSave(proj: MotionProject) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      await fetch(`/api/projects/${proj.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(proj),
      });
    } catch {
      // ignore transient
    }
  }, 280);
}

export const useStudioStore = create<StudioState>((set, get) => ({
  projects: [],
  project: null,
  voiceEnv: [],
  voices: [],
  easyvoiceReady: false,
  wsConnected: false,
  busyMessage: null,
  toast: null,

  currentFrame: 0,
  isPlaying: false,
  showCoordGrid: false,
  showHandles: true,
  selectedSceneIdx: 0,
  selectedLayerId: null,
  leftTab: 'fx',
  rightTab: 'layer',
  workspaceView: 'editor',
  showNewModal: false,

  qaReport: null,
  renderJobs: [],

  init: async () => {
    await get().refreshProjects();
    try {
      const vRes = await fetch('/api/tts/voices').then((r) => r.json());
      set({ voices: vRes.voices || [], easyvoiceReady: Boolean(vRes.easyvoiceReady) });
    } catch {}

    const list = get().projects;
    if (list.length > 0) {
      await get().openProject(list[0].id);
    } else {
      await get().createProject('Area 51 Demo', 'cinematic-motion-doc', 'Starter 2.5D motion documentary');
    }

    // Live WebSocket bridge for real-time MCP updates
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    ws.onopen = () => set({ wsConnected: true });
    ws.onclose = () => set({ wsConnected: false });
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.event === 'project:updated' && msg.payload?.id === get().project?.id) {
          set({ project: msg.payload });
        } else if (msg.event === 'project:created') {
          get().refreshProjects();
          set({ project: msg.payload, currentFrame: 0, selectedSceneIdx: 0, selectedLayerId: null });
        } else if (msg.event === 'qa:completed') {
          set({ qaReport: msg.payload, rightTab: 'qa' });
        } else if (msg.event === 'render:progress') {
          const job: RenderJobInfo = msg.payload;
          set((st) => {
            const exists = st.renderJobs.some((j) => j.id === job.id);
            return {
              renderJobs: exists
                ? st.renderJobs.map((j) => (j.id === job.id ? job : j))
                : [job, ...st.renderJobs],
            };
          });
        }
      } catch {}
    };
  },

  refreshProjects: async () => {
    const res = await fetch('/api/projects').then((r) => r.json());
    set({ projects: res.projects || [] });
  },

  openProject: async (id) => {
    const proj: MotionProject = await fetch(`/api/projects/${id}`).then((r) => r.json());
    let voiceEnv: number[] = [];
    try {
      const er = await fetch(`/projects/${id}/voice_env.json`);
      if (er.ok) voiceEnv = await er.json();
    } catch {}
    const jobsRes = await fetch(`/api/jobs?projectId=${id}`).then((r) => r.json());
    set({
      project: proj,
      voiceEnv,
      currentFrame: 0,
      isPlaying: false,
      selectedSceneIdx: 0,
      selectedLayerId: proj.scenes[0]?.fxLayers[0]?.id ?? null,
      renderJobs: jobsRes.jobs || [],
    });
  },

  createProject: async (name, skillBlueprint, description) => {
    const proj: MotionProject = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, skillBlueprint, description }),
    }).then((r) => r.json());
    await get().refreshProjects();
    set({
      project: proj,
      voiceEnv: [],
      currentFrame: 0,
      selectedSceneIdx: 0,
      selectedLayerId: proj.scenes[0]?.fxLayers[0]?.id ?? null,
      showNewModal: false,
    });
  },

  importScratch: async (slug) => {
    set({ busyMessage: `Importing ${slug}...` });
    try {
      const proj: MotionProject = await fetch('/api/scratch/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      }).then((r) => r.json());
      await get().refreshProjects();
      await get().openProject(proj.id);
      set({ showNewModal: false, toast: `Imported "${proj.name}"` });
    } finally {
      set({ busyMessage: null });
    }
  },

  updateProjectLocal: (updater) => {
    const cur = get().project;
    if (!cur) return;
    const next = updater(structuredClone(cur));
    set({ project: next });
    scheduleSave(next);
  },

  undo: async () => {
    const p = get().project;
    if (!p) return;
    const res = await fetch(`/api/projects/${p.id}/undo`, { method: 'POST' });
    if (res.ok) set({ project: await res.json() });
  },

  redo: async () => {
    const p = get().project;
    if (!p) return;
    const res = await fetch(`/api/projects/${p.id}/redo`, { method: 'POST' });
    if (res.ok) set({ project: await res.json() });
  },

  setCurrentFrame: (f) => set({ currentFrame: Math.max(0, Math.round(f)) }),
  setIsPlaying: (v) => set({ isPlaying: v }),
  setShowCoordGrid: (v) => set({ showCoordGrid: v }),
  setShowHandles: (v) => set({ showHandles: v }),
  setSelectedSceneIdx: (idx) => {
    const p = get().project;
    const sc = p?.scenes[idx];
    set({
      selectedSceneIdx: idx,
      selectedLayerId: sc?.fxLayers[0]?.id ?? null,
      currentFrame: sc ? Math.round(sc.startTime * (p?.fps || 30)) : get().currentFrame,
    });
  },
  setSelectedLayerId: (id) => set({ selectedLayerId: id, rightTab: 'layer' }),
  setLeftTab: (t) => set({ leftTab: t }),
  setRightTab: (t) => set({ rightTab: t }),
  setWorkspaceView: (v) => set({ workspaceView: v }),
  setShowNewModal: (v) => set({ showNewModal: v }),

  applyArtPreset: (preset) => {
    get().updateProjectLocal((p) => {
      p.artDirection = { ...ART_DIRECTION_PRESETS[preset] };
      p.subtitleClusters = buildKineticSubtitleClusters(
        p.phrases,
        p.displaySubs,
        p.highlightKeywords,
        p.artDirection
      );
      return p;
    });
  },

  applyLibraryEffect: async (effectId) => {
    const { project, selectedSceneIdx } = get();
    if (!project) return;
    const res = await fetch(`/api/projects/${project.id}/effects/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ effectId, sceneIndex: selectedSceneIdx }),
    });
    if (res.ok) {
      const data = await res.json();
      set({
        project: data.project,
        selectedLayerId: data.addedLayerId ?? get().selectedLayerId,
        toast: `Applied ${effectId} to Scene ${selectedSceneIdx + 1}`,
      });
    }
  },

  addCaptionKitLayer: (cfg) => {
    const { selectedSceneIdx } = get();
    const id = `fx-kit-${Date.now().toString(36).slice(-4)}`;
    get().updateProjectLocal((p) => {
      const sc = p.scenes[selectedSceneIdx];
      if (!sc) return p;
      sc.fxLayers.push({
        id,
        type: 'caption-kit',
        label: `Caption Kit: ${cfg.mainWord}`,
        enabled: true,
        worldAnchored: !cfg.fullFrame,
        ux: 0.5,
        uy: 0.5,
        scale: 1,
        rotationDeg: 0,
        startTime: 0.2,
        endTime: Math.min(4.8, Math.max(2, sc.endTime - sc.startTime)),
        enterDur: 0.6,
        exitDur: 0.35,
        easing: 'easeOutExpo',
        color: p.artDirection.primaryAccent,
        secondaryColor: p.artDirection.secondaryAccent,
        opacity: 1,
        blendMode: 'source-over',
        params: cfg,
      });
      return p;
    });
    set({ selectedLayerId: id, rightTab: 'layer', toast: `Added Caption Kit "${cfg.mainWord}"` });
  },

  addFXLayer: (type) => {
    const { selectedSceneIdx } = get();
    const id = `fx-${type}-${Date.now().toString(36).slice(-4)}`;
    get().updateProjectLocal((p) => {
      const sc = p.scenes[selectedSceneIdx];
      if (!sc) return p;
      sc.fxLayers.push({
        id,
        type,
        label: type.replaceAll('-', ' ').toUpperCase(),
        enabled: true,
        worldAnchored: type !== 'lower-third-strap' && type !== 'animated-chart',
        ux: type === 'lower-third-strap' ? 0.08 : 0.5,
        uy: type === 'lower-third-strap' ? 0.8 : 0.54,
        ux2: 0.72,
        uy2: 0.42,
        scale: 1,
        rotationDeg: type === 'stamp-slam' ? -8 : 0,
        startTime: 0.4,
        endTime: Math.max(2, sc.endTime - sc.startTime - 0.2),
        enterDur: type === 'stamp-slam' ? 0.28 : 0.45,
        exitDur: 0.3,
        easing: type === 'stamp-slam' ? 'easeOutExpo' : 'springPop',
        color: type === 'stamp-slam' || type === 'detective-string' ? '#FF4D42' : p.artDirection.primaryAccent,
        secondaryColor: p.artDirection.secondaryAccent,
        opacity: 1,
        blendMode: type === 'energy-arc' || type === 'radar-hud' ? 'screen' : 'source-over',
        params:
          type === 'stamp-slam'
            ? { text: 'DECLASSIFIED', subtext: 'ARCHIVE VERIFIED' }
            : type === 'callout-pin'
            ? { title: 'KEY EVIDENCE', subtitle: 'ANCHORED OBJECT', side: 'right' }
            : type === 'infographic-card'
            ? { kicker: 'METRIC', value: '98', suffix: '%', caption: 'Precision Sync' }
            : type === 'lower-third-strap'
            ? { title: 'MOTIONFORGE STUDIO', subtitle: 'AI MOTION GRAPHICS', tag: 'LIVE' }
            : type === 'code-terminal'
            ? { title: 'bash', lines: ['$ npm run studio', '✓ MCP Connected', '✓ 30fps Ready'] }
            : {},
      });
      return p;
    });
    set({ selectedLayerId: id, rightTab: 'layer' });
  },

  updateFXLayer: (layerId, patch) => {
    const { selectedSceneIdx } = get();
    get().updateProjectLocal((p) => {
      const sc = p.scenes[selectedSceneIdx];
      if (!sc) return p;
      const idx = sc.fxLayers.findIndex((l) => l.id === layerId);
      if (idx >= 0) sc.fxLayers[idx] = { ...sc.fxLayers[idx], ...patch };
      return p;
    });
  },

  deleteFXLayer: (layerId) => {
    const { selectedSceneIdx } = get();
    get().updateProjectLocal((p) => {
      const sc = p.scenes[selectedSceneIdx];
      if (!sc) return p;
      sc.fxLayers = sc.fxLayers.filter((l) => l.id !== layerId);
      return p;
    });
    set({ selectedLayerId: null });
  },

  uploadPlate: async (sceneIdx, file) => {
    const p = get().project;
    if (!p) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`/api/projects/${p.id}/scenes/${sceneIdx}/plate`, { method: 'POST', body: fd });
    if (res.ok) {
      const data = await res.json();
      set({ project: data.project });
    }
  },

  synthesizeTTS: async (force = false) => {
    const p = get().project;
    if (!p) return;
    set({ busyMessage: 'Synthesizing AI TTS & syncing timeline...' });
    try {
      const res = await fetch(`/api/projects/${p.id}/tts/synthesize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force }),
      });
      if (res.ok) {
        const updated = await res.json();
        set({ project: updated, toast: 'AI TTS synthesized & subtitles synced!' });
      }
    } finally {
      set({ busyMessage: null });
    }
  },

  mixAudio: async () => {
    const p = get().project;
    if (!p) return;
    set({ busyMessage: 'Generating procedural score, SFX & sidechain master...' });
    try {
      const res = await fetch(`/api/projects/${p.id}/audio/mix`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        let voiceEnv: number[] = [];
        try {
          const er = await fetch(`/projects/${p.id}/voice_env.json?t=${Date.now()}`);
          if (er.ok) voiceEnv = await er.json();
        } catch {}
        set({ project: data.project, voiceEnv, toast: 'Master audio & voice envelope ready!' });
      }
    } finally {
      set({ busyMessage: null });
    }
  },

  runQA: async () => {
    const p = get().project;
    if (!p) return;
    set({ busyMessage: 'Running 8-Still Visual QA & Layout Bounds Audit...' });
    try {
      const res = await fetch(`/api/projects/${p.id}/qa/audit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (res.ok) {
        const report = await res.json();
        set({ qaReport: report, rightTab: 'qa' });
      }
    } finally {
      set({ busyMessage: null });
    }
  },

  startRender: async (format) => {
    const p = get().project;
    if (!p) return;
    const res = await fetch(`/api/projects/${p.id}/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ format }),
    });
    if (res.ok) {
      const job: RenderJobInfo = await res.json();
      set((st) => ({ renderJobs: [job, ...st.renderJobs], rightTab: 'qa' }));
    }
  },
}));
