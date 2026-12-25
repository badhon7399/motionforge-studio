import React from 'react';
import {
  evaluateEasing,
  type ArtDirectionPresetId,
  type EasingType,
} from '@motionforge/shared';
import { useStudioStore } from '../store.js';

const AGENTS_12 = [
  { name: 'scenes', color: '#60A5FA', active: true },
  { name: 'cutout', color: '#FB7185', active: true },
  { name: 'type', color: '#FACC15', active: true },
  { name: 'cuts', color: '#F472B6', active: false },
  { name: 'motion', color: '#D4F542', active: true },
  { name: 'sound', color: '#34D399', active: false },
  { name: 'voice', color: '#38BDF8', active: false },
  { name: 'camera', color: '#F97316', active: true },
  { name: 'color', color: '#E879F9', active: false },
  { name: 'rhythm', color: '#2DD4BF', active: true },
  { name: 'code', color: '#A78BFA', active: true },
  { name: 'review', color: '#FDE047', active: false },
];

const COLOR_PRESETS: Array<{ preset: ArtDirectionPresetId; swatch: string; label: string }> = [
  { preset: 'kodachrome-35mm', swatch: '#D3211D', label: 'Vermilion / 35mm' },
  { preset: 'kinetic-sharp', swatch: '#D4F542', label: 'Chartreuse / Sharp' },
  { preset: 'noir-tungsten', swatch: '#E6D9BA', label: 'Paper / Noir' },
  { preset: 'cold-war-phosphor', swatch: '#12994F', label: 'Emerald / Phosphor' },
  { preset: 'editorial-clean', swatch: '#18191C', label: 'Obsidian Clean' },
];

export const MotionInspectorPanel: React.FC = () => {
  const {
    project,
    selectedSceneIdx,
    selectedLayerId,
    wsConnected,
    updateFXLayer,
    applyArtPreset,
  } = useStudioStore();

  if (!project) return null;
  const scene = project.scenes[selectedSceneIdx] ?? project.scenes[0];
  const layer = scene?.fxLayers.find((l) => l.id === selectedLayerId) ?? scene?.fxLayers[0];
  const activeEasing: EasingType = layer?.easing ?? 'easeOutExpo';

  const curvePts = Array.from({ length: 30 }, (_, i) => {
    const u = i / 29;
    const y = evaluateEasing(activeEasing, u);
    return `${(8 + u * 164).toFixed(1)},${(74 - y * 62).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="w-[215px] bg-[#121316] border-r border-[#232429] flex flex-col shrink-0 overflow-y-auto text-[11px]">
      {/* MOTION CURVE GRAPH */}
      <div className="h-7 px-2.5 border-b border-[#232429] flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400 shrink-0">
        <span>MOTION</span>
        <span className="text-[#D4F542]">{activeEasing}</span>
      </div>

      <div className="p-2.5 space-y-2.5 border-b border-[#232429]">
        <svg viewBox="0 0 180 84" className="w-full h-20 bg-[#0D0E11] rounded border border-[#232429]">
          <line x1="8" y1="74" x2="172" y2="74" stroke="#232429" strokeWidth="1" />
          <line x1="8" y1="12" x2="172" y2="12" stroke="#232429" strokeWidth="1" />
          <line x1="8" y1="74" x2="172" y2="12" stroke="#1E2025" strokeDasharray="3 3" strokeWidth="1" />
          <polyline fill="none" stroke="#D4F542" strokeWidth="2.4" points={curvePts} />
        </svg>

        <div className="grid grid-cols-4 gap-1 font-mono text-[9.5px]">
          {[
            { id: 'easeOutExpo', label: 'expo' },
            { id: 'easeOutBack', label: 'back' },
            { id: 'easeInOutCubic', label: 'inOut' },
            { id: 'springPop', label: 'spring' },
          ].map((b) => (
            <button
              key={b.id}
              onClick={() => layer && updateFXLayer(layer.id, { easing: b.id as EasingType })}
              className={`py-1 rounded cursor-pointer transition ${
                activeEasing === b.id
                  ? 'bg-[#D4F542] text-zinc-950 font-bold'
                  : 'bg-[#1A1C21] text-zinc-400 hover:text-white'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* PRECISION TRANSFORM SLIDERS */}
        {layer && (
          <div className="space-y-1.5 pt-1 font-mono text-[10px]">
            <div className="flex items-center justify-between text-zinc-400">
              <span>Position X</span>
              <span className="text-zinc-200">{Math.round(layer.ux * project.width)}px</span>
            </div>
            <input
              type="range"
              min="0.02"
              max="0.98"
              step="0.01"
              value={layer.ux}
              onChange={(e) => updateFXLayer(layer.id, { ux: Number(e.target.value) })}
              className="w-full h-1 accent-[#D4F542]"
            />

            <div className="flex items-center justify-between text-zinc-400">
              <span>Position Y</span>
              <span className="text-zinc-200">{Math.round(layer.uy * project.height)}px</span>
            </div>
            <input
              type="range"
              min="0.02"
              max="0.98"
              step="0.01"
              value={layer.uy}
              onChange={(e) => updateFXLayer(layer.id, { uy: Number(e.target.value) })}
              className="w-full h-1 accent-[#D4F542]"
            />

            <div className="flex items-center justify-between text-zinc-400">
              <span>Scale</span>
              <span className="text-zinc-200">{Math.round(layer.scale * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.3"
              max="2.2"
              step="0.02"
              value={layer.scale}
              onChange={(e) => updateFXLayer(layer.id, { scale: Number(e.target.value) })}
              className="w-full h-1 accent-[#D4F542]"
            />

            <div className="flex items-center justify-between text-zinc-400">
              <span>Rotation</span>
              <span className="text-zinc-200">{layer.rotationDeg}°</span>
            </div>
            <input
              type="range"
              min="-30"
              max="30"
              step="0.5"
              value={layer.rotationDeg}
              onChange={(e) => updateFXLayer(layer.id, { rotationDeg: Number(e.target.value) })}
              className="w-full h-1 accent-[#D4F542]"
            />
          </div>
        )}
      </div>

      {/* PROJECT COLORS */}
      <div className="p-2.5 space-y-2 border-b border-[#232429]">
        <div className="text-[9.5px] font-mono uppercase tracking-wider text-zinc-400">
          PROJECT COLORS
        </div>
        <div className="flex items-center gap-1.5">
          {COLOR_PRESETS.map((cp) => (
            <button
              key={cp.preset}
              title={cp.label}
              onClick={() => applyArtPreset(cp.preset)}
              style={{ backgroundColor: cp.swatch }}
              className={`w-6 h-6 rounded border cursor-pointer transition ${
                project.artDirection.preset === cp.preset
                  ? 'border-[#D4F542] scale-110'
                  : 'border-zinc-700 hover:scale-105'
              }`}
            />
          ))}
        </div>
        <div className="text-[9.5px] font-mono text-zinc-500 truncate">
          {project.artDirection.preset} · {project.artDirection.primaryAccent}
        </div>
      </div>

      {/* 12 AGENTS MATRIX */}
      <div className="p-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-[9.5px] font-mono uppercase text-zinc-400">
          <span>AGENTS</span>
          <span className={wsConnected ? 'text-[#D4F542]' : 'text-zinc-500'}>
            {wsConnected ? 'MCP connected' : 'standby'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[9.5px]">
          {AGENTS_12.map((ag) => (
            <div key={ag.name} className="flex items-center justify-between gap-1 text-zinc-400">
              <span>{ag.name}</span>
              <span
                className="h-1 rounded-full"
                style={{
                  width: ag.active ? '18px' : '5px',
                  backgroundColor: ag.active ? ag.color : '#3F3F46',
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
