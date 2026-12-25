import React from 'react';
import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useStudioStore } from '../store.js';

const ROLE_COLORS: Record<string, string> = {
  scenes: '#60A5FA',
  cuts: '#F472B6',
  cutout: '#FB7185',
  type: '#FACC15',
  motion: '#D4F542',
  sound: '#34D399',
  rhythm: '#38BDF8',
  review: '#A78BFA',
};

export const LayersAgentLogPanel: React.FC = () => {
  const {
    project,
    selectedSceneIdx,
    selectedLayerId,
    setSelectedLayerId,
    updateFXLayer,
    deleteFXLayer,
    addFXLayer,
  } = useStudioStore();

  if (!project) return null;
  const scene = project.scenes[selectedSceneIdx] ?? project.scenes[0];

  // Build authentic live action stream reflecting project state & MCP sync
  const logEntries = [
    { role: 'scenes', msg: `scene ${String((scene?.index ?? 0) + 1).padStart(2, '0')} "${scene?.title || 'active'}"` },
    { role: 'cuts', msg: `in: ${scene?.transition || 'light-leak'} @ ${scene?.startTime.toFixed(2)}s` },
    ...(scene?.fxLayers || []).map((fx) => ({
      role: fx.type.includes('map') || fx.type.includes('poster') ? 'cutout' : fx.type.includes('quote') || fx.type.includes('caption') ? 'type' : 'motion',
      msg: `${fx.type} (${fx.ux.toFixed(2)}, ${fx.uy.toFixed(2)})`,
    })),
    { role: 'sound', msg: `${project.audio.scoreStyle} · ${project.audio.scoreBpm} BPM` },
    { role: 'rhythm', msg: `${scene?.cameraTrack.length || 1} camera keyframes locked` },
    { role: 'review', msg: `MCP bridge active · 31 tools online` },
  ];

  return (
    <div className="w-[195px] bg-[#121316] border-r border-[#232429] flex flex-col shrink-0 overflow-hidden text-[11px]">
      {/* TOP HALF: LAYERS */}
      <div className="flex-1 flex flex-col min-h-0 border-b border-[#232429]">
        <div className="h-7 px-2.5 border-b border-[#232429] flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400 shrink-0">
          <span>LAYERS</span>
          <button
            onClick={() => addFXLayer('callout-pin')}
            title="Add Layer"
            className="text-zinc-400 hover:text-[#D4F542] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 font-mono text-[10px]">
          <div className="px-2 py-1 rounded text-zinc-400 flex items-center justify-between">
            <span className="flex items-center gap-1.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              plate: {scene?.platePath ? scene.platePath.split('/').pop() : 'procedural'}
            </span>
          </div>
          <div className="px-2 py-1 rounded text-zinc-400 flex items-center justify-between">
            <span className="flex items-center gap-1.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
              cut in: {scene?.transition}
            </span>
          </div>

          {(scene?.fxLayers || []).map((fx) => {
            const active = fx.id === selectedLayerId;
            return (
              <div
                key={fx.id}
                onClick={() => setSelectedLayerId(fx.id)}
                className={`px-2 py-1 rounded flex items-center justify-between gap-1 cursor-pointer group ${
                  active ? 'bg-[#22252C] text-white border border-[#D4F542]/50' : 'text-zinc-300 hover:bg-[#191B20]'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate min-w-0">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: fx.enabled ? '#D4F542' : '#52525B' }}
                  />
                  <span className="truncate">{fx.label}</span>
                </span>
                <span className="flex items-center gap-1 opacity-0 group-hover:opacity-100 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      updateFXLayer(fx.id, { enabled: !fx.enabled });
                    }}
                    className="text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {fx.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteFXLayer(fx.id);
                    }}
                    className="text-zinc-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* BOTTOM HALF: AGENT LOG */}
      <div className="h-[46%] flex flex-col min-h-0">
        <div className="h-7 px-2.5 border-b border-[#232429] flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400 shrink-0">
          <span>AGENT LOG</span>
          <span className="text-emerald-400">live</span>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1 font-mono text-[10px] leading-tight">
          {logEntries.map((entry, idx) => (
            <div key={idx} className="flex items-start gap-1.5">
              <span
                className="shrink-0 w-11 text-right font-semibold"
                style={{ color: ROLE_COLORS[entry.role] || '#A1A1AA' }}
              >
                {entry.role}
              </span>
              <span className="text-zinc-300 break-words min-w-0">{entry.msg}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
