import type { ArtDirectionPresetId, FXType } from './schema.js';

export type EffectCategoryId =
  | 'openings'
  | 'transitions'
  | 'motion-graphics'
  | 'typography'
  | 'maps'
  | 'charts'
  | 'archive'
  | 'camera'
  | 'vfx'
  | 'compositing'
  | 'layouts'
  | 'grading'
  | 'sound';

export interface EffectCategoryMeta {
  id: EffectCategoryId;
  name: string;
  prefix: string;
  count: number;
}

export interface DocumentaryEffect {
  id: string;
  category: EffectCategoryId;
  title: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  verified: boolean;
  /** Drives the live animated mini-canvas demo in the Effects Library */
  previewKind:
    | 'evidence-circle'
    | 'headline-match'
    | 'match-cut'
    | 'whip-pan'
    | 'light-leak'
    | 'map-route'
    | 'map-3d-pin'
    | 'bar-race'
    | 'isotype-grid'
    | 'process-flow'
    | 'newspaper-zoom'
    | 'highlighter-quote'
    | 'big-counter'
    | 'strike-fix'
    | 'dolly-parallax'
    | 'hud-target'
    | 'stamp-ledger'
    | 'split-screen'
    | 'grade-swatch'
    | 'sound-wave';
  /** Direct 1-click recipe applied to the active MotionForge scene */
  applyRecipe: {
    fxType?: FXType;
    fxParams?: Record<string, unknown>;
    fxColor?: string;
    worldAnchored?: boolean;
    transition?: 'light-leak' | 'whip-cut' | 'crossfade' | 'hard-cut';
    artPreset?: ArtDirectionPresetId;
    cameraAction?: 'slow-push' | 'pull-back' | 'whip-zoom' | 'dolly-tilt' | 'impact-shake' | 'handheld-drift';
    scoreStyle?: 'thriller-120bpm' | 'ambient-pulse' | 'saas-uplift' | 'dark-cyber';
  };
}

export const EFFECT_CATEGORIES: EffectCategoryMeta[] = [
  { id: 'openings', name: 'Openings and outros', prefix: 'OPN', count: 12 },
  { id: 'transitions', name: 'Transitions', prefix: 'TRN', count: 20 },
  { id: 'motion-graphics', name: 'Motion graphics', prefix: 'MGR', count: 17 },
  { id: 'typography', name: 'Typography', prefix: 'TYP', count: 14 },
  { id: 'maps', name: 'Maps', prefix: 'MAP', count: 18 },
  { id: 'charts', name: 'Charts and infographics', prefix: 'INF', count: 16 },
  { id: 'archive', name: 'Archive and history', prefix: 'ARC', count: 14 },
  { id: 'camera', name: 'Camera moves', prefix: 'CAM', count: 12 },
  { id: 'vfx', name: 'Visual effects', prefix: 'VFX', count: 12 },
  { id: 'compositing', name: 'Compositing and AI', prefix: 'CMP', count: 13 },
  { id: 'layouts', name: 'Layouts', prefix: 'LAY', count: 11 },
  { id: 'grading', name: 'Colour grading', prefix: 'GRD', count: 8 },
  { id: 'sound', name: 'Sound design', prefix: 'SND', count: 21 },
];

type RawItem = [
  string, // title
  string, // description
  'Beginner' | 'Intermediate' | 'Advanced',
  DocumentaryEffect['previewKind'],
  DocumentaryEffect['applyRecipe']
];

const RAW_BY_CATEGORY: Record<EffectCategoryId, RawItem[]> = {
  openings: [
    ['Cold-open question over evidence', 'The incident or document plays at once, annotated with the core question spoken over it.', 'Intermediate', 'evidence-circle', { fxType: 'callout-pin', fxParams: { title: 'KEY EVIDENCE', subtitle: 'WHY DID THIS HAPPEN?' } }],
    ['Headline chorus match-cut', 'Multiple newspaper sources say the same thing in quick succession with the key word pinned in place.', 'Intermediate', 'headline-match', { fxType: 'document-highlight', fxParams: { headline: 'THE BRIDGE DISPATCH', highlight: 'BREAKING' } }],
    ['Flash-forward then rewind', 'A climax moment plays, then time visibly runs back to the start of the investigation.', 'Intermediate', 'whip-pan', { cameraAction: 'whip-zoom', transition: 'whip-cut' }],
    ['Object-led open', 'One physical clue fills the opening frame: a badge, pocket watch, or empty chair.', 'Beginner', 'evidence-circle', { fxType: 'callout-pin', fxParams: { title: 'EXHIBIT 01', subtitle: 'RECOVERED AT SCENE' } }],
    ['Silent archival open', 'Period footage or photograph plays without voiceover for 3 seconds to anchor the era.', 'Beginner', 'newspaper-zoom', { cameraAction: 'slow-push' }],
    ['Title drop after hook', 'A hook runs, everything clears to a bold bilingual or editorial chapter title card.', 'Beginner', 'headline-match', { fxType: 'caption-kit', worldAnchored: false, fxParams: { kitId: 'masthead-verdict', smallLine: 'CHAPTER ONE', mainWord: 'THE VERDICT' } }],
    ['Shift into the scene', 'The title text rests inside the world plane and the camera pushes straight past it.', 'Intermediate', 'dolly-parallax', { fxType: 'caption-kit', worldAnchored: true, fxParams: { kitId: 'freedom-poster', smallLine: 'DOCUMENTARY', mainWord: 'ENTER SCENE' } }],
    ['Montage title sequence', 'Rapid 0.8s documentary cuts layered with date ticks and archival typography.', 'Advanced', 'light-leak', { transition: 'light-leak', cameraAction: 'whip-zoom' }],
    ['Calendar date flip open', 'Date digits flip rapidly (25 · 26 · 27) locking onto the exact historic day.', 'Intermediate', 'big-counter', { fxType: 'caption-kit', worldAnchored: false, fxParams: { kitId: 'wood-type-1971', smallLine: 'DHAKA', mainWord: '26 March 1971' } }],
    ['Ledger stamp open', 'An official wooden rubber stamp slams down onto an open archival ledger book.', 'Intermediate', 'stamp-ledger', { fxType: 'stamp-slam', fxParams: { text: 'DECLASSIFIED', subtext: 'OFFICIAL ARCHIVE' } }],
    ['Thesis end-card', 'Final summary statement settles over slowed ambient score with quiet citation.', 'Beginner', 'highlighter-quote', { fxType: 'pull-quote', worldAnchored: false, fxParams: { quote: 'History rarely hides its clues — we only stop looking.', source: 'FINAL THESIS' } }],
    ['Archival credits roll', 'Clean monochrome credits paired with source bibliography and quiet room tone.', 'Beginner', 'strike-fix', { fxType: 'caption-kit', worldAnchored: false, fxParams: { kitId: 'old-cinema', smallLine: 'PRODUCED IN MOTIONFORGE', mainWord: 'FINIS' } }],
  ],
  transitions: [
    ['Motivated hard cut', 'Shot A ends and shot B starts cleanly on an action or audio beat.', 'Beginner', 'match-cut', { transition: 'hard-cut' }],
    ['J-cut and L-cut', 'Picture cuts cleanly while sound crosses the edit: audio arrives early or lingers late.', 'Beginner', 'sound-wave', { transition: 'hard-cut' }],
    ['Graphic match cut', 'A circular or geometric shape in shot A is replaced on one frame by a like shape in B (clock to globe).', 'Intermediate', 'match-cut', { transition: 'whip-cut', cameraAction: 'whip-zoom' }],
    ['Action match cut', 'A physical movement starts in shot A and finishes seamlessly in shot B.', 'Intermediate', 'match-cut', { transition: 'whip-cut' }],
    ['Seamless zoom-through', 'The camera accelerates into shot A and decelerates smoothly out of shot B as one push.', 'Intermediate', 'dolly-parallax', { cameraAction: 'whip-zoom', transition: 'whip-cut' }],
    ['Whip pan', 'A fast sideways blur bridges two scenes with a frame-locked whoosh.', 'Intermediate', 'whip-pan', { cameraAction: 'whip-zoom', transition: 'whip-cut' }],
    ['Push transition with overshoot-free easing', 'Scene B slides in and shoves A off with crisp exponential deceleration.', 'Beginner', 'whip-pan', { transition: 'whip-cut' }],
    ['Speed-ramp transition', 'Motion accelerates rapidly into the cut and settles back to normal speed.', 'Intermediate', 'whip-pan', { cameraAction: 'whip-zoom' }],
    ['Directional motion-blur transition', 'A short directional streak along one axis swallows the edit.', 'Beginner', 'whip-pan', { cameraAction: 'whip-zoom' }],
    ['Focus-pull blur transition', 'Shot A goes soft, cuts at peak defocus, and snaps crisp on shot B.', 'Beginner', 'dolly-parallax', { transition: 'crossfade' }],
    ['Film burn and light leak', 'A warm 16mm Kodachrome orange flare floods the frame and clears on the new shot.', 'Beginner', 'light-leak', { transition: 'light-leak', artPreset: 'kodachrome-35mm' }],
    ['Glitch and signal-loss cut', 'A brief CRT scanline tear and RGB split bridges two tech or surveillance shots.', 'Intermediate', 'hud-target', { transition: 'whip-cut', artPreset: 'cyber-signal' }],
    ['Shape morph transition', 'One flat graphic shape deforms into another: a country becomes a bar, a dot becomes a seal.', 'Intermediate', 'map-route', { transition: 'crossfade' }],
    ['Mask wipe by foreground object', 'A moving foreground pillar, person, or vehicle passes close to lens revealing shot B.', 'Intermediate', 'whip-pan', { transition: 'whip-cut' }],
    ['Parallax layer transition', 'Depth planes slide past at different speeds and scene B layers arrive together.', 'Advanced', 'dolly-parallax', { cameraAction: 'dolly-tilt' }],
    ['Page and paper transition', 'An archival sheet turns or newspaper page sweeps across to reveal the next plate.', 'Intermediate', 'newspaper-zoom', { transition: 'crossfade' }],
    ['Match-cut satellite-to-street dive', 'High-altitude map zooms straight down into ground-level street photography.', 'Advanced', 'map-3d-pin', { fxType: 'map-pin-route', cameraAction: 'whip-zoom' }],
    ['Ink bleed dissolve', 'Dark ink spreads across paper grain to dissolve into the next historical still.', 'Intermediate', 'stamp-ledger', { transition: 'crossfade' }],
    ['Shutter flash cut', 'A 2-frame vintage camera shutter white flash + mechanical click transitions photos.', 'Beginner', 'light-leak', { transition: 'light-leak' }],
    ['Redaction swipe transition', 'A bold black FOIA redaction bar zips across screen wiping into the new scene.', 'Beginner', 'strike-fix', { fxType: 'redaction-bar', fxParams: { width: 1600, height: 180, label: 'REDACTED' } }],
  ],
  'motion-graphics': [
    ['Shape-layer build', 'A diagram assembles from simple parts: tokens, rules, arrows and figures arrive one by one.', 'Beginner', 'process-flow', { fxType: 'process-diagram', worldAnchored: false, fxParams: { steps: ['Token', 'Rule', 'Arrow', 'Outcome'] } }],
    ['Trim-path outline draw', 'An SVG/vector outline draws itself live onto the scene like architectural ink.', 'Beginner', 'hud-target', { fxType: 'blueprint-caliper', fxParams: { dimension: '187 FT' } }],
    ['Animated process diagram', 'Steps appear in order joined by animated arrows so cause leads visibly to effect.', 'Beginner', 'process-flow', { fxType: 'process-diagram', worldAnchored: false, fxParams: { steps: ['Dirty Cash', 'Casino Chips', 'Clean Cheque', 'Property'] } }],
    ['Exploded view and cutaway', 'A machine or structure separates along an axis revealing internal blueprint layers.', 'Advanced', 'hud-target', { fxType: 'blueprint-caliper', fxParams: { dimension: 'CORE SECTION' } }],
    ['Interface and screen recreation', 'Clean rebuild of a bank transfer, chat, phone, or terminal screen showing only key fields.', 'Intermediate', 'newspaper-zoom', { fxType: 'code-terminal', worldAnchored: false, fxParams: { title: 'PAYMENT ORDER // SWIFT', lines: ['FROM: Central Reserve Acct', 'AMOUNT: $20,000,000', 'TO: Shalika Foundation [FLAGGED]', '✓ Stopped for query — 1 letter saved $20M'] } }],
    ['HUD and targeting overlay', 'A thin reticle, bracket, or radar sweep sits sparingly on satellite or surveillance footage.', 'Intermediate', 'hud-target', { fxType: 'radar-hud', fxParams: { radius: 135, label: 'TARGET LOCKED' } }],
    ['Tracked callout', 'A dot sits on a person or object with a crisp leader line and smoked-glass fact badge.', 'Intermediate', 'evidence-circle', { fxType: 'callout-pin', fxParams: { title: 'TRACKED SUBJECT', subtitle: 'CONFIRMED LOCATION' } }],
    ['Particle dispersal', 'A number, figure, or object breaks into drifting sparks/grains representing loss or decay.', 'Intermediate', 'big-counter', { fxType: 'energy-arc', fxColor: '#FFB82E' }],
    ['Network and connection web', 'Photos or entity nodes joined by animated lines revealing hidden ownership webs.', 'Intermediate', 'evidence-circle', { fxType: 'detective-string', fxColor: '#FF4D42' }],
    ['Evidence board', 'Photos, notes, and red detective string pinned one at a time on a dark corkboard.', 'Intermediate', 'evidence-circle', { fxType: 'detective-string', fxColor: '#FF4D42' }],
    ['Looping texture and animated fill', 'Subtle boiling paper, halftone dots, or spinning mechanical rotors keep static frames alive.', 'Beginner', 'hud-target', { fxType: 'spinning-rotor', fxParams: { radius: 115 } }],
    ['Voice-reactive CRT oscilloscope', 'Live phosphor waveform driven frame-by-frame by the narrator RMS voice envelope.', 'Intermediate', 'sound-wave', { fxType: 'voice-oscilloscope', fxParams: { label: 'AUDIO TELEMETRY' } }],
    ['Analog needle dial gauge', 'Vintage semicircular pressure/radiation/voltage gauge reacting live to narration.', 'Beginner', 'hud-target', { fxType: 'analog-gauge', fxParams: { label: 'SIGNAL LOAD', value: 0.62 } }],
    ['Inventory / missing-items matrix', 'Numbered grid of crates/trunks where missing items flash crimson X.', 'Intermediate', 'isotype-grid', { fxType: 'inventory-matrix', fxParams: { title: 'ARCHIVE TRUNKS', cols: 5, rows: 4, missing: 5 } }],
    ['Blueprint dimension caliper', 'Architectural measurement bar with end-ticks and live animated dimension readout.', 'Beginner', 'hud-target', { fxType: 'blueprint-caliper', fxParams: { dimension: '330 METERS' } }],
    ['Energy / electrical arc discharge', 'High-voltage procedural lightning bolt with screen-blended room illumination.', 'Advanced', 'hud-target', { fxType: 'energy-arc', fxColor: '#3CF0FF' }],
    ['Procedural custom canvas layer', 'Deterministic JS code drawer for bespoke algorithmic diagrams & zero-asset art.', 'Advanced', 'process-flow', { fxType: 'custom-js' }],
  ],
  typography: [
    ['Giant type behind subject', 'A massive display word sits between background and foreground subject.', 'Intermediate', 'headline-match', { fxType: 'caption-kit', worldAnchored: true, fxParams: { kitId: 'freedom-poster', smallLine: '1971', mainWord: 'DHAKA' } }],
    ['Chapter card', 'A deliberate pause in the edit: a chapter number, year, or thesis title on its own ground.', 'Beginner', 'headline-match', { fxType: 'caption-kit', worldAnchored: false, fxParams: { kitId: 'first-press-1778', smallLine: 'PART ONE', mainWord: 'Printed 1778' } }],
    ['Lower third', 'A speaker name and role in two crisp lines with an animated accent bar.', 'Beginner', 'headline-match', { fxType: 'lower-third-strap', worldAnchored: false, fxParams: { title: 'CYRIL RADCLIFFE', subtitle: 'CHAIRMAN OF THE BOUNDARY COMMISSION, 1947', tag: 'ARCHIVE' } }],
    ['Location and date stamp', 'Place and date set cleanly in a corner with mono typewriter timing.', 'Beginner', 'newspaper-zoom', { fxType: 'callout-pin', worldAnchored: false, fxParams: { title: '4 MARCH 1915', subtitle: 'PAKSEY, EAST BENGAL' } }],
    ['Pull quote with highlighter', 'An archival quotation beside its source portrait with a live yellow/crimson marker swipe.', 'Beginner', 'highlighter-quote', { fxType: 'pull-quote', worldAnchored: false, fxParams: { quote: 'The river moves its banks almost every single year.', highlight: 'moves its banks', source: 'ENGINEERING SURVEY, 1912' } }],
    ['Big number count-up', 'One large hero figure climbs smoothly to its final value with unit label.', 'Beginner', 'big-counter', { fxType: 'big-counter', worldAnchored: false, fxParams: { value: 1303, label: 'TONS OF STEEL SPAN', prefix: '', suffix: '' } }],
    ['Strike-through and correction', 'A false claim is crossed out with a brisk crimson stroke and the truth appears beside it.', 'Beginner', 'strike-fix', { fxType: 'strikethrough-fix', worldAnchored: false, fxParams: { wrongText: 'You can see the Great Wall from the Moon', rightText: 'Not visible to the naked eye from orbit' } }],
    ['Restrained editorial captions', 'Small readable sentence-case lines held quietly with zero gimmicks.', 'Beginner', 'highlighter-quote', { fxType: 'pull-quote', worldAnchored: false, fxParams: { quote: 'A calm statement held cleanly for the viewer to read.', source: '' } }],
    ['Quiet source citation line', 'Unobtrusive archival source attribution pinned neatly at upper-left or lower-right.', 'Beginner', 'newspaper-zoom', { fxType: 'callout-pin', worldAnchored: false, fxParams: { title: 'SOURCE: CIA FOIA', subtitle: 'DECLASSIFIED AUGUST 2013' } }],
    ['5-font kinetic subtitle cluster', '2–4 word spring-popping clusters in upper/mid zones with color-coded emphasis.', 'Intermediate', 'headline-match', { fxType: 'caption-kit', worldAnchored: false, fxParams: { kitId: 'classified-wire', smallLine: 'LIVE KINETIC', mainWord: 'SUBTITLE CLUSTER' } }],
    ['Blackboard chalk sum', 'Chalk-textured economic figure or formula written onto dark green slate.', 'Beginner', 'big-counter', { fxType: 'caption-kit', worldAnchored: false, fxParams: { kitId: 'blackboard-chalk', smallLine: 'Total cost', mainWord: '30 Million' } }],
    ['Bilingual Bangla/English title card', 'Authentic Noto Serif Bengali paired with historical paper or parchment texture.', 'Beginner', 'headline-match', { fxType: 'caption-kit', worldAnchored: false, fxParams: { kitId: 'masthead-verdict', lang: 'bn', smallLine: 'আদালত', mainWord: 'রায় ঘোষণা' } }],
    ['Typewriter dossier line', 'Monospace SpecialElite characters stamping in sync with mechanical clacks.', 'Beginner', 'newspaper-zoom', { fxType: 'caption-kit', worldAnchored: false, fxParams: { kitId: 'typed-file', smallLine: 'DOSSIER 04', mainWord: 'Witness unnamed' } }],
    ['Rubber stamp verdict', 'Heavy 2.5x to 1.0x crimson ink stamp slamming with physical camera shake.', 'Beginner', 'stamp-ledger', { fxType: 'stamp-slam', fxParams: { text: 'REFUSED', subtext: 'ORDER #1971' } }],
  ],
  maps: [
    ['Slow push on textured map', 'A still archival or paper map grows subtly as a few clean labels fade in.', 'Beginner', 'map-route', { fxType: 'map-pin-route', fxParams: { title: 'BENGAL DELTA', fromLabel: 'Calcutta', toLabel: 'Dhaka' } }],
    ['2.5D tilted map parallax', 'Map lies on a tilted 3D perspective plane with glowing country outline and floating pins.', 'Intermediate', 'map-3d-pin', { fxType: 'map-pin-route', fxParams: { title: 'BANGLADESH', fromLabel: 'Chittagong', toLabel: 'Dhaka', tilted: true } }],
    ['Animated route line', 'A dashed or glowing line draws smoothly from origin to destination with a trailing head.', 'Beginner', 'map-route', { fxType: 'map-pin-route', fxParams: { title: 'TRADE ROUTE', fromLabel: 'London', toLabel: 'Hooghly' } }],
    ['Territory fill and border draw', 'A glowing border traces a territory, then subtle colour floods inside its boundaries.', 'Intermediate', 'map-3d-pin', { fxType: 'map-pin-route', fxParams: { title: 'TERRITORY LOCK', fromLabel: 'North', toLabel: 'South' } }],
    ['Spreading control over time', 'A shaded historical influence zone expands or shifts alongside a running year ticker.', 'Intermediate', 'map-route', { fxType: 'map-pin-route', fxParams: { title: '1968 EXPANSION', fromLabel: 'Origin', toLabel: 'Reach' } }],
    ['Globe-to-country dive', 'Smooth camera plunge from orbital Earth straight into a highlighted nation.', 'Advanced', 'map-3d-pin', { fxType: 'map-pin-route', cameraAction: 'whip-zoom' }],
    ['Satellite timelapse', 'Same satellite coordinates crossfading across decades (1984 to 2024) with year stamp.', 'Intermediate', 'map-route', { fxType: 'big-counter', fxParams: { value: 2024, label: 'SATELLITE EPOCH' } }],
    ['3D terrain flyover', 'Low-altitude camera gliding over shaded relief topography with elevation callouts.', 'Advanced', 'map-3d-pin', { cameraAction: 'dolly-tilt' }],
    ['Location pin and label system', '3D red pushpin drops into terrain with concentric ripple and crisp city badge.', 'Beginner', 'map-3d-pin', { fxType: 'map-pin-route', fxParams: { title: 'DHAKA, BANGLADESH', fromLabel: 'Delhi', toLabel: 'Dhaka' } }],
    ['Choropleth reveal', 'Regions illuminate by statistical intensity with a clean synchronized legend bar.', 'Intermediate', 'bar-race', { fxType: 'animated-chart', worldAnchored: false }],
    ['Border partition line draw', 'A red ink line slices across a historical map representing partition or ceasefire.', 'Intermediate', 'map-route', { fxType: 'detective-string', fxColor: '#FF4D42' }],
    ['River shift comparison', 'Two braided river channels overlay to show erosion and changing geography.', 'Intermediate', 'map-route', { fxType: 'map-pin-route' }],
    ['Maritime shipping lane', 'Curved naval arcs trace cargo or fleet movement across ocean basins.', 'Beginner', 'map-route', { fxType: 'map-pin-route' }],
    ['Flight corridor radar', 'High-altitude aircraft vector arc with live altitude & bearing telemetry.', 'Intermediate', 'hud-target', { fxType: 'radar-hud', fxParams: { label: 'FLIGHT CORRIDOR' } }],
    ['City street grid highlight', 'Urban block illuminates with neon pulse highlighting a key building or intersection.', 'Intermediate', 'hud-target', { fxType: 'callout-pin', fxParams: { title: 'SECTOR GRID', subtitle: 'URBAN COORDINATES' } }],
    ['Radius blast / range ring', 'Concentric distance rings expand outward (50 km, 200 km, 500 km) from an epicenter.', 'Beginner', 'hud-target', { fxType: 'radar-hud', fxParams: { label: 'RANGE 200 MI' } }],
    ['Inset minimap context', 'A small corner nation map highlights the exact zoomed-in district.', 'Beginner', 'map-3d-pin', { fxType: 'map-pin-route' }],
    ['Historical-to-modern map wipe', 'A 19th-century survey map wipes cleanly into modern satellite imagery.', 'Intermediate', 'newspaper-zoom', { fxType: 'blueprint-caliper', fxParams: { dimension: '1890 vs 2026' } }],
  ],
  charts: [
    ['Line chart draw with camera follow', 'A glowing data curve draws left-to-right while the camera tracks the rising tip.', 'Intermediate', 'bar-race', { fxType: 'animated-chart', worldAnchored: false }],
    ['Bar comparison to scale', 'Two to five bars grow from a crisp baseline to contrast dramatic magnitudes.', 'Beginner', 'bar-race', { fxType: 'animated-chart', worldAnchored: false }],
    ['Bar chart race', 'Ranked horizontal bars grow and overtake each other cleanly as a year counter climbs.', 'Intermediate', 'bar-race', { fxType: 'animated-chart', worldAnchored: false }],
    ['Unit and isotype count', 'A grid of small icons or figures fills in sequence so percentages (71% or 1,400) feel human.', 'Beginner', 'isotype-grid', { fxType: 'isotype-grid', worldAnchored: false, fxParams: { title: 'HUMAN SCALE IMPACT', total: 100, filled: 71, bigLabel: '71%', subtitle: 'OF THE POPULATION AFFECTED' } }],
    ['Scale zoom comparison', 'A small quantity is shown, then the camera pulls far out to reveal an enormous figure.', 'Intermediate', 'big-counter', { fxType: 'big-counter', worldAnchored: false, fxParams: { value: 30, suffix: 'M', label: 'TOTAL SCALE' } }],
    ['Sankey money flow', 'Ribbons split from a primary funding source into multiple destinations showing exact share.', 'Advanced', 'process-flow', { fxType: 'process-diagram', worldAnchored: false, fxParams: { steps: ['Treasury $100M', 'Shell Corp $62M', 'Offshore $38M'] } }],
    ['Annotated chart spotlight', 'A callout arrow freezes and highlights one decisive spike or crash on a graph.', 'Beginner', 'evidence-circle', { fxType: 'callout-pin', fxParams: { title: 'PEAK ANOMALY', subtitle: '+340% SPIKE' } }],
    ['Icon-led explainer card', 'Clean emblem + bold hero metric + two-line caption popping in with spring overshoot.', 'Beginner', 'big-counter', { fxType: 'infographic-card', worldAnchored: false }],
    ['Ownership and org chart', 'Hierarchical nodes drop in top-down revealing corporate or agency command chains.', 'Intermediate', 'process-flow', { fxType: 'process-diagram', worldAnchored: false, fxParams: { steps: ['Holding Co', 'Subsidiary A', 'Local Shell'] } }],
    ['Historical timeline ribbon', 'Horizontal year ruler scrolls smoothly stopping on key milestone dates.', 'Beginner', 'process-flow', { fxType: 'process-diagram', worldAnchored: false, fxParams: { steps: ['1947', '1952', '1971', '2026'] } }],
    ['Donut / radial share meter', 'Arc sweeps clockwise around a center percentage readout.', 'Beginner', 'isotype-grid', { fxType: 'analog-gauge', worldAnchored: false, fxParams: { label: '78% SHARE', value: 0.78 } }],
    ['Crowd / figure count field', 'Hundreds of lit figures represent casualties or witnesses (e.g., 1,400 count).', 'Advanced', 'isotype-grid', { fxType: 'isotype-grid', worldAnchored: false, fxParams: { title: 'ESTIMATED COUNT', total: 120, filled: 96, bigLabel: '1,400', subtitle: 'DOCUMENTED CASES' } }],
    ['Before vs After split stat', 'Dual side-by-side stat cards contrasting two eras or policies.', 'Beginner', 'split-screen', { fxType: 'infographic-card', worldAnchored: false }],
    ['Currency inflation counter', 'Historical sum ticks upward into modern purchasing-power equivalent.', 'Beginner', 'big-counter', { fxType: 'big-counter', worldAnchored: false, fxParams: { value: 500, prefix: '$', suffix: 'M', label: 'ADJUSTED VALUE' } }],
    ['Matrix scorecard', 'Grid of green checks and red crosses comparing institutions or countries.', 'Beginner', 'isotype-grid', { fxType: 'inventory-matrix', worldAnchored: false }],
    ['Live ticker banner', 'Continuous mono readout bar for financial or election-night telemetry.', 'Beginner', 'headline-match', { fxType: 'lower-third-strap', worldAnchored: false }],
  ],
  archive: [
    ['Period-map overlay', 'An old survey map fades and aligns over a modern satellite view.', 'Intermediate', 'map-route', { fxType: 'map-pin-route' }],
    ['Then-and-now alignment', 'An archival photograph registers onto the exact same modern architectural angle.', 'Intermediate', 'split-screen', { transition: 'crossfade' }],
    ['Colourisation reveal', 'A black-and-white historical still wipes smoothly into warm restored colour.', 'Beginner', 'grade-swatch', { artPreset: 'kodachrome-35mm' }],
    ['Historical scene from stills', 'Two or three archival photographs drift in layered depth as if crossing a space.', 'Intermediate', 'dolly-parallax', { cameraAction: 'dolly-tilt' }],
    ['Newspaper headline zoom', 'A broadsheet newspaper page zooms cleanly onto one highlighted headline and sub-deck.', 'Beginner', 'newspaper-zoom', { fxType: 'document-highlight', worldAnchored: false, fxParams: { headline: 'THE RIVER GAZETTE', subhead: 'HARDINGE BRIDGE OPENED', highlight: 'OPENED' } }],
    ['Document scan with highlight', 'A scanned memorandum tilts gently as a bright marker stroke sweeps across one crucial clause.', 'Beginner', 'highlighter-quote', { fxType: 'document-highlight', worldAnchored: false, fxParams: { headline: 'DECLASSIFIED MEMORANDUM', subhead: 'SECTION 4 — DIRECTIVE APPROVED', highlight: 'DIRECTIVE APPROVED' } }],
    ['Photo on textured surface', 'Archival print framed with white photo border and drop shadow resting on a wooden desk.', 'Beginner', 'newspaper-zoom', { cameraAction: 'slow-push' }],
    ['Framed low-quality footage', 'Small vintage clip sits inside an intentional dark editorial frame with date caption.', 'Beginner', 'split-screen', { fxType: 'callout-pin', fxParams: { title: 'ARCHIVAL REEL', subtitle: '16MM TRANSFER' } }],
    ['Pillarbox fill for 4:3 footage', 'Softly blurred zoomed copy fills the 16:9 flanks behind sharp 4:3 historical video.', 'Beginner', 'split-screen', { transition: 'hard-cut' }],
    ['Restoration and upscaling split', 'A moving vertical wipe contrasts damaged film grain against restored clarity.', 'Intermediate', 'split-screen', { fxType: 'blueprint-caliper', fxParams: { dimension: 'RESTORED 4K' } }],
    ['Rubber stamp on open ledger', 'An ink stamp slams onto an open archival book page with subtle paper dust.', 'Intermediate', 'stamp-ledger', { fxType: 'stamp-slam', fxParams: { text: 'APPROVED', subtext: 'LEDGER ENTRY #19' } }],
    ['FOIA redaction bar reveal', 'Black ink bars zip across classified names leaving only key dates exposed.', 'Beginner', 'strike-fix', { fxType: 'redaction-bar', fxParams: { width: 460, height: 54, label: 'FOIA EXEMPTION B1' } }],
    ['Microfilm scroll viewer', 'High-contrast cyan/green microfilm strip slides vertically into sharp focus.', 'Intermediate', 'hud-target', { artPreset: 'cold-war-phosphor' }],
    ['Archival cassette / reel spin', 'Analog tape reels rotate live in sync with voiceover playback.', 'Beginner', 'sound-wave', { fxType: 'spinning-rotor', fxParams: { radius: 90 } }],
  ],
  camera: [
    ['Slow push-in', 'The frame moves gently inward on one focal point to heighten tension.', 'Beginner', 'dolly-parallax', { cameraAction: 'slow-push' }],
    ['Pull-back reveal', 'The frame widens steadily so surrounding context enters around the subject.', 'Beginner', 'dolly-parallax', { cameraAction: 'pull-back' }],
    ['Dolly zoom', 'Subject stays steady while perspective warps dramatically behind it.', 'Advanced', 'dolly-parallax', { cameraAction: 'dolly-tilt' }],
    ['2.5D photo parallax', 'Cutout foreground subject and background drift at distinct depths.', 'Intermediate', 'dolly-parallax', { cameraAction: 'dolly-tilt' }],
    ['3D camera orbit', 'Camera arcs subtly around a central object or tilted map plane.', 'Intermediate', 'map-3d-pin', { cameraAction: 'dolly-tilt' }],
    ['Camera projection', 'A still photograph gains volumetric perspective depth as the lens glides forward.', 'Advanced', 'dolly-parallax', { cameraAction: 'slow-push' }],
    ['Simulated drone move', 'Elevated sweeping glide across landscapes or architectural plates.', 'Intermediate', 'map-3d-pin', { cameraAction: 'pull-back' }],
    ['Rack focus between layers', 'Depth-of-field shifts cleanly from foreground clue to background subject.', 'Intermediate', 'dolly-parallax', { cameraAction: 'slow-push' }],
    ['Handheld drift', 'Subtle organic vnoise cameraman breathing keeps every still alive.', 'Beginner', 'dolly-parallax', { cameraAction: 'handheld-drift' }],
    ['Impact camera shake', 'Decaying physical jolt synced to stamp slams, whip cuts, or explosions.', 'Beginner', 'stamp-ledger', { cameraAction: 'impact-shake' }],
    ['Snap-zoom whip', '0.45s easeOutExpo punch-in with directional whip-blur ghosting.', 'Intermediate', 'whip-pan', { cameraAction: 'whip-zoom' }],
    ['Dutch-angle tension tilt', '±2.5° horizon cant heightening mystery and investigative unease.', 'Beginner', 'dolly-parallax', { cameraAction: 'dolly-tilt' }],
  ],
  vfx: [
    ['35mm film grain & halation', 'Organic emulsion texture and warm highlight bloom across every frame.', 'Beginner', 'grade-swatch', { artPreset: 'kodachrome-35mm' }],
    ['16mm Kodachrome light leak', 'Warm amber edge flare washing across scene cuts.', 'Beginner', 'light-leak', { transition: 'light-leak' }],
    ['CRT phosphor scanlines', 'Subtle retro monitor scanlines and phosphor glow for tech/Cold War docs.', 'Beginner', 'hud-target', { artPreset: 'cold-war-phosphor' }],
    ['Foreground dust motes (1.35x)', 'Floating amber and cream dust particles moving faster than the camera plane.', 'Beginner', 'dolly-parallax', { artPreset: 'kodachrome-35mm' }],
    ['High-voltage energy arc', 'Crackling procedural lightning bolt with screen-blended ambient light flash.', 'Advanced', 'hud-target', { fxType: 'energy-arc' }],
    ['Vignette focus frame', 'Soft darkened corners drawing the viewer eye directly to the subject.', 'Beginner', 'grade-swatch', { artPreset: 'noir-tungsten' }],
    ['RGB chromatic glitch', 'Brief cyan/crimson channel separation on surveillance or cyber beats.', 'Intermediate', 'hud-target', { artPreset: 'cyber-signal' }],
    ['Atmospheric haze & vignette', 'Soft volumetric light shafts over dark documentary interiors.', 'Beginner', 'light-leak', { artPreset: 'noir-tungsten' }],
    ['Projector gate weave', 'Microscopic horizontal/vertical mechanical film jitter.', 'Beginner', 'dolly-parallax', { cameraAction: 'handheld-drift' }],
    ['Lens flare streak', 'Anamorphic horizontal cyan or gold flare across bright light sources.', 'Intermediate', 'light-leak', { artPreset: 'cyber-signal' }],
    ['Paper grain overlay', 'Tactile cotton/newsprint surface texture for archival plates.', 'Beginner', 'newspaper-zoom', { fxType: 'caption-kit', fxParams: { kitId: 'first-press-1778' } }],
    ['Spotlight isolation vignette', 'Circular pool of light illuminating one face or clue in a dark room.', 'Beginner', 'evidence-circle', { fxType: 'radar-hud' }],
  ],
  compositing: [
    ['Subject matte behind typography', 'Foreground subject layers cleanly in front of giant kinetic headlines.', 'Advanced', 'headline-match', { fxType: 'caption-kit' }],
    ['In-image world-anchored FX', 'Procedural graphics locked to normalized (ux, uy) coordinates inside the photo.', 'Intermediate', 'evidence-circle', { fxType: 'callout-pin' }],
    ['Screen-blended room illumination', 'Isolated screen blend-mode glow lighting up a photo without washing out ink badges.', 'Intermediate', 'hud-target', { fxType: 'energy-arc' }],
    ['Transparent alpha lower-third', 'RGBA broadcast overlay composited cleanly over external NLE footage.', 'Beginner', 'headline-match', { fxType: 'lower-third-strap', worldAnchored: false }],
    ['Talking-head B-roll overlay', 'Timed stat cards & infographics composited over a live speaker recording.', 'Intermediate', 'split-screen', { fxType: 'infographic-card', worldAnchored: false }],
    ['Picture-in-picture archival frame', 'Framed interview or TV clip floating beside live documentary annotations.', 'Beginner', 'split-screen', { fxType: 'callout-pin' }],
    ['Desk flat-lay composite', 'Multiple documents, stamps, and magnifying glass layered over a dark desk.', 'Intermediate', 'stamp-ledger', { fxType: 'document-highlight' }],
    ['Foreground mask wipe', 'Matte edge tracks a passing silhouette to reveal the incoming scene.', 'Advanced', 'whip-pan', { transition: 'whip-cut' }],
    ['AI cinema plate extension', '16:9 photorealistic plates generated via image-generator and anchored via coord grid.', 'Beginner', 'dolly-parallax', { cameraAction: 'slow-push' }],
    ['Multi-plane depth stack', 'Background plate, mid-plane graphics, and 1.35x foreground sparks.', 'Intermediate', 'dolly-parallax', { cameraAction: 'dolly-tilt' }],
    ['3D WebGL Signal Run composite', 'Three.js flying-TV portrait reel synced to custom words & synth audio.', 'Advanced', 'hud-target', { artPreset: 'cyber-signal' }],
    ['Alpha-only B-roll export', 'Exports transparent WebM VP9 or ProRes 4444 graphics track for Premiere/Resolve.', 'Beginner', 'headline-match', { fxType: 'lower-third-strap', worldAnchored: false }],
    ['Smart collision-free QA matte', 'Automated bounding-box verification preventing clipped or overlapping cards.', 'Beginner', 'evidence-circle', { fxType: 'callout-pin' }],
  ],
  layouts: [
    ['50/50 split-screen comparison', 'Two subjects or timelines compared side by side with a crisp divider.', 'Beginner', 'split-screen', { fxType: 'infographic-card', worldAnchored: false }],
    ['Interview PiP + sidebar title', 'Speaker box on right paired with bold Bangla/English title on left.', 'Beginner', 'split-screen', { fxType: 'lower-third-strap', worldAnchored: false }],
    ['Triple archival photo strip', 'Three period stills aligned horizontally with date stamps underneath.', 'Beginner', 'newspaper-zoom', { fxType: 'document-highlight', worldAnchored: false }],
    ['Bento metrics dashboard', 'Clean asymmetric grid of 3–4 animated stat cards & gauges.', 'Beginner', 'bar-race', { fxType: 'infographic-card', worldAnchored: false }],
    ['Non-bottom kinetic subtitle grid', 'Safe upper-left, upper-right, mid-left, mid-right, and center-high text zones.', 'Beginner', 'headline-match', { artPreset: 'kodachrome-35mm' }],
    ['Cinematic 2.39:1 letterbox', 'Wide anamorphic black bars framing dramatic investigative sequences.', 'Beginner', 'grade-swatch', { artPreset: 'noir-tungsten' }],
    ['9:16 vertical reel stack', 'Portrait composition tailored for Reels, Shorts, and TikTok documentaries.', 'Beginner', 'headline-match', { artPreset: 'cyber-signal' }],
    ['Dossier + magnifying spotlight', 'Full-frame archival paper with zoomed highlight inset.', 'Intermediate', 'newspaper-zoom', { fxType: 'document-highlight', worldAnchored: false }],
    ['Map + telemetry sidebar', 'Tilted 2.5D map flanked by live coordinates and timeline counter.', 'Intermediate', 'map-3d-pin', { fxType: 'map-pin-route' }],
    ['Terminal + callout stage', 'Continuous developer repo stage with live CLI typing and metric badges.', 'Beginner', 'process-flow', { fxType: 'code-terminal', worldAnchored: false }],
    ['Full-bleed chapter slate', 'Edge-to-edge textured caption kit pausing the edit for narrative breath.', 'Beginner', 'headline-match', { fxType: 'caption-kit', worldAnchored: false }],
  ],
  grading: [
    ['Kodachrome 35mm', 'Rich amber highlights, deep cobalt shadows, organic film grain & light leaks.', 'Beginner', 'grade-swatch', { artPreset: 'kodachrome-35mm' }],
    ['Kinetic-Sharp Modern', 'High-contrast electric cyan, gold, and crimson accents on obsidian dark.', 'Beginner', 'grade-swatch', { artPreset: 'kinetic-sharp' }],
    ['1940s Noir Tungsten', 'Warm brass desk-lamp tungsten against moody charcoal shadows + letterbox.', 'Beginner', 'grade-swatch', { artPreset: 'noir-tungsten' }],
    ['Cold War Phosphor', 'Emerald CRT phosphor green, olive shadows, and tactical amber accents.', 'Beginner', 'grade-swatch', { artPreset: 'cold-war-phosphor' }],
    ['Editorial Clean', 'Balanced neutral slate, crisp sky-blue & amber accents for Vox/explainers.', 'Beginner', 'grade-swatch', { artPreset: 'editorial-clean' }],
    ['Cyber Signal Neon', 'Deep midnight black with electric teal and magenta neon highlights.', 'Beginner', 'grade-swatch', { artPreset: 'cyber-signal' }],
    ['Archival Sepia Print', 'Warm faded sepia paper grade for 18th–19th century historical scenes.', 'Beginner', 'grade-swatch', { artPreset: 'noir-tungsten' }],
    ['Bleach Bypass Thriller', 'Desaturated high-contrast steel look for tense investigative reveals.', 'Intermediate', 'grade-swatch', { artPreset: 'kinetic-sharp' }],
  ],
  sound: [
    ['120 BPM analog thriller bass', 'Driving Moog-style 8th-note minor bassline with low-pass filter sweep.', 'Beginner', 'sound-wave', { scoreStyle: 'thriller-120bpm' }],
    ['Tape mellotron tension pad', 'Haunting minor chords with authentic retro tape wow and flutter.', 'Beginner', 'sound-wave', { scoreStyle: 'thriller-120bpm' }],
    ['Ambient investigative pulse', 'Sparse warm sub-pulse leaving wide breathing room for narration.', 'Beginner', 'sound-wave', { scoreStyle: 'ambient-pulse' }],
    ['SaaS uplift synth bed', 'Clean bright chord progression tailored for product explainers & charts.', 'Beginner', 'sound-wave', { scoreStyle: 'saas-uplift' }],
    ['Dark cyber industrial bed', 'Gritty low-end synth pulse for AI, hacking, and futuristic reels.', 'Beginner', 'sound-wave', { scoreStyle: 'dark-cyber' }],
    ['Camera whip whoosh', 'Band-passed stereo air sweep frame-locked to every whip-pan cut.', 'Beginner', 'sound-wave', { scoreStyle: 'thriller-120bpm' }],
    ['Heavy rubber stamp slam', 'Pitch-dropping sub-bass impact + crisp ink-pad transient on stamp reveal.', 'Beginner', 'stamp-ledger', { fxType: 'stamp-slam' }],
    ['Sidechain voice ducking', 'Smooth automatic music dip whenever the AI narrator speaks.', 'Beginner', 'sound-wave', { scoreStyle: 'thriller-120bpm' }],
    ['Voice-envelope reactive sync', '30fps RMS amplitude export driving live CRT scopes and gauges.', 'Intermediate', 'sound-wave', { fxType: 'voice-oscilloscope' }],
    ['EasyVoice Kokoro-82m narrator', 'Phrase-locked British/American neural documentary voiceover.', 'Beginner', 'sound-wave', { scoreStyle: 'thriller-120bpm' }],
    ['Edge-TTS multi-language voice', 'Zero-cost neural voice synthesis including English and Bengali.', 'Beginner', 'sound-wave', { scoreStyle: 'ambient-pulse' }],
    ['Sub-bass reveal boom', 'Deep cinematic low-end hit punctuating major plot twists.', 'Beginner', 'sound-wave', { scoreStyle: 'thriller-120bpm' }],
    ['Typewriter key clacks', 'Crisp mechanical keystrokes synced to Typed File & terminal reveals.', 'Beginner', 'newspaper-zoom', { fxType: 'code-terminal' }],
    ['Highlighter marker scratch', 'Dry felt-tip paper scrape accompanying pull-quote highlights.', 'Beginner', 'highlighter-quote', { fxType: 'pull-quote' }],
    ['Film projector shutter click', 'Vintage 16mm mechanical click on archival photograph cuts.', 'Beginner', 'light-leak', { transition: 'light-leak' }],
    ['Paper page turn foley', 'Soft tactile paper rustle bridging document scans.', 'Beginner', 'newspaper-zoom', { fxType: 'document-highlight' }],
    ['Electric arc crackle', 'High-voltage static burst layered beneath energy-arc FX.', 'Intermediate', 'hud-target', { fxType: 'energy-arc' }],
    ['Radar sonar ping', 'Subtle resonant ping synced to map pins and radar HUD sweeps.', 'Beginner', 'hud-target', { fxType: 'radar-hud' }],
    ['Counter tick cadence', 'Rapid digital/mechanical clicks accelerating during big number count-ups.', 'Beginner', 'big-counter', { fxType: 'big-counter' }],
    ['Tape rewind screech', 'Reverse-pitch audio sweep paired with flash-forward rewind cuts.', 'Intermediate', 'whip-pan', { transition: 'whip-cut' }],
    ['Room tone silence bed', 'Subtle warm noise floor preventing unnatural dead silence between phrases.', 'Beginner', 'sound-wave', { scoreStyle: 'ambient-pulse' }],
  ],
};

export const DOCUMENTARY_EFFECTS: DocumentaryEffect[] = EFFECT_CATEGORIES.flatMap((cat) => {
  const rows = RAW_BY_CATEGORY[cat.id];
  return rows.map((row, idx) => ({
    id: `${cat.prefix}-${String(idx + 1).padStart(2, '0')}`,
    category: cat.id,
    title: row[0],
    description: row[1],
    difficulty: row[2],
    verified: idx < Math.ceil(rows.length * 0.75),
    previewKind: row[3],
    applyRecipe: row[4],
  }));
});
