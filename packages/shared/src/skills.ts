import type {
  ArtDirection,
  ArtDirectionPresetId,
  MotionProject,
  PhraseItem,
  SkillId,
  SubtitleCluster,
  SubtitleWord,
  SubtitleZone,
  FontFamilyKey,
} from './schema.js';

export interface SkillBlueprintMeta {
  id: SkillId;
  name: string;
  tagline: string;
  category: 'Documentary' | 'Data & Info' | '3D / WebGL' | 'Broadcast' | 'Developer' | 'Craft';
  defaultAspect: { width: number; height: number; fps: number };
  transparentDefault?: boolean;
  defaultArtPreset: ArtDirectionPresetId;
  recommendedFX: string[];
  description: string;
  sourceSkillPath: string;
}

export const ART_DIRECTION_PRESETS: Record<ArtDirectionPresetId, ArtDirection> = {
  'kodachrome-35mm': {
    preset: 'kodachrome-35mm',
    background: '#0B0D12',
    primaryAccent: '#3CF0FF',
    secondaryAccent: '#FFB82E',
    dangerAccent: '#FF4D42',
    creamText: '#FAF0DC',
    filmGrain: 0.2,
    vignette: 0.48,
    lightLeaks: true,
    dustParallax: 1.35,
    letterbox: 0,
    enforceNonBottomSubtitles: true,
  },
  'kinetic-sharp': {
    preset: 'kinetic-sharp',
    background: '#090A0F',
    primaryAccent: '#00F0FF',
    secondaryAccent: '#FFD12A',
    dangerAccent: '#FF3B30',
    creamText: '#F8F9FA',
    filmGrain: 0.1,
    vignette: 0.32,
    lightLeaks: true,
    dustParallax: 1.25,
    letterbox: 0,
    enforceNonBottomSubtitles: true,
  },
  'noir-tungsten': {
    preset: 'noir-tungsten',
    background: '#0D0B09',
    primaryAccent: '#FFB84D',
    secondaryAccent: '#56D6E8',
    dangerAccent: '#E63946',
    creamText: '#F5E9D3',
    filmGrain: 0.28,
    vignette: 0.6,
    lightLeaks: true,
    dustParallax: 1.4,
    letterbox: 0.06,
    enforceNonBottomSubtitles: true,
  },
  'cold-war-phosphor': {
    preset: 'cold-war-phosphor',
    background: '#07110C',
    primaryAccent: '#43FF88',
    secondaryAccent: '#FFB82E',
    dangerAccent: '#FF4D42',
    creamText: '#E2F5E8',
    filmGrain: 0.22,
    vignette: 0.55,
    lightLeaks: false,
    dustParallax: 1.2,
    letterbox: 0,
    enforceNonBottomSubtitles: true,
  },
  'editorial-clean': {
    preset: 'editorial-clean',
    background: '#10131A',
    primaryAccent: '#60A5FA',
    secondaryAccent: '#FBBF24',
    dangerAccent: '#F87171',
    creamText: '#F8FAFC',
    filmGrain: 0.04,
    vignette: 0.15,
    lightLeaks: false,
    dustParallax: 0.4,
    letterbox: 0,
    enforceNonBottomSubtitles: false,
  },
  'cyber-signal': {
    preset: 'cyber-signal',
    background: '#05060B',
    primaryAccent: '#00F5D4',
    secondaryAccent: '#F15BB5',
    dangerAccent: '#FF2A5F',
    creamText: '#FFFFFF',
    filmGrain: 0.12,
    vignette: 0.4,
    lightLeaks: true,
    dustParallax: 1.5,
    letterbox: 0,
    enforceNonBottomSubtitles: false,
  },
};

export const BUILTIN_SKILLS: SkillBlueprintMeta[] = [
  {
    id: 'cinematic-motion-doc',
    name: 'Cinematic Motion Documentary',
    tagline: 'MagnatesMedia / Vox / Lemmino style 2.5D documentary',
    category: 'Documentary',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    defaultArtPreset: 'kodachrome-35mm',
    recommendedFX: ['callout-pin', 'stamp-slam', 'redaction-bar', 'detective-string', 'energy-arc', 'voice-oscilloscope', 'radar-hud'],
    description: 'Photorealistic 16:9 cinema plates with live anchored in-image procedural FX, 3-angle swift 2.5D whip-pan camera choreography, non-bottom 5-font kinetic subtitles, phrase-locked AI TTS, and 120 BPM thriller score.',
    sourceSkillPath: '~/.gemini/config/skills/cinematic-motion-doc/SKILL.md',
  },
  {
    id: 'signal-run',
    name: 'Signal Run 3D TV Reel',
    tagline: 'Full-screen portrait Three.js flying-TVs & circuit city',
    category: '3D / WebGL',
    defaultAspect: { width: 1080, height: 1920, fps: 30 },
    defaultArtPreset: 'cyber-signal',
    recommendedFX: ['radar-hud', 'voice-oscilloscope', 'stamp-slam'],
    description: 'Portrait 9:16 WebGL2 Three.js reel featuring flying CRT televisions, circuit city gates, exploded CRT coil dive, and a custom 4-letter TV rack finale.',
    sourceSkillPath: '~/.gemini/config/skills/signal-run/SKILL.md',
  },
  {
    id: 'chart-animation',
    name: 'Animated Data & Chart Video',
    tagline: 'Bar chart races, counters, rankings & CSV motion graphics',
    category: 'Data & Info',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    defaultArtPreset: 'editorial-clean',
    recommendedFX: ['animated-chart', 'callout-pin', 'analog-gauge'],
    description: 'Data-driven keyframing with interpolated bar/line/donut charts, live rank transitions, rolling counters, and clear typographic annotations.',
    sourceSkillPath: '~/.gemini/config/skills/chart-animation/SKILL.md',
  },
  {
    id: 'animated-infographic',
    name: 'Sequenced Animated Infographic',
    tagline: 'Staggered icons, stat counters & animated flow connectors',
    category: 'Data & Info',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    defaultArtPreset: 'kinetic-sharp',
    recommendedFX: ['infographic-card', 'detective-string', 'blueprint-caliper', 'animated-chart'],
    description: 'Designed infographic canvas with visual hierarchy, staggered icon/stat reveals, animated connectors, and clean section pacing.',
    sourceSkillPath: '~/.gemini/config/skills/animated-infographic/SKILL.md',
  },
  {
    id: 'explainer-video',
    name: 'Product & SaaS Explainer',
    tagline: '30–90s onboarding & how-it-works motion explainer',
    category: 'Data & Info',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    defaultArtPreset: 'editorial-clean',
    recommendedFX: ['infographic-card', 'callout-pin', 'code-terminal', 'animated-chart'],
    description: 'Storyboard-driven SaaS & product explainer with crisp kinetic callouts, UI cards, synced narration, and rhythmic transitions.',
    sourceSkillPath: '~/.gemini/config/skills/explainer-video/SKILL.md',
  },
  {
    id: 'javascript-animation',
    name: 'Zero-Asset Procedural JS Canvas',
    tagline: 'Deterministic frame-by-frame code-drawn animation',
    category: '3D / WebGL',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    defaultArtPreset: 'kinetic-sharp',
    recommendedFX: ['custom-js', 'spinning-rotor', 'energy-arc', 'blueprint-caliper'],
    description: 'Pure algorithmic 2D Canvas animation authored in deterministic seekable JavaScript with zero external image assets required.',
    sourceSkillPath: '~/.gemini/config/skills/javascript-animation/SKILL.md',
  },
  {
    id: 'lower-thirds',
    name: 'Broadcast Lower Thirds & Overlays',
    tagline: 'Transparent WebM Alpha & ProRes 4444 name straps & chyrons',
    category: 'Broadcast',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    transparentDefault: true,
    defaultArtPreset: 'kinetic-sharp',
    recommendedFX: ['lower-third-strap', 'callout-pin', 'stamp-slam'],
    description: 'Broadcast-grade animated name straps, corner bugs, subscribe badges, and chyrons exported with true alpha transparency for OBS, Premiere, and Resolve.',
    sourceSkillPath: '~/.gemini/config/skills/lower-thirds/SKILL.md',
  },
  {
    id: 'remotion-video',
    name: 'Programmatic React / Remotion Style',
    tagline: 'Data-driven component compositions & brand stingers',
    category: 'Developer',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    defaultArtPreset: 'editorial-clean',
    recommendedFX: ['infographic-card', 'animated-chart', 'code-terminal', 'custom-js'],
    description: 'Component-structured programmatic video compositions driven by JSON props, spring physics, and deterministic frame evaluation.',
    sourceSkillPath: '~/.gemini/config/skills/remotion-video/SKILL.md',
  },
  {
    id: 'repo-launch-video',
    name: 'Repo & CLI Launch Video',
    tagline: 'Continuous-stage code, terminal & README GIF demo',
    category: 'Developer',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    defaultArtPreset: 'cyber-signal',
    recommendedFX: ['code-terminal', 'callout-pin', 'infographic-card', 'stamp-slam'],
    description: 'Ingests real facts from a repository README, manifest, and commands to build a punchy 15–30s launch MP4 + optimized README GIF.',
    sourceSkillPath: '~/.gemini/config/skills/repo-launch-video/SKILL.md',
  },
  {
    id: 'talking-head-b-roll',
    name: 'Talking-Head B-Roll Overlay',
    tagline: 'Word-synced motion graphics & alpha B-roll over footage',
    category: 'Broadcast',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    defaultArtPreset: 'editorial-clean',
    recommendedFX: ['infographic-card', 'animated-chart', 'lower-third-strap', 'callout-pin'],
    description: 'Transcribes a talking-head recording with word timings and composites timed B-roll cards, counters, and full-frame motion graphics (with alpha-only export option).',
    sourceSkillPath: '~/.gemini/config/skills/talking-head-b-roll/SKILL.md',
  },
  {
    id: 'motion-art-direction',
    name: 'Art Direction & Brand System',
    tagline: 'Cross-shot tone, palette, hierarchy & visual restraint',
    category: 'Craft',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    defaultArtPreset: 'kodachrome-35mm',
    recommendedFX: ['callout-pin', 'blueprint-caliper'],
    description: 'Defines consistent motion language, palette tokens, film texture, pacing rhythm, and typography hierarchy across every scene.',
    sourceSkillPath: '~/.gemini/config/skills/motion-art-direction/SKILL.md',
  },
  {
    id: 'animation-principles',
    name: 'Animation Principles & Curve Lab',
    tagline: 'Exponential ease-out, spring overshoot & 3-layer parallax',
    category: 'Craft',
    defaultAspect: { width: 1920, height: 1080, fps: 30 },
    defaultArtPreset: 'kinetic-sharp',
    recommendedFX: ['spinning-rotor', 'analog-gauge', 'custom-js'],
    description: 'Interactive cubic-bezier and spring-physics curve engine guaranteeing snappy, weighted, non-robotic motion across every layer.',
    sourceSkillPath: '~/.gemini/config/skills/animation-principles/SKILL.md',
  },
];

const ALT_ZONES: Record<SubtitleZone, SubtitleZone> = {
  'top-left': 'mid-left',
  'mid-left': 'top-left',
  'upper-left': 'top-right',
  'top-right': 'mid-right',
  'mid-right': 'top-right',
  'center-high': 'center-high',
  'center': 'center-high',
  'lower-third': 'lower-third',
};

const ZONE_TILTS: Record<SubtitleZone, number> = {
  'top-left': -1.6,
  'upper-left': 1.3,
  'mid-left': -1.4,
  'top-right': 1.6,
  'mid-right': -1.4,
  'center-high': 0,
  'center': 0,
  'lower-third': 0,
};

/**
 * Automatically builds 2-4 word multi-font kinetic subtitle clusters from phrases,
 * applying display-numeral substitutions and accent keyword highlighting.
 */
export function buildKineticSubtitleClusters(
  phrases: PhraseItem[],
  displaySubs: Array<[string, string]>,
  highlights: { red: string[]; cyan: string[]; gold: string[] },
  art: ArtDirection
): SubtitleCluster[] {
  const redSet = new Set(highlights.red.map((s) => s.toLowerCase()));
  const cyanSet = new Set(highlights.cyan.map((s) => s.toLowerCase()));
  const goldSet = new Set(highlights.gold.map((s) => s.toLowerCase()));
  const fontsCycle: FontFamilyKey[] = ['Anton', 'SpecialElite', 'SerifBoldIt', 'MonoBold', 'InterBold'];

  const clusters: SubtitleCluster[] = [];

  for (const p of phrases) {
    let disp = p.displayText || p.voice;
    const spokenWeight = new Map<string, number>();

    for (const [oldStr, newStr] of displaySubs) {
      if (disp.includes(oldStr)) {
        disp = disp.replaceAll(oldStr, newStr);
        const toks = newStr.split(/\s+/).filter(Boolean);
        for (const tok of toks) {
          spokenWeight.set(tok, Math.max(oldStr.length / Math.max(1, toks.length), tok.length));
        }
      }
    }

    const rawWords = disp.replaceAll('—', ' — ').split(/\s+/).filter(Boolean);
    if (rawWords.length === 0) continue;

    // Group into 2-4 word punchy kinetic clusters
    const chunks: string[][] = [];
    let cur: string[] = [];
    let curLen = 0;
    for (const w of rawWords) {
      if (cur.length > 0 && (cur.length >= 4 || (curLen + w.length > 22 && cur.length >= 2))) {
        chunks.push(cur);
        cur = [w];
        curLen = w.length;
      } else {
        cur.push(w);
        curLen += w.length + 1;
      }
    }
    if (cur.length > 0) chunks.push(cur);

    const getWeight = (tok: string) => spokenWeight.get(tok) ?? Math.max(2.5, tok.length);
    const chunkWeights = chunks.map((ch) => ch.reduce((acc, w) => acc + getWeight(w), 0));
    const totalWeight = Math.max(1, chunkWeights.reduce((a, b) => a + b, 0));

    let tCursor = p.start;
    chunks.forEach((ch, ci) => {
      const cDur = p.dur * (chunkWeights[ci] / totalWeight);
      const cStart = tCursor;
      const cEnd = tCursor + cDur;
      tCursor = cEnd;

      const wWeights = ch.map(getWeight);
      const wTotal = Math.max(1, wWeights.reduce((a, b) => a + b, 0));
      let wtCur = cStart;

      const words: SubtitleWord[] = ch.map((tok, wi) => {
        const wDur = cDur * (wWeights[wi] / wTotal);
        const wStart = wtCur;
        const wEnd = wtCur + wDur;
        wtCur = wEnd;

        const clean = tok.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
        const isNum = /\d/.test(tok);
        let color = art.creamText;
        let font: FontFamilyKey = fontsCycle[(ci + wi) % fontsCycle.length];
        let highlightBg: string | undefined;
        let underline = false;

        if (redSet.has(clean)) {
          color = art.dangerAccent;
          font = 'Anton';
          highlightBg = 'rgba(255, 77, 66, 0.22)';
          underline = true;
        } else if (cyanSet.has(clean) || isNum) {
          color = art.primaryAccent;
          font = isNum ? 'MonoBold' : 'Anton';
          underline = isNum;
        } else if (goldSet.has(clean)) {
          color = art.secondaryAccent;
          font = 'SerifBoldIt';
        } else if (wi === 0) {
          font = 'InterBold';
        } else {
          font = 'SpecialElite';
        }

        return {
          text: tok,
          start: Number(wStart.toFixed(3)),
          end: Number(wEnd.toFixed(3)),
          color,
          font,
          highlightBg,
          underline,
        };
      });

      let zone: SubtitleZone = ci % 2 === 0 ? p.zone : (ALT_ZONES[p.zone] ?? p.zone);
      if (art.enforceNonBottomSubtitles && zone === 'lower-third') {
        zone = 'top-left';
      }

      clusters.push({
        id: `${p.id}_c${ci}`,
        phraseId: p.id,
        sceneIndex: p.sceneIndex,
        zone,
        start: Number(cStart.toFixed(3)),
        end: Number(cEnd.toFixed(3)),
        tiltDeg: ZONE_TILTS[zone] ?? 0,
        words,
      });
    });
  }

  return clusters;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'untitled-project';
}

export function createProjectFromBlueprint(params: {
  id: string;
  name: string;
  skillBlueprint: SkillId;
  description?: string;
}): MotionProject {
  const meta = BUILTIN_SKILLS.find((s) => s.id === params.skillBlueprint) ?? BUILTIN_SKILLS[0];
  const now = new Date().toISOString();
  const art = { ...ART_DIRECTION_PRESETS[meta.defaultArtPreset] };
  const slug = slugify(params.name);

  const base: MotionProject = {
    version: '1.0.0',
    id: params.id,
    name: params.name,
    slug,
    skillBlueprint: meta.id,
    description: params.description ?? meta.tagline,
    width: meta.defaultAspect.width,
    height: meta.defaultAspect.height,
    fps: meta.defaultAspect.fps,
    duration: 18,
    transparentBackground: Boolean(meta.transparentDefault),
    artDirection: art,
    audio: {
      ttsProvider: 'easyvoice-kokoro',
      voice: 'bm_daniel',
      speed: 1.06,
      introGap: 0.65,
      sceneGap: 0.5,
      phraseGap: 0.18,
      outroGap: 1.8,
      scoreStyle: meta.id === 'lower-thirds' ? 'none' : meta.id === 'explainer-video' || meta.id === 'chart-animation' ? 'saas-uplift' : 'thriller-120bpm',
      scoreBpm: 120,
      scoreGain: 0.42,
      duckingDepth: 0.68,
      whipSfxEnabled: true,
      stampSfxEnabled: true,
    },
    phrases: [],
    subtitleClusters: [],
    displaySubs: [],
    highlightKeywords: {
      red: ['classified', 'secret', 'breaking', 'critical', 'redacted'],
      cyan: ['2026', '100%', 'live', 'real-time', 'ai', 'mcp'],
      gold: ['motionforge', 'studio', 'cinema', 'protocol'],
    },
    scenes: [],
    createdAt: now,
    updatedAt: now,
  };

  if (meta.id === 'lower-thirds') {
    base.duration = 7;
    base.scenes = [
      {
        id: 'scene-0',
        index: 0,
        title: 'Broadcast Name Strap',
        startTime: 0,
        endTime: 7,
        backgroundColor: 'transparent',
        handheldAmp: 0,
        transition: 'hard-cut',
        cameraTrack: [{ id: 'cam-0', t: 0, ux: 0.5, uy: 0.5, zoom: 1, tiltDeg: 0, whipDur: 0.4, easing: 'easeOutExpo', whipBlur: 0, shakeImpulse: 0 }],
        fxLayers: [
          {
            id: 'lt-1',
            type: 'lower-third-strap',
            label: 'Speaker Name Strap',
            enabled: true,
            worldAnchored: false,
            ux: 0.08,
            uy: 0.8,
            scale: 1,
            rotationDeg: 0,
            startTime: 0.4,
            endTime: 6.4,
            enterDur: 0.5,
            exitDur: 0.4,
            easing: 'easeOutExpo',
            color: '#3CF0FF',
            secondaryColor: '#FFB82E',
            opacity: 1,
            blendMode: 'source-over',
            params: {
              title: params.name.toUpperCase(),
              subtitle: 'LIVE BROADCAST OVERLAY • ALPHA READY',
              tag: 'LIVE',
            },
          },
        ],
      },
    ];
    return base;
  }

  if (meta.id === 'chart-animation') {
    base.duration = 12;
    base.scenes = [
      {
        id: 'scene-0',
        index: 0,
        title: 'Animated Ranking Bar Race',
        startTime: 0,
        endTime: 12,
        backgroundColor: '#0E121B',
        handheldAmp: 0.1,
        transition: 'crossfade',
        cameraTrack: [
          { id: 'cam-0', t: 0, ux: 0.5, uy: 0.5, zoom: 1.0, tiltDeg: 0, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.2, shakeImpulse: 0 },
        ],
        fxLayers: [
          {
            id: 'chart-1',
            type: 'animated-chart',
            label: 'Primary Bar Chart',
            enabled: true,
            worldAnchored: false,
            ux: 0.5,
            uy: 0.54,
            scale: 1,
            rotationDeg: 0,
            startTime: 0.3,
            endTime: 11.8,
            enterDur: 0.7,
            exitDur: 0.3,
            easing: 'easeOutExpo',
            color: '#60A5FA',
            secondaryColor: '#FBBF24',
            opacity: 1,
            blendMode: 'source-over',
            params: {
              chartType: 'bar',
              title: params.name,
              unit: '%',
              items: [
                { label: 'MotionForge MCP', value: 96, color: '#3CF0FF' },
                { label: 'Procedural 2.5D', value: 84, color: '#FFB82E' },
                { label: 'AI Voice Sync', value: 78, color: '#60A5FA' },
                { label: 'Auto QA Gate', value: 71, color: '#34D399' },
                { label: 'Manual Keyframing', value: 29, color: '#F87171' },
              ],
            },
          },
        ],
      },
    ];
    return base;
  }

  if (meta.id === 'signal-run') {
    base.duration = 12.7;
    base.signalRun = {
      openingWords: ['WATCH', 'THIS', 'WORLD', 'WAKE', 'UP'],
      gateMessages: ['SIGNAL LOCKED', 'FREQUENCY LIVE', 'ZERO LATENCY', 'OVERRIDE'],
      studioLabels: ['CAM 01', 'V-SYNC', 'CRT-ARRAY', 'MASTER'],
      actionLabel: 'COMMENT',
      finalKeyword: 'CODE',
    };
  }

  // Default rich 2-scene starter (Cinematic Motion Doc / Infographic / Repo Launch / Explainer)
  base.duration = 16;
  base.phrases = [
    {
      id: 's0_p0',
      sceneIndex: 0,
      voice: `${params.name} begins with precision motion graphics and live camera choreography.`,
      zone: 'top-left',
      start: 0.65,
      dur: 4.1,
      end: 4.75,
    },
    {
      id: 's0_p1',
      sceneIndex: 0,
      voice: 'Every callout, gauge, and stamp locks directly into real world coordinates.',
      zone: 'mid-right',
      start: 4.95,
      dur: 3.8,
      end: 8.75,
    },
    {
      id: 's1_p0',
      sceneIndex: 1,
      voice: 'Edit visually on the canvas or command Antigravity live through MCP.',
      zone: 'center-high',
      start: 9.4,
      dur: 4.3,
      end: 13.7,
    },
  ];
  base.subtitleClusters = buildKineticSubtitleClusters(
    base.phrases,
    base.displaySubs,
    base.highlightKeywords,
    base.artDirection
  );

  base.scenes = [
    {
      id: 'scene-0',
      index: 0,
      title: 'Scene 1 — Opening Investigation',
      startTime: 0,
      endTime: 9.0,
      backgroundColor: '#0B1018',
      handheldAmp: 0.65,
      transition: 'light-leak',
      cameraTrack: [
        { id: 'c0-0', t: 0, ux: 0.46, uy: 0.48, zoom: 1.06, tiltDeg: -1.4, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.65, shakeImpulse: 0 },
        { id: 'c0-1', t: 4.8, ux: 0.56, uy: 0.52, zoom: 1.24, tiltDeg: 1.8, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.8, shakeImpulse: 0.45 },
      ],
      fxLayers: [
        {
          id: 'fx-radar-1',
          type: 'radar-hud',
          label: 'Target Lock Radar',
          enabled: true,
          worldAnchored: true,
          ux: 0.52,
          uy: 0.56,
          scale: 1.0,
          rotationDeg: 0,
          startTime: 0.5,
          endTime: 8.8,
          enterDur: 0.55,
          exitDur: 0.3,
          easing: 'easeOutExpo',
          color: '#3CF0FF',
          secondaryColor: '#FFB82E',
          opacity: 0.92,
          blendMode: 'screen',
          params: { radius: 135, label: 'SECTOR 01 // LOCKED' },
        },
        {
          id: 'fx-pin-1',
          type: 'callout-pin',
          label: 'Primary Anchor Callout',
          enabled: true,
          worldAnchored: true,
          ux: 0.32,
          uy: 0.62,
          scale: 1.0,
          rotationDeg: 0,
          startTime: 1.2,
          endTime: 8.6,
          enterDur: 0.45,
          exitDur: 0.3,
          easing: 'springPop',
          color: '#FFB82E',
          secondaryColor: '#3CF0FF',
          opacity: 1,
          blendMode: 'source-over',
          params: { title: 'WORLD ANCHOR', subtitle: 'ux: 0.32 • uy: 0.62', side: 'right' },
        },
        {
          id: 'fx-osc-1',
          type: 'voice-oscilloscope',
          label: 'Live Voice CRT Scope',
          enabled: true,
          worldAnchored: true,
          ux: 0.74,
          uy: 0.68,
          scale: 1.0,
          rotationDeg: 0,
          startTime: 0.4,
          endTime: 8.9,
          enterDur: 0.4,
          exitDur: 0.3,
          easing: 'easeOutExpo',
          color: '#3CF0FF',
          secondaryColor: '#FF4D42',
          opacity: 0.95,
          blendMode: 'source-over',
          params: { width: 290, height: 110, label: 'VOICE TELEMETRY' },
        },
      ],
    },
    {
      id: 'scene-1',
      index: 1,
      title: 'Scene 2 — Live Reveal & Stamp',
      startTime: 9.0,
      endTime: 16.0,
      backgroundColor: '#120D10',
      handheldAmp: 0.55,
      transition: 'light-leak',
      cameraTrack: [
        { id: 'c1-0', t: 0, ux: 0.5, uy: 0.5, zoom: 1.12, tiltDeg: 1.2, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.75, shakeImpulse: 0.3 },
        { id: 'c1-1', t: 3.1, ux: 0.5, uy: 0.5, zoom: 1.22, tiltDeg: -1.5, whipDur: 0.4, easing: 'easeOutExpo', whipBlur: 0.6, shakeImpulse: 0.9 },
      ],
      fxLayers: [
        {
          id: 'fx-term-1',
          type: meta.id === 'repo-launch-video' ? 'code-terminal' : 'infographic-card',
          label: meta.id === 'repo-launch-video' ? 'CLI Terminal Stage' : 'Key Stat Reveal',
          enabled: true,
          worldAnchored: true,
          ux: 0.34,
          uy: 0.58,
          scale: 1.0,
          rotationDeg: 0,
          startTime: 0.4,
          endTime: 6.8,
          enterDur: 0.5,
          exitDur: 0.3,
          easing: 'springPop',
          color: '#3CF0FF',
          secondaryColor: '#FFB82E',
          opacity: 1,
          blendMode: 'source-over',
          params:
            meta.id === 'repo-launch-video'
              ? {
                  title: 'motionforge-cli',
                  lines: ['$ npm run studio', '✓ 12 skills loaded', '✓ MCP bridge online', '✓ Rendering 1080p bt709...'],
                }
              : {
                  kicker: 'MOTIONFORGE ENGINE',
                  value: '12',
                  suffix: ' SKILLS',
                  caption: 'Live MCP + 2.5D Compositor',
                },
        },
        {
          id: 'fx-stamp-1',
          type: 'stamp-slam',
          label: 'Declassified Stamp Slam',
          enabled: true,
          worldAnchored: true,
          ux: 0.68,
          uy: 0.62,
          scale: 1.0,
          rotationDeg: -9,
          startTime: 3.0,
          endTime: 6.8,
          enterDur: 0.28,
          exitDur: 0.3,
          easing: 'easeOutExpo',
          color: '#FF4D42',
          secondaryColor: '#FAF0DC',
          opacity: 1,
          blendMode: 'source-over',
          params: { text: 'MCP CONNECTED', subtext: 'LIVE SYNC ACTIVE' },
        },
      ],
    },
  ];

  return base;
}
