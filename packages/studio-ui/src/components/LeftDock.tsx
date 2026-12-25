import React from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Code2,
  Film,
  Mic,
  Music,
  Plus,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  BUILTIN_SKILLS,
  buildKineticSubtitleClusters,
  type FXType,
  type SubtitleZone,
} from '@motionforge/shared';
import { useStudioStore } from '../store.js';

const FX_CATALOG: Array<{ type: FXType; name: string; tag: string }> = [
  { type: 'map-pin-route', name: '2.5D GeoJSON Map', tag: 'Map' },
  { type: 'document-highlight', name: 'Newspaper Scan', tag: 'Archive' },
  { type: 'pull-quote', name: 'Portrait Quote', tag: 'Archive' },
  { type: 'caption-kit', name: 'Caption Kit Card', tag: 'EN / বাং' },
  { type: 'isotype-grid', name: 'Isotype / Crowd', tag: 'Vox' },
  { type: 'big-counter', name: 'Hero Counter', tag: 'Stat' },
  { type: 'process-diagram', name: 'Process Flow', tag: 'Diagram' },
  { type: 'strikethrough-fix', name: 'Myth Strike-Fix', tag: 'Fact' },
  { type: 'callout-pin', name: 'Tracked Callout', tag: 'Doc' },
  { type: 'lower-third-strap', name: 'Lower Third', tag: 'Editorial' },
  { type: 'stamp-slam', name: 'Stamp Slam', tag: 'Impact' },
  { type: 'redaction-bar', name: 'FOIA Redaction', tag: 'Doc' },
  { type: 'detective-string', name: 'Evidence Thread', tag: 'Doc' },
  { type: 'radar-hud', name: 'Satellite Reticle', tag: 'Recon' },
  { type: 'voice-oscilloscope', name: 'Voice CRT Scope', tag: 'Audio' },
  { type: 'animated-chart', name: 'Bar Chart Race', tag: 'Chart' },
  { type: 'code-terminal', name: 'Screen / CLI', tag: 'UI' },
  { type: 'custom-js', name: 'Custom JS Draw', tag: 'Code' },
];

export const LeftDock: React.FC = () => {
  const {
    project,
    voices,
    easyvoiceReady,
    leftTab,
    selectedSceneIdx,
    selectedLayerId,
    setLeftTab,
    setSelectedSceneIdx,
    setSelectedLayerId,
    addFXLayer,
    uploadPlate,
    updateProjectLocal,
    synthesizeTTS,
    mixAudio,
    createProject,
  } = useStudioStore();

  if (!project) return null;
  const activeScene = project.scenes[selectedSceneIdx] ?? project.scenes[0];

  return (
    <aside className="w-72 bg-[#0C0F16] border-r border-slate-800/80 flex flex-col shrink-0 overflow-hidden">
      {/* Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-800 text-[11px] font-medium">
        {[
          { id: 'fx', label: 'FX', icon: Sparkles },
          { id: 'scenes', label: 'Scenes', icon: Film },
          { id: 'tts', label: 'AI TTS', icon: Mic },
          { id: 'skills', label: '12 Skills', icon: BookOpen },
        ].map((t) => {
          const Icon = t.icon;
          const active = leftTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setLeftTab(t.id as any)}
              className={`py-2.5 flex flex-col items-center gap-1 border-b-2 transition cursor-pointer ${
                active
                  ? 'border-cyan-400 text-cyan-300 bg-cyan-500/5'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {leftTab === 'fx' && (
          <>
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Drop Procedural FX onto Scene {(activeScene?.index ?? 0) + 1}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {FX_CATALOG.map((item) => (
                <button
                  key={item.type}
                  onClick={() => addFXLayer(item.type)}
                  className="text-left p-2 rounded bg-[#141925] hover:bg-cyan-500/15 border border-slate-800 hover:border-cyan-500/40 transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-200 group-hover:text-cyan-300 truncate">
                      {item.name}
                    </span>
                    <Plus className="w-3 h-3 text-slate-500 group-hover:text-cyan-400 shrink-0" />
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">{item.tag}</span>
                </button>
              ))}
            </div>

            {activeScene && (
              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  Active Scene Layers ({activeScene.fxLayers.length})
                </div>
                {activeScene.fxLayers.map((fx) => (
                  <button
                    key={fx.id}
                    onClick={() => setSelectedLayerId(fx.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded flex items-center justify-between border cursor-pointer ${
                      selectedLayerId === fx.id
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                        : 'bg-[#121622] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{fx.label}</span>
                    <span className="text-[10px] font-mono text-slate-500">{fx.type}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {leftTab === 'scenes' && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Scenes ({project.scenes.length})
              </span>
              <button
                onClick={() =>
                  updateProjectLocal((p) => {
                    const idx = p.scenes.length;
                    const st = idx === 0 ? 0 : p.scenes[idx - 1].endTime;
                    const en = Number((st + 8).toFixed(2));
                    p.scenes.push({
                      id: `scene-${idx}`,
                      index: idx,
                      title: `Scene ${idx + 1}`,
                      startTime: st,
                      endTime: en,
                      backgroundColor: p.artDirection.background,
                      handheldAmp: 0.65,
                      transition: 'light-leak',
                      cameraTrack: [
                        { id: `c${idx}-0`, t: 0, ux: 0.5, uy: 0.5, zoom: 1.08, tiltDeg: -1.2, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.65, shakeImpulse: 0 },
                        { id: `c${idx}-1`, t: 4, ux: 0.55, uy: 0.47, zoom: 1.22, tiltDeg: 1.6, whipDur: 0.45, easing: 'easeOutExpo', whipBlur: 0.75, shakeImpulse: 0.3 },
                      ],
                      fxLayers: [],
                    });
                    p.duration = Math.max(p.duration, en);
                    return p;
                  })
                }
                className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 text-[11px] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Scene
              </button>
            </div>

            <div className="space-y-2">
              {project.scenes.map((sc, idx) => (
                <div
                  key={sc.id}
                  onClick={() => setSelectedSceneIdx(idx)}
                  className={`p-2.5 rounded border cursor-pointer space-y-2 ${
                    idx === selectedSceneIdx
                      ? 'bg-cyan-500/10 border-cyan-500/50'
                      : 'bg-[#121622] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200 truncate">{sc.title}</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {sc.startTime.toFixed(1)}s–{sc.endTime.toFixed(1)}s
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-500 truncate">
                      {sc.platePath ? sc.platePath : 'Procedural Backdrop'}
                    </span>
                    <label className="flex items-center gap-1 text-[10px] bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded text-slate-200 cursor-pointer shrink-0">
                      <Upload className="w-3 h-3" /> Plate
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) uploadPlate(idx, f);
                        }}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {leftTab === 'tts' && (
          <>
            <div className="p-2.5 rounded bg-[#131825] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-cyan-300 flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5" /> AI Voice Engine
                </span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    easyvoiceReady ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {easyvoiceReady ? 'Kokoro-82m Ready' : 'Edge-TTS Mode'}
                </span>
              </div>

              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">Voice</span>
                <select
                  className="w-full bg-[#0C0F16] border border-slate-700 rounded px-2 py-1 text-xs"
                  value={project.audio.voice}
                  onChange={(e) => {
                    const v = voices.find((x) => x.id === e.target.value);
                    updateProjectLocal((p) => ({
                      ...p,
                      audio: {
                        ...p.audio,
                        voice: e.target.value,
                        ttsProvider: (v?.provider as any) || p.audio.ttsProvider,
                      },
                    }));
                  }}
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[10px] text-slate-400">Speed ({project.audio.speed}x)</span>
                  <input
                    type="range"
                    min="0.75"
                    max="1.4"
                    step="0.02"
                    value={project.audio.speed}
                    onChange={(e) =>
                      updateProjectLocal((p) => ({
                        ...p,
                        audio: { ...p.audio, speed: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-cyan-400"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[10px] text-slate-400">Score Style</span>
                  <select
                    className="w-full bg-[#0C0F16] border border-slate-700 rounded px-1.5 py-1 text-[11px]"
                    value={project.audio.scoreStyle}
                    onChange={(e) =>
                      updateProjectLocal((p) => ({
                        ...p,
                        audio: { ...p.audio, scoreStyle: e.target.value as any },
                      }))
                    }
                  >
                    <option value="thriller-120bpm">120 BPM Thriller</option>
                    <option value="ambient-pulse">Ambient Pulse</option>
                    <option value="saas-uplift">SaaS Uplift</option>
                    <option value="dark-cyber">Dark Cyber</option>
                    <option value="none">No Score</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  onClick={() => synthesizeTTS(false)}
                  className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-1.5 rounded text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" /> Synthesize TTS
                </button>
                <button
                  onClick={mixAudio}
                  className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 font-semibold py-1.5 rounded text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Music className="w-3.5 h-3.5" /> Mix Score+SFX
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Script Phrases ({project.phrases.length})
              </span>
              <button
                onClick={() =>
                  updateProjectLocal((p) => {
                    const last = p.phrases[p.phrases.length - 1];
                    const st = last ? last.end + 0.2 : 0.7;
                    p.phrases.push({
                      id: `s${selectedSceneIdx}_p${p.phrases.length}`,
                      sceneIndex: selectedSceneIdx,
                      voice: 'New investigative narration line.',
                      zone: 'top-left',
                      start: Number(st.toFixed(2)),
                      dur: 3.0,
                      end: Number((st + 3.0).toFixed(2)),
                    });
                    p.subtitleClusters = buildKineticSubtitleClusters(
                      p.phrases,
                      p.displaySubs,
                      p.highlightKeywords,
                      p.artDirection
                    );
                    return p;
                  })
                }
                className="text-cyan-400 hover:text-cyan-300 text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Line
              </button>
            </div>

            <div className="space-y-2">
              {project.phrases.map((ph, idx) => (
                <div key={ph.id} className="p-2 rounded bg-[#121622] border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-slate-400">
                    <span>
                      S{ph.sceneIndex + 1} • {ph.start.toFixed(1)}s
                    </span>
                    <select
                      className="bg-[#0B0E15] border border-slate-700 rounded px-1 py-0.5 text-[10px] text-cyan-300"
                      value={ph.zone}
                      onChange={(e) =>
                        updateProjectLocal((p) => {
                          p.phrases[idx].zone = e.target.value as SubtitleZone;
                          p.subtitleClusters = buildKineticSubtitleClusters(
                            p.phrases,
                            p.displaySubs,
                            p.highlightKeywords,
                            p.artDirection
                          );
                          return p;
                        })
                      }
                    >
                      {['top-left', 'upper-left', 'mid-left', 'top-right', 'mid-right', 'center-high'].map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={ph.voice}
                    onChange={(e) =>
                      updateProjectLocal((p) => {
                        p.phrases[idx].voice = e.target.value;
                        p.subtitleClusters = buildKineticSubtitleClusters(
                          p.phrases,
                          p.displaySubs,
                          p.highlightKeywords,
                          p.artDirection
                        );
                        return p;
                      })
                    }
                    className="w-full bg-[#090B10] border border-slate-800 rounded p-1.5 text-[11px] text-slate-200 resize-none focus:border-cyan-500 outline-none"
                  />
                </div>
              ))}
            </div>
          </>
        )}

        {leftTab === 'skills' && (
          <div className="space-y-2">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              All 12 Built-In Skills (UI + MCP)
            </div>
            {BUILTIN_SKILLS.map((sk) => (
              <div
                key={sk.id}
                className="p-2.5 rounded bg-[#121622] border border-slate-800 hover:border-cyan-500/40 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-100">{sk.name}</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                    {sk.category}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{sk.tagline}</p>
                <button
                  onClick={() => createProject(`${sk.name} Project`, sk.id)}
                  className="w-full py-1 rounded bg-slate-800 hover:bg-cyan-500/20 text-cyan-300 text-[11px] font-medium cursor-pointer"
                >
                  Create from Blueprint
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
