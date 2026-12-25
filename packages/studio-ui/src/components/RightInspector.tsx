import React from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Code2,
  Plus,
  ScanEye,
  Sliders,
  Trash2,
} from 'lucide-react';
import { evaluateEasing, type EasingType } from '@motionforge/shared';
import { useStudioStore } from '../store.js';

const CurvePreview: React.FC<{ easing: EasingType }> = ({ easing }) => {
  const pts = Array.from({ length: 25 }, (_, i) => {
    const u = i / 24;
    const y = evaluateEasing(easing, u);
    return `${(u * 100).toFixed(1)},${(44 - y * 36).toFixed(1)}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 100 50" className="w-full h-12 bg-[#090B10] rounded border border-slate-800">
      <line x1="0" y1="44" x2="100" y2="44" stroke="#1e293b" strokeWidth="1" />
      <line x1="0" y1="8" x2="100" y2="8" stroke="#1e293b" strokeWidth="1" />
      <polyline fill="none" stroke="#3CF0FF" strokeWidth="2.2" points={pts} />
    </svg>
  );
};

export const RightInspector: React.FC = () => {
  const {
    project,
    selectedSceneIdx,
    selectedLayerId,
    rightTab,
    qaReport,
    renderJobs,
    currentFrame,
    setRightTab,
    updateFXLayer,
    deleteFXLayer,
    updateProjectLocal,
  } = useStudioStore();

  if (!project) return null;
  const scene = project.scenes[selectedSceneIdx] ?? project.scenes[0];
  const layer = scene?.fxLayers.find((l) => l.id === selectedLayerId);

  return (
    <aside className="w-80 bg-[#0C0F16] border-l border-slate-800/80 flex flex-col shrink-0 overflow-hidden">
      <div className="grid grid-cols-3 border-b border-slate-800 text-[11px] font-medium">
        {[
          { id: 'layer', label: 'Layer FX', icon: Sliders },
          { id: 'camera', label: '2.5D Cam', icon: Camera },
          { id: 'qa', label: 'QA & Render', icon: ScanEye },
        ].map((t) => {
          const Icon = t.icon;
          const active = rightTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setRightTab(t.id as any)}
              className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${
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

      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {rightTab === 'layer' && (
          <>
            {!layer ? (
              <div className="text-slate-500 text-center py-8">
                Select an FX layer on the canvas or timeline to inspect & animate it.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <input
                    value={layer.label}
                    onChange={(e) => updateFXLayer(layer.id, { label: e.target.value })}
                    className="bg-[#131825] border border-slate-700 rounded px-2 py-1 text-xs font-semibold text-slate-100 flex-1"
                  />
                  <button
                    onClick={() => deleteFXLayer(layer.id)}
                    className="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 cursor-pointer"
                    title="Delete FX Layer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Anchor Coordinates */}
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] font-mono text-slate-400">Anchor ux ({layer.ux})</span>
                    <input
                      type="range"
                      min="0.02"
                      max="0.98"
                      step="0.01"
                      value={layer.ux}
                      onChange={(e) => updateFXLayer(layer.id, { ux: Number(e.target.value) })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-mono text-slate-400">Anchor uy ({layer.uy})</span>
                    <input
                      type="range"
                      min="0.02"
                      max="0.98"
                      step="0.01"
                      value={layer.uy}
                      onChange={(e) => updateFXLayer(layer.id, { uy: Number(e.target.value) })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] font-mono text-slate-400">Scale ({layer.scale}x)</span>
                    <input
                      type="range"
                      min="0.3"
                      max="2.5"
                      step="0.05"
                      value={layer.scale}
                      onChange={(e) => updateFXLayer(layer.id, { scale: Number(e.target.value) })}
                      className="w-full accent-amber-400"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-mono text-slate-400">Tilt ({layer.rotationDeg}°)</span>
                    <input
                      type="range"
                      min="-45"
                      max="45"
                      step="1"
                      value={layer.rotationDeg}
                      onChange={(e) => updateFXLayer(layer.id, { rotationDeg: Number(e.target.value) })}
                      className="w-full accent-amber-400"
                    />
                  </label>
                </div>

                {/* Timing */}
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">Start (scene s)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={layer.startTime}
                      onChange={(e) => updateFXLayer(layer.id, { startTime: Number(e.target.value) })}
                      className="w-full bg-[#131825] border border-slate-700 rounded px-2 py-1 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">End (scene s)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={layer.endTime}
                      onChange={(e) => updateFXLayer(layer.id, { endTime: Number(e.target.value) })}
                      className="w-full bg-[#131825] border border-slate-700 rounded px-2 py-1 font-mono"
                    />
                  </label>
                </div>

                {/* Animation Principles Curve Editor */}
                <div className="space-y-1.5 pt-1 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Motion Curve (Animation Principles)
                    </span>
                    <select
                      className="bg-[#131825] border border-slate-700 rounded px-1.5 py-0.5 text-[11px] text-cyan-300"
                      value={layer.easing}
                      onChange={(e) => updateFXLayer(layer.id, { easing: e.target.value as EasingType })}
                    >
                      <option value="springPop">springPop</option>
                      <option value="easeOutExpo">easeOutExpo</option>
                      <option value="easeOutBack">easeOutBack</option>
                      <option value="easeInOutCubic">easeInOutCubic</option>
                      <option value="linear">linear</option>
                    </select>
                  </div>
                  <CurvePreview easing={layer.easing} />
                </div>

                {/* Colors & Blend Mode */}
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">Primary</span>
                    <input
                      type="color"
                      value={layer.color}
                      onChange={(e) => updateFXLayer(layer.id, { color: e.target.value })}
                      className="w-full h-7 bg-transparent border border-slate-700 rounded cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">Secondary</span>
                    <input
                      type="color"
                      value={layer.secondaryColor}
                      onChange={(e) => updateFXLayer(layer.id, { secondaryColor: e.target.value })}
                      className="w-full h-7 bg-transparent border border-slate-700 rounded cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">Blend</span>
                    <select
                      className="w-full h-7 bg-[#131825] border border-slate-700 rounded px-1 text-[10px]"
                      value={layer.blendMode}
                      onChange={(e) => updateFXLayer(layer.id, { blendMode: e.target.value as any })}
                    >
                      <option value="source-over">normal</option>
                      <option value="screen">screen</option>
                      <option value="lighter">add</option>
                    </select>
                  </label>
                </div>

                {/* Widget Params JSON / Quick Fields */}
                <div className="space-y-1.5 pt-1 border-t border-slate-800">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Widget Parameters (JSON)
                  </span>
                  <textarea
                    rows={5}
                    defaultValue={JSON.stringify(layer.params, null, 2)}
                    key={`${layer.id}-params`}
                    onBlur={(e) => {
                      try {
                        updateFXLayer(layer.id, { params: JSON.parse(e.target.value) });
                      } catch {}
                    }}
                    className="w-full bg-[#090B10] border border-slate-800 rounded p-2 font-mono text-[11px] text-cyan-200 focus:border-cyan-500 outline-none"
                  />
                </div>

                {layer.type === 'custom-js' && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold flex items-center gap-1">
                      <Code2 className="w-3 h-3" /> Procedural JS Canvas Code
                    </span>
                    <textarea
                      rows={7}
                      value={
                        layer.customCode ??
                        `ctx.strokeStyle = state.color;\nctx.lineWidth = 4;\nctx.beginPath();\nctx.arc(state.x, state.y, 60 + state.voiceAmp * 80, 0, Math.PI * 2);\nctx.stroke();`
                      }
                      onChange={(e) => updateFXLayer(layer.id, { customCode: e.target.value })}
                      className="w-full bg-[#090B10] border border-slate-800 rounded p-2 font-mono text-[11px] text-emerald-300"
                    />
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {rightTab === 'camera' && scene && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                2.5D Camera Keyframes ({scene.cameraTrack.length})
              </span>
              <button
                onClick={() =>
                  updateProjectLocal((p) => {
                    const sc = p.scenes[selectedSceneIdx];
                    if (!sc) return p;
                    const relT = Math.max(0, Number((currentFrame / p.fps - sc.startTime).toFixed(2)));
                    sc.cameraTrack.push({
                      id: `cam-${Date.now().toString(36).slice(-4)}`,
                      t: relT,
                      ux: 0.52,
                      uy: 0.48,
                      zoom: 1.24,
                      tiltDeg: 1.8,
                      whipDur: 0.45,
                      easing: 'easeOutExpo',
                      whipBlur: 0.75,
                      shakeImpulse: 0.3,
                    });
                    sc.cameraTrack.sort((a, b) => a.t - b.t);
                    return p;
                  })
                }
                className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 text-[11px] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add @ Playhead
              </button>
            </div>

            {scene.cameraTrack.map((kf, idx) => (
              <div key={kf.id} className="p-2.5 rounded bg-[#121622] border border-slate-800 space-y-2">
                <div className="flex items-center justify-between font-mono text-[11px] text-amber-300">
                  <span>Angle #{idx + 1} @ +{kf.t}s</span>
                  <span>{kf.zoom.toFixed(2)}x • {kf.tiltDeg}°</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                  <label>
                    <span className="text-slate-400">ux</span>
                    <input
                      type="number"
                      step="0.02"
                      value={kf.ux}
                      onChange={(e) =>
                        updateProjectLocal((p) => {
                          p.scenes[selectedSceneIdx].cameraTrack[idx].ux = Number(e.target.value);
                          return p;
                        })
                      }
                      className="w-full bg-[#090B10] border border-slate-700 rounded px-1.5 py-0.5 font-mono"
                    />
                  </label>
                  <label>
                    <span className="text-slate-400">uy</span>
                    <input
                      type="number"
                      step="0.02"
                      value={kf.uy}
                      onChange={(e) =>
                        updateProjectLocal((p) => {
                          p.scenes[selectedSceneIdx].cameraTrack[idx].uy = Number(e.target.value);
                          return p;
                        })
                      }
                      className="w-full bg-[#090B10] border border-slate-700 rounded px-1.5 py-0.5 font-mono"
                    />
                  </label>
                  <label>
                    <span className="text-slate-400">zoom</span>
                    <input
                      type="number"
                      step="0.05"
                      value={kf.zoom}
                      onChange={(e) =>
                        updateProjectLocal((p) => {
                          p.scenes[selectedSceneIdx].cameraTrack[idx].zoom = Number(e.target.value);
                          return p;
                        })
                      }
                      className="w-full bg-[#090B10] border border-slate-700 rounded px-1.5 py-0.5 font-mono"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}

        {rightTab === 'qa' && (
          <div className="space-y-3">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Render Queue ({renderJobs.length})
            </div>
            {renderJobs.length === 0 ? (
              <p className="text-slate-500 text-[11px]">Click Export in the top bar to render MP4 / WebM Alpha / ProRes / GIF.</p>
            ) : (
              renderJobs.map((j) => (
                <div key={j.id} className="p-2.5 rounded bg-[#121622] border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-cyan-300">{j.format}</span>
                    <span className={j.status === 'done' ? 'text-emerald-400' : j.status === 'error' ? 'text-rose-400' : 'text-amber-300'}>
                      {j.status.toUpperCase()} {j.progress}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded overflow-hidden">
                    <div className="h-full bg-cyan-400 transition-all" style={{ width: `${j.progress}%` }} />
                  </div>
                  {j.outputPath && j.status === 'done' && (
                    <div className="text-[10px] font-mono text-slate-400 break-all">{j.outputPath}</div>
                  )}
                  {j.error && <div className="text-[10px] text-rose-400">{j.error}</div>}
                </div>
              ))
            )}

            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                8-Still Visual QA Gate
              </div>
              {!qaReport ? (
                <p className="text-slate-500 text-[11px]">Click "8-Still QA" in the top bar to audit bounds, overlaps & subtitle zones.</p>
              ) : (
                <div className="space-y-2">
                  <div
                    className={`p-2 rounded border flex items-center gap-2 ${
                      qaReport.passed
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    {qaReport.passed ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                    <span>
                      {qaReport.passed ? 'QA Gate Passed' : 'QA Issues Detected'} ({qaReport.issues.length} notes)
                    </span>
                  </div>
                  {qaReport.contactSheetPath && (
                    <img
                      src={`/projects/${project.id}/qa/contact_sheet.jpg?t=${Date.now()}`}
                      alt="QA Contact Sheet"
                      className="w-full rounded border border-slate-700"
                    />
                  )}
                  {qaReport.issues.slice(0, 8).map((iss, i) => (
                    <div key={i} className="p-2 rounded bg-[#141925] border border-slate-800 text-[11px] text-slate-300">
                      <span className="font-mono text-amber-300">[{iss.code}]</span> {iss.message}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
