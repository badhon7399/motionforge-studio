import React from 'react';
import { Mic, Music, Sparkles, Volume2 } from 'lucide-react';
import type { FXType } from '@motionforge/shared';
import { useStudioStore } from '../store.js';

const DEMO_THUMBS = [
  { key: 'bridge', url: '/assets/demo/bridge_truss.jpg', label: 'Steel Bridge' },
  { key: 'portrait', url: '/assets/demo/portrait_archival.jpg', label: 'Portrait 1947' },
  { key: 'earth', url: '/assets/demo/earth_relief.jpg', label: 'NASA Relief' },
  { key: 'desk', url: '/assets/demo/study_desk.jpg', label: 'Archive Desk' },
  { key: 'crowd', url: '/assets/demo/archival_crowd.jpg', label: 'Archival Crowd' },
  { key: 'aerial', url: '/assets/demo/aerial.jpg', label: 'Recon Aerial' },
  { key: 'noir', url: '/assets/demo/noir_room.jpg', label: 'Noir Room' },
  { key: 'city', url: '/assets/demo/golden_city.jpg', label: 'Golden City' },
  { key: 'hangar', url: '/assets/demo/hangar_dawn.jpg', label: 'Hangar Dawn' },
  { key: 'vault', url: '/assets/demo/archive_vault.jpg', label: 'Vault' },
  { key: 'blueprint', url: '/assets/demo/blueprint.jpg', label: 'Blueprint' },
  { key: 'desk2', url: '/assets/demo/desk.jpg', label: 'Dossier' },
];

const SFX_BANK = [
  { id: 'pop', color: '#D4F542', freq: 520 },
  { id: 'whoosh', color: '#38BDF8', freq: 240 },
  { id: 'click', color: '#F59E0B', freq: 980 },
  { id: 'tick', color: '#A78BFA', freq: 1400 },
  { id: 'hit', color: '#EF4444', freq: 95 },
  { id: 'riser', color: '#34D399', freq: 310 },
  { id: 'switch', color: '#FB7185', freq: 720 },
  { id: 'drop', color: '#F97316', freq: 68 },
  { id: 'zip', color: '#2DD4BF', freq: 860 },
  { id: 'thunder', color: '#E879F9', freq: 55 },
];

function auditionSfx(freq: number) {
  try {
    const ac = new AudioContext();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = freq < 150 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.35), ac.currentTime + 0.16);
    gain.gain.setValueAtTime(0.18, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.19);
  } catch {}
}

export const StudioLibraryPanel: React.FC<{ onOpenTTS: () => void }> = ({ onOpenTTS }) => {
  const { project, addFXLayer, mixAudio, synthesizeTTS, updateProjectLocal, selectedSceneIdx } = useStudioStore();
  if (!project) return null;

  const quickDropFX: Array<{ type: FXType; label: string }> = [
    { type: 'swiss-poster', label: 'Swiss Poster' },
    { type: 'map-pin-route', label: '2.5D Map' },
    { type: 'document-highlight', label: 'Newspaper' },
    { type: 'pull-quote', label: 'Pull Quote' },
  ];

  return (
    <div className="w-[185px] bg-[#121316] border-r border-[#232429] flex flex-col shrink-0 overflow-hidden text-[11px]">
      <div className="h-7 px-2.5 border-b border-[#232429] flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400">
        <span>LIBRARY</span>
        <span className="text-zinc-600">{DEMO_THUMBS.length + SFX_BANK.length} items</span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {/* BEAT / SCORE */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[9px] font-mono uppercase text-zinc-500">
            <span>BEAT</span>
            <button onClick={mixAudio} className="text-[#D4F542] hover:underline cursor-pointer">
              synth
            </button>
          </div>
          <div className="bg-[#181A1F] border border-[#26282F] rounded p-1.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-200 truncate">
              <Music className="w-3 h-3 text-[#D4F542] shrink-0" />
              {project.audio.scoreStyle}.wav
            </div>
            <svg viewBox="0 0 120 20" className="w-full h-4">
              {Array.from({ length: 30 }, (_, i) => {
                const h = 4 + ((i * 7) % 13);
                return (
                  <rect
                    key={i}
                    x={i * 4}
                    y={10 - h / 2}
                    width="2.2"
                    height={h}
                    rx="1"
                    fill={i % 4 === 0 ? '#D4F542' : '#4B5563'}
                  />
                );
              })}
            </svg>
          </div>
        </div>

        {/* CUTOUTS, STILLS & PLATES */}
        <div className="space-y-1.5">
          <div className="text-[9px] font-mono uppercase text-zinc-500">CUTOUTS, MAPS & STILLS</div>
          <div className="grid grid-cols-3 gap-1">
            {DEMO_THUMBS.map((th) => (
              <button
                key={th.key}
                title={`Drop Swiss Poster with ${th.label}`}
                onClick={() => {
                  const id = `fx-poster-${Date.now().toString(36).slice(-4)}`;
                  updateProjectLocal((p) => {
                    const sc = p.scenes[selectedSceneIdx];
                    if (!sc) return p;
                    sc.fxLayers.push({
                      id,
                      type: 'swiss-poster',
                      label: `Poster: ${th.label}`,
                      enabled: true,
                      worldAnchored: false,
                      ux: 0.5,
                      uy: 0.5,
                      scale: 1,
                      rotationDeg: 0,
                      startTime: 0,
                      endTime: Math.max(2, sc.endTime - sc.startTime),
                      enterDur: 0.55,
                      exitDur: 0.3,
                      easing: 'easeOutExpo',
                      color: '#D3211D',
                      secondaryColor: '#D4F542',
                      opacity: 1,
                      blendMode: 'source-over',
                      params: {
                        tone: th.key === 'portrait' || th.key === 'noir' ? 'night' : 'paper',
                        accent: '#D3211D',
                        dateBadge: '25 DEC',
                        smallLine: 'MotionForge Cut',
                        heroTitle: th.label,
                        layout: th.key === 'portrait' ? 'dark-halftone' : 'sun-disc',
                        imageKey: th.key,
                      },
                    });
                    return p;
                  });
                }}
                className="aspect-square rounded overflow-hidden border border-[#2A2C34] hover:border-[#D4F542] bg-black cursor-pointer group relative"
              >
                <img src={th.url} alt={th.label} className="w-full h-full object-cover opacity-85 group-hover:opacity-100" />
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1 pt-1">
            {quickDropFX.map((q) => (
              <button
                key={q.type}
                onClick={() => addFXLayer(q.type)}
                className="px-1.5 py-1 rounded bg-[#181A1F] hover:bg-[#23262E] border border-[#272930] text-[10px] text-zinc-300 hover:text-[#D4F542] truncate cursor-pointer flex items-center gap-1"
              >
                <Sparkles className="w-2.5 h-2.5 text-[#D4F542] shrink-0" />
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {/* SOUNDS BANK */}
        <div className="space-y-1">
          <div className="text-[9px] font-mono uppercase text-zinc-500">SOUNDS, {SFX_BANK.length} CUES</div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 px-0.5">
            {SFX_BANK.map((s) => (
              <button
                key={s.id}
                onClick={() => auditionSfx(s.freq)}
                className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-300 hover:text-white cursor-pointer py-0.5"
              >
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                {s.id}
              </button>
            ))}
          </div>
        </div>

        {/* VOICE TRACK */}
        <div className="space-y-1 pt-1 border-t border-[#232429]">
          <div className="flex items-center justify-between text-[9px] font-mono uppercase text-zinc-500">
            <span>VOICE (AI TTS)</span>
            <button onClick={() => synthesizeTTS(false)} className="text-[#D4F542] hover:underline cursor-pointer">
              sync
            </button>
          </div>
          <button
            onClick={onOpenTTS}
            className="w-full bg-[#181A1F] hover:bg-[#1F2229] border border-[#282B33] rounded p-1.5 text-left space-y-1 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-200">
              <span className="flex items-center gap-1 truncate">
                <Mic className="w-3 h-3 text-emerald-400 shrink-0" />
                {project.audio.voice}
              </span>
              <Volume2 className="w-3 h-3 text-zinc-500" />
            </div>
            <svg viewBox="0 0 120 18" className="w-full h-3.5">
              {Array.from({ length: 36 }, (_, i) => {
                const h = 2 + Math.abs(Math.sin(i * 0.7)) * 13;
                return <rect key={i} x={i * 3.3} y={9 - h / 2} width="1.8" height={h} fill="#84CC16" />;
              })}
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};
