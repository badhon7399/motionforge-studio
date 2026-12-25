import React from 'react';
import { Pause, Play } from 'lucide-react';
import { useStudioStore } from '../store.js';

function formatSmpte(sec: number, fps: number): string {
  const totalFrames = Math.max(0, Math.round(sec * fps));
  const f = totalFrames % fps;
  const totalSec = Math.floor(totalFrames / fps);
  const s = totalSec % 60;
  const m = Math.floor(totalSec / 60) % 60;
  const h = Math.floor(totalSec / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(f)}`;
}

export const Timeline: React.FC = () => {
  const {
    project,
    voiceEnv,
    currentFrame,
    isPlaying,
    selectedSceneIdx,
    selectedLayerId,
    setCurrentFrame,
    setIsPlaying,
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

  // Beat dot cues across the timeline
  const beatInterval = 60 / Math.max(60, project.audio.scoreBpm);
  const beatCount = Math.min(64, Math.floor(totalDur / beatInterval));
  const dotColors = ['#F59E0B', '#38BDF8', '#FB7185', '#D4F542'];

  return (
    <section className="h-[220px] bg-[#101114] border-t border-[#232429] flex flex-col shrink-0 select-none">
      {/* SMPTE Timecode + Beat Status Bar */}
      <div className="h-8 bg-[#141519] border-b border-[#232429] px-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="text-zinc-200 hover:text-[#D4F542] cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <span className="font-mono text-sm font-bold text-zinc-100 tracking-tight">
            {formatSmpte(curSec, project.fps)}
          </span>
          <span className="font-mono text-[11px] text-zinc-500">
            / {formatSmpte(totalDur, project.fps)}
          </span>
          <span className="font-mono text-[10px] text-[#D4F542] uppercase">
            · {isPlaying ? 'PLAYING 1X' : 'READY'}
          </span>
        </div>

        <div className="font-mono text-[10px] text-zinc-500">
          cut on the beat · {project.audio.scoreBpm} BPM · {project.width}×{project.height} · {project.fps} fps
        </div>
      </div>

      {/* Scrubbable Time Ruler */}
      <div
        onClick={handleScrub}
        className="h-5 bg-[#121317] border-b border-[#1E2025] relative cursor-ew-resize text-[9px] font-mono text-zinc-500"
      >
        {Array.from({ length: 11 }, (_, i) => (
          <span
            key={i}
            className="absolute top-0.5"
            style={{ left: `${(i / 10) * 100}%`, transform: 'translateX(-50%)' }}
          >
            {((totalDur * i) / 10).toFixed(0)}s
          </span>
        ))}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-[#D4F542] pointer-events-none"
          style={{ left: `${playheadPct}%` }}
        />
      </div>

      {/* Dense Color-Coded Multi-Track Stack */}
      <div className="flex-1 overflow-y-auto relative px-2 py-1.5 space-y-1" onClick={handleScrub}>
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-[#D4F542] z-30 pointer-events-none"
          style={{ left: `${playheadPct}%` }}
        />

        {/* Track 1: SCENES (Chartreuse / Emerald) */}
        <div className="h-6 bg-[#15171C] rounded-sm relative overflow-hidden">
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
                style={{ left: `${left}%`, width: `calc(${width}% - 2px)` }}
                className={`absolute top-0.5 bottom-0.5 rounded-sm px-1.5 flex items-center text-[9.5px] font-mono truncate cursor-pointer border ${
                  active
                    ? 'bg-emerald-500/30 border-[#D4F542] text-white font-bold'
                    : 'bg-emerald-950/60 border-emerald-600/50 text-emerald-200 hover:bg-emerald-900/60'
                }`}
              >
                {String(idx + 1).padStart(2, '0')} {sc.title}
              </div>
            );
          })}
        </div>

        {/* Track 2: CUTOUTS / FX LAYERS (Rose / Coral) */}
        <div className="h-6 bg-[#15171C] rounded-sm relative overflow-hidden">
          {project.scenes.flatMap((sc, sIdx) =>
            sc.fxLayers.map((fx) => {
              const absStart = sc.startTime + fx.startTime;
              const absEnd = Math.min(sc.endTime, sc.startTime + fx.endTime);
              const left = (absStart / totalDur) * 100;
              const width = Math.max(1.8, ((absEnd - absStart) / totalDur) * 100);
              const isSel = fx.id === selectedLayerId;
              return (
                <div
                  key={fx.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSceneIdx(sIdx);
                    setSelectedLayerId(fx.id);
                  }}
                  style={{ left: `${left}%`, width: `calc(${width}% - 2px)` }}
                  className={`absolute top-0.5 bottom-0.5 rounded-sm px-1.5 flex items-center text-[9.5px] font-mono truncate cursor-pointer border ${
                    isSel
                      ? 'bg-rose-500/35 border-[#D4F542] text-white font-bold'
                      : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                  }`}
                >
                  {fx.label}
                </div>
              );
            })
          )}
        </div>

        {/* Track 3: TYPE / PHRASES (Warm Amber) */}
        <div className="h-6 bg-[#15171C] rounded-sm relative overflow-hidden">
          {project.phrases.map((p) => {
            const left = (p.start / totalDur) * 100;
            const width = Math.max(1.8, (p.dur / totalDur) * 100);
            return (
              <div
                key={p.id}
                title={p.voice}
                style={{ left: `${left}%`, width: `calc(${width}% - 2px)` }}
                className="absolute top-0.5 bottom-0.5 rounded-sm bg-amber-950/65 border border-amber-500/50 px-1.5 flex items-center text-[9.5px] font-mono text-amber-200 truncate"
              >
                {p.voice}
              </div>
            );
          })}
        </div>

        {/* Track 4: SFX & BEAT CUES (Colored Beat Dots!) */}
        <div className="h-4 relative flex items-center">
          {Array.from({ length: beatCount }, (_, i) => (
            <span
              key={i}
              style={{
                left: `${((i * beatInterval) / totalDur) * 100}%`,
                backgroundColor: dotColors[i % dotColors.length],
              }}
              className="absolute w-1.5 h-1.5 rounded-full opacity-85"
            />
          ))}
        </div>

        {/* Track 5: GREEN VOICE + AUDIO WAVEFORM */}
        <div className="h-8 bg-[#121519] rounded-sm border border-[#1E2228] overflow-hidden">
          <svg viewBox="0 0 1000 32" preserveAspectRatio="none" className="w-full h-full">
            {Array.from({ length: 160 }, (_, i) => {
              const u = i / 160;
              const amp =
                voiceEnv.length > 0
                  ? voiceEnv[Math.min(voiceEnv.length - 1, Math.floor(u * voiceEnv.length))] ?? 0.15
                  : 0.18 + 0.72 * Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.17));
              const bh = Math.max(2, amp * 26);
              return (
                <rect
                  key={i}
                  x={i * 6.25}
                  y={16 - bh / 2}
                  width="3.2"
                  height={bh}
                  rx="1"
                  fill={i % 8 === 0 ? '#D4F542' : '#4ADE80'}
                  opacity="0.85"
                />
              );
            })}
          </svg>
        </div>
      </div>
    </section>
  );
};
