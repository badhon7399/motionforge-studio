import { z } from 'zod';

export const SkillIdSchema = z.enum([
  'cinematic-motion-doc',
  'signal-run',
  'chart-animation',
  'animated-infographic',
  'explainer-video',
  'javascript-animation',
  'lower-thirds',
  'remotion-video',
  'repo-launch-video',
  'talking-head-b-roll',
  'motion-art-direction',
  'animation-principles',
]);
export type SkillId = z.infer<typeof SkillIdSchema>;

export const ArtDirectionPresetIdSchema = z.enum([
  'kinetic-sharp',
  'kodachrome-35mm',
  'noir-tungsten',
  'cold-war-phosphor',
  'editorial-clean',
  'cyber-signal',
]);
export type ArtDirectionPresetId = z.infer<typeof ArtDirectionPresetIdSchema>;

export const EasingTypeSchema = z.enum([
  'linear',
  'easeOutExpo',
  'easeInOutCubic',
  'easeOutBack',
  'springPop',
  'cubicBezier',
]);
export type EasingType = z.infer<typeof EasingTypeSchema>;

export const SubtitleZoneSchema = z.enum([
  'top-left',
  'upper-left',
  'mid-left',
  'top-right',
  'mid-right',
  'center-high',
  'center',
  'lower-third',
]);
export type SubtitleZone = z.infer<typeof SubtitleZoneSchema>;

export const FontFamilyKeySchema = z.enum([
  'Anton',
  'SpecialElite',
  'SerifBoldIt',
  'SerifBold',
  'MonoBold',
  'InterBold',
]);
export type FontFamilyKey = z.infer<typeof FontFamilyKeySchema>;

export const ArtDirectionSchema = z.object({
  preset: ArtDirectionPresetIdSchema.default('kodachrome-35mm'),
  background: z.string().default('#0B0D12'),
  primaryAccent: z.string().default('#3CF0FF'),
  secondaryAccent: z.string().default('#FFB82E'),
  dangerAccent: z.string().default('#FF4D42'),
  creamText: z.string().default('#FAF0DC'),
  filmGrain: z.number().min(0).max(1).default(0.18),
  vignette: z.number().min(0).max(1).default(0.45),
  lightLeaks: z.boolean().default(true),
  dustParallax: z.number().min(0).max(2).default(1.35),
  letterbox: z.number().min(0).max(0.15).default(0),
  enforceNonBottomSubtitles: z.boolean().default(true),
});
export type ArtDirection = z.infer<typeof ArtDirectionSchema>;

export const CameraKeyframeSchema = z.object({
  id: z.string(),
  t: z.number().min(0), // seconds relative to scene start
  ux: z.number().min(0).max(1).default(0.5),
  uy: z.number().min(0).max(1).default(0.5),
  zoom: z.number().min(0.8).max(3.5).default(1.08),
  tiltDeg: z.number().min(-12).max(12).default(0),
  whipDur: z.number().min(0.05).max(3).default(0.45),
  easing: EasingTypeSchema.default('easeOutExpo'),
  bezier: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
  whipBlur: z.number().min(0).max(1).default(0.65),
  shakeImpulse: z.number().min(0).max(2).default(0),
});
export type CameraKeyframe = z.infer<typeof CameraKeyframeSchema>;

export const FXTypeSchema = z.enum([
  'callout-pin',
  'stamp-slam',
  'redaction-bar',
  'detective-string',
  'radar-hud',
  'energy-arc',
  'blueprint-caliper',
  'voice-oscilloscope',
  'analog-gauge',
  'inventory-matrix',
  'spinning-rotor',
  'animated-chart',
  'infographic-card',
  'lower-third-strap',
  'code-terminal',
  'custom-js',
  'caption-kit',
  'isotype-grid',
  'process-diagram',
  'document-highlight',
  'map-pin-route',
  'pull-quote',
  'big-counter',
  'strikethrough-fix',
  'swiss-poster',
]);
export type FXType = z.infer<typeof FXTypeSchema>;

export const FXLayerSchema = z.object({
  id: z.string(),
  type: FXTypeSchema,
  label: z.string().default('FX Layer'),
  enabled: z.boolean().default(true),
  worldAnchored: z.boolean().default(true), // moves with 2.5D camera when true, screen-space when false
  ux: z.number().min(0).max(1).default(0.5),
  uy: z.number().min(0).max(1).default(0.5),
  ux2: z.number().min(0).max(1).optional(), // end anchor for strings, calipers, arcs
  uy2: z.number().min(0).max(1).optional(),
  scale: z.number().min(0.2).max(4).default(1),
  rotationDeg: z.number().min(-180).max(180).default(0),
  startTime: z.number().min(0).default(0), // seconds relative to scene start
  endTime: z.number().min(0).default(999),
  enterDur: z.number().min(0.05).max(3).default(0.45),
  exitDur: z.number().min(0.05).max(3).default(0.3),
  easing: EasingTypeSchema.default('springPop'),
  color: z.string().default('#3CF0FF'),
  secondaryColor: z.string().default('#FFB82E'),
  opacity: z.number().min(0).max(1).default(1),
  blendMode: z.enum(['source-over', 'screen', 'lighter', 'multiply']).default('source-over'),
  params: z.record(z.any()).default({}),
  customCode: z.string().optional(),
});
export type FXLayer = z.infer<typeof FXLayerSchema>;

export const SceneSchema = z.object({
  id: z.string(),
  index: z.number().int().min(0),
  title: z.string(),
  startTime: z.number().min(0),
  endTime: z.number().min(0),
  platePath: z.string().optional(), // relative to project dir e.g. plates/s0.jpg
  platePrompt: z.string().optional(),
  backgroundColor: z.string().default('#0B0D12'),
  handheldAmp: z.number().min(0).max(2).default(0.65),
  transition: z.enum(['light-leak', 'whip-cut', 'crossfade', 'hard-cut']).default('light-leak'),
  cameraTrack: z.array(CameraKeyframeSchema).default([]),
  fxLayers: z.array(FXLayerSchema).default([]),
  customSceneJS: z.string().optional(),
});
export type Scene = z.infer<typeof SceneSchema>;

export const PhraseItemSchema = z.object({
  id: z.string(),
  sceneIndex: z.number().int().min(0),
  voice: z.string(),
  displayText: z.string().optional(),
  zone: SubtitleZoneSchema.default('top-left'),
  start: z.number().min(0).default(0),
  dur: z.number().min(0).default(3),
  end: z.number().min(0).default(3),
  audioPath: z.string().optional(),
  voiceOverride: z.string().optional(),
  speedOverride: z.number().min(0.6).max(1.6).optional(),
});
export type PhraseItem = z.infer<typeof PhraseItemSchema>;

export const SubtitleWordSchema = z.object({
  text: z.string(),
  start: z.number(),
  end: z.number(),
  color: z.string().optional(),
  font: FontFamilyKeySchema.optional(),
  highlightBg: z.string().optional(),
  underline: z.boolean().optional(),
});
export type SubtitleWord = z.infer<typeof SubtitleWordSchema>;

export const SubtitleClusterSchema = z.object({
  id: z.string(),
  phraseId: z.string(),
  sceneIndex: z.number().int().min(0),
  zone: SubtitleZoneSchema.default('top-left'),
  start: z.number(),
  end: z.number(),
  tiltDeg: z.number().default(-1.4),
  words: z.array(SubtitleWordSchema),
});
export type SubtitleCluster = z.infer<typeof SubtitleClusterSchema>;

export const AudioConfigSchema = z.object({
  ttsProvider: z.enum(['easyvoice-kokoro', 'edge-tts', 'custom-upload']).default('easyvoice-kokoro'),
  voice: z.string().default('bm_daniel'),
  speed: z.number().min(0.7).max(1.5).default(1.06),
  introGap: z.number().min(0).max(5).default(0.75),
  sceneGap: z.number().min(0).max(3).default(0.55),
  phraseGap: z.number().min(0).max(2).default(0.18),
  outroGap: z.number().min(0).max(8).default(2.3),
  scoreStyle: z.enum(['thriller-120bpm', 'ambient-pulse', 'saas-uplift', 'dark-cyber', 'none']).default('thriller-120bpm'),
  scoreBpm: z.number().min(60).max(180).default(120),
  scoreGain: z.number().min(0).max(1.5).default(0.42),
  duckingDepth: z.number().min(0).max(0.95).default(0.68),
  whipSfxEnabled: z.boolean().default(true),
  stampSfxEnabled: z.boolean().default(true),
  masterWavPath: z.string().optional(),
  voiceEnvPath: z.string().optional(),
});
export type AudioConfig = z.infer<typeof AudioConfigSchema>;

export const SignalRunConfigSchema = z.object({
  openingWords: z.array(z.string()).length(5).default(['WATCH', 'THIS', 'WORLD', 'WAKE', 'UP']),
  gateMessages: z.array(z.string()).length(4).default(['SIGNAL LOCKED', 'FREQUENCY LIVE', 'ZERO LATENCY', 'OVERRIDE']),
  studioLabels: z.array(z.string()).length(4).default(['CAM 01', 'V-SYNC', 'CRT-ARRAY', 'MASTER']),
  actionLabel: z.string().default('COMMENT'),
  finalKeyword: z.string().default('CODE'),
});
export type SignalRunConfig = z.infer<typeof SignalRunConfigSchema>;

export const MotionProjectSchema = z.object({
  version: z.literal('1.0.0').default('1.0.0'),
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  skillBlueprint: SkillIdSchema.default('cinematic-motion-doc'),
  description: z.string().default(''),
  width: z.number().int().min(360).max(3840).default(1920),
  height: z.number().int().min(360).max(3840).default(1080),
  fps: z.number().int().min(24).max(60).default(30),
  duration: z.number().min(1).default(24),
  transparentBackground: z.boolean().default(false),
  artDirection: ArtDirectionSchema.default({}),
  audio: AudioConfigSchema.default({}),
  phrases: z.array(PhraseItemSchema).default([]),
  subtitleClusters: z.array(SubtitleClusterSchema).default([]),
  displaySubs: z.array(z.tuple([z.string(), z.string()])).default([]),
  highlightKeywords: z.object({
    red: z.array(z.string()).default([]),
    cyan: z.array(z.string()).default([]),
    gold: z.array(z.string()).default([]),
  }).default({}),
  scenes: z.array(SceneSchema).default([]),
  signalRun: SignalRunConfigSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type MotionProject = z.infer<typeof MotionProjectSchema>;

export const QAIssueSchema = z.object({
  severity: z.enum(['error', 'warning', 'info']),
  code: z.string(),
  frame: z.number().int(),
  timeSec: z.number(),
  sceneIndex: z.number().int(),
  layerId: z.string().optional(),
  message: z.string(),
});
export type QAIssue = z.infer<typeof QAIssueSchema>;

export const QAAuditReportSchema = z.object({
  projectId: z.string(),
  auditedFrames: z.array(z.number().int()),
  passed: z.boolean(),
  issues: z.array(QAIssueSchema),
  stillPaths: z.array(z.string()).default([]),
  contactSheetPath: z.string().optional(),
});
export type QAAuditReport = z.infer<typeof QAAuditReportSchema>;
