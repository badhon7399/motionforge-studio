import React from 'react';
import { useStudioStore } from '../store.js';

export const Timeline: React.FC = () => {
  const {
    project,
    currentFrame,
    selectedSceneIdx,
    selectedLayerId,
    setCurrentFrame,
    setSelectedSceneIdx,
    setSelectedLayerId,
  } = useStudioStore();

  if (!project) return null;

  const totalDur = Math.max(1, project.duration);
  const curSec = currentFrame / project.fps;
  const playheadPct = Math.min(100, Math.max(0, (curSec / totalDur) * 100));

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setCurrentFrame(Math.round(frac * totalDur * project.fps));
  };

  return (
    <section className="h-44 bg-[#0B0E15] border-t border-slate-800/90 flex flex-col shrink-0">
      {/* Time Ruler */}
      <div
        onClick={handleScrub}
        className="h-6 bg-[#111520] border-b border-slate-800 relative cursor-ew-resize flex items-center px-2 text-[10px] font-mono text-slate-500"
      >
        {Array.from({ length: 9 }, (_, i) => {
          const sec = (totalDur * i) / 8;
          return (
            <span key={i} className="absolute" style={{ left: `${(i / 8) * 100}%`, transform: 'translateX(-50%)' }}>
              {sec.toFixed(1)}s
            </span>
          );
        })}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-cyan-400 pointer-events-none"
          style={{ left: `${playheadPct}%` }}
        />
      </div>

      {/* Tracks */}
      <div className="flex-1 overflow-y-auto relative p-2 space-y-1.5" onClick={handleScrub}>
        {/* Playhead line */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-cyan-400/90 z-20 pointer-events-none"
          style={{ left: `${playheadPct}%` }}
        />

        {/* Track 1: Scenes & 2.5D Camera Whips */}
        <div className="h-8 bg-[#121622] rounded border border-slate-800/80 relative overflow-hidden">
          <span className="absolute left-1.5 top-0.5 text-[9px] font-mono uppercase text-slate-500 z-10 pointer-events-none">
            SCENES + CAM
          </span>
          {project.scenes.map((sc, idx) => {
            const left = (sc.startTime / totalDur) * 100;
            const width = Math.max(2, ((sc.endTime - sc.startTime) / totalDur) * 100);
            const active = idx === selectedSceneIdx;
            return (
              <div
                key={sc.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSceneIdx(idx);
                }}
                style={{ left: `${left}%`, width: `${width}%` }}
                className={`absolute top-1 bottom-1 rounded px-2 flex items-center text-[11px] font-medium truncate cursor-pointer border ${
                  active
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700/80'
                }`}
              >
                {sc.title}
                {sc.cameraTrack.slice(1).map((kf) => (
                  <span
                    key={kf.id}
                    title={`Whip Cam @ +${kf.t}s`}
                    style={{ left: `${((kf.t) / Math.max(0.1, sc.endTime - sc.startTime)) * 100}%` }}
                    className="absolute top-0 bottom-0 w-1 bg-amber-400/80"
                  />
                ))}
              </div>
            );
          })}
        </div>

        {/* Track 2: In-Image Procedural FX Layers */}
        <div className="h-8 bg-[#121622] rounded border border-slate-800/80 relative overflow-hidden">
          <span className="absolute left-1.5 top-0.5 text-[9px] font-mono uppercase text-slate-500 z-10 pointer-events-none">
            WORLD FX
          </span>
          {project.scenes.flatMap((sc, sIdx) =>
            sc.fxLayers.map((fx) => {
              const absStart = sc.startTime + fx.startTime;
              const absEnd = Math.min(sc.endTime, sc.startTime + fx.endTime);
              const left = (absStart / totalDur) * 100;
              const width = Math.max(1.5, ((absEnd - absStart) / totalDur) * 100);
              const isSel = fx.id === selectedLayerId;
              return (
                <div
                  key={fx.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSceneIdx(sIdx);
                    setSelectedLayerId(fx.id);
                  }}
                  style={{ left: `${left}%`, width: `${width}%` }}
                  className={`absolute top-1 bottom-1 rounded px-1.5 flex items-center text-[10px] truncate cursor-pointer border ${
                    isSel
                      ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                      : 'bg-indigo-500/20 border-indigo-500/40 text-indigo-200 hover:bg-indigo-500/35'
                  }`}
                >
                  {fx.label}
                </div>
              );
            })
          )}
        </div>

        {/* Track 3: AI TTS Phrases & Kinetic Subtitles */}
        <div className="h-8 bg-[#121622] rounded border border-slate-800/80 relative overflow-hidden">
          <span className="absolute left-1.5 top-0.5 text-[9px] font-mono uppercase text-slate-500 z-10 pointer-events-none">
            AI VOICE + SUBS
          </span>
          {project.phrases.map((p) => {
            const left = (p.start / totalDur) * 100;
            const width = Math.max(1.5, (p.dur / totalDur) * 100);
            return (
              <div
                key={p.id}
                title={p.voice}
                style={{ left: `${left}%`, width: `${width}%` }}
                className="absolute top-1 bottom-1 rounded bg-emerald-500/20 border border-emerald-500/40 px-1.5 flex items-center text-[10px] text-emerald-200 truncate"
              >
                {p.voice}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
