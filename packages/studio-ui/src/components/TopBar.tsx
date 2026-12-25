import React, { useState } from 'react';
import {
  Clapperboard,
  Download,
  FolderPlus,
  Layers,
  Radio,
  Redo2,
  ScanEye,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { ART_DIRECTION_PRESETS, type ArtDirectionPresetId } from '@motionforge/shared';
import { useStudioStore } from '../store.js';

export const TopBar: React.FC = () => {
  const {
    projects,
    project,
    wsConnected,
    workspaceView,
    openProject,
    setWorkspaceView,
    setShowNewModal,
    applyArtPreset,
    updateProjectLocal,
    undo,
    redo,
    runQA,
    startRender,
  } = useStudioStore();
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <header className="h-12 bg-[#0E1118] border-b border-slate-800/80 px-3 flex items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 text-cyan-400 font-bold tracking-tight shrink-0">
          <Clapperboard className="w-5 h-5" />
          <span className="text-sm uppercase tracking-wider">MotionForge</span>
        </div>

        <select
          className="bg-[#151A25] border border-slate-700/80 rounded px-2.5 py-1 text-xs text-slate-100 max-w-[220px] truncate"
          value={project?.id || ''}
          onChange={(e) => openProject(e.target.value)}
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.skillBlueprint})
            </option>
          ))}
        </select>

        <button
          onClick={() => setShowNewModal(true)}
          className="flex items-center gap-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-medium px-2.5 py-1 rounded transition cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          New / Import
        </button>

        <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
          <button
            onClick={undo}
            title="Undo"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={redo}
            title="Redo"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Workspace Mode Switcher: Editor | Caption Kits (15) | Effects Library (188) */}
        <div className="flex items-center bg-[#151A25] border border-slate-700/80 rounded-lg p-0.5 text-[11px] font-medium ml-1">
          {[
            { id: 'editor', label: 'Studio Editor' },
            { id: 'caption-kits', label: 'Caption Kits (15)' },
            { id: 'effects-library', label: 'Effects Library (188)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setWorkspaceView(tab.id as any)}
              className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                workspaceView === tab.id
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {project && (
          <>
            <div className="hidden lg:flex items-center gap-1.5 bg-[#151A25] border border-slate-800 rounded px-2 py-1 text-[11px]">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <select
                className="bg-transparent text-slate-200 outline-none"
                value={project.artDirection.preset}
                onChange={(e) => applyArtPreset(e.target.value as ArtDirectionPresetId)}
              >
                {Object.keys(ART_DIRECTION_PRESETS).map((k) => (
                  <option key={k} value={k} className="bg-[#151A25]">
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden md:flex items-center gap-1 bg-[#151A25] border border-slate-800 rounded px-2 py-1 text-[11px]">
              <Layers className="w-3 h-3 text-slate-400" />
              <select
                className="bg-transparent text-slate-200 outline-none"
                value={`${project.width}x${project.height}`}
                onChange={(e) => {
                  const [w, h] = e.target.value.split('x').map(Number);
                  updateProjectLocal((p) => ({ ...p, width: w, height: h }));
                }}
              >
                <option value="1920x1080" className="bg-[#151A25]">16:9 (1080p)</option>
                <option value="1080x1920" className="bg-[#151A25]">9:16 (Reel)</option>
                <option value="1080x1080" className="bg-[#151A25]">1:1 (Square)</option>
              </select>
            </div>
          </>
        )}

        <div
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono border ${
            wsConnected
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
          title="Real-time WebSocket bridge for Antigravity MCP commands"
        >
          <Radio className="w-3 h-3 animate-pulse" />
          MCP {wsConnected ? 'LIVE' : 'OFFLINE'}
        </div>

        <button
          onClick={runQA}
          className="flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-medium px-2.5 py-1 rounded cursor-pointer"
        >
          <ScanEye className="w-3.5 h-3.5" />
          8-Still QA
        </button>

        <div className="relative">
          <button
            onClick={() => setExportOpen((v) => !v)}
            className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold px-3 py-1.5 rounded cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
          {exportOpen && (
            <div className="absolute right-0 mt-1.5 w-52 bg-[#131824] border border-slate-700 rounded-lg shadow-2xl p-1.5 z-50">
              {[
                { id: 'mp4_bt709', label: 'MP4 H.264 (bt709 Master)' },
                { id: 'webm_alpha', label: 'WebM VP9 (Transparent Alpha)' },
                { id: 'prores_4444', label: 'ProRes 4444 .MOV (Alpha)' },
                { id: 'gif', label: 'Optimized README GIF' },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  onClick={() => {
                    setExportOpen(false);
                    startRender(fmt.id as any);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded hover:bg-cyan-500/20 text-xs text-slate-200 cursor-pointer"
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
