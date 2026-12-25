import React, { useState } from 'react';
import {
  Download,
  FolderPlus,
  Mic,
  Redo2,
  ScanEye,
  Undo2,
} from 'lucide-react';
import { useStudioStore } from '../store.js';

const SWARM_DOTS = [
  '#60A5FA', '#FB7185', '#FACC15', '#F472B6', '#D4F542', '#34D399',
  '#38BDF8', '#F97316', '#E879F9', '#2DD4BF', '#A78BFA', '#FDE047',
];

export const TopBar: React.FC<{ onToggleDrawer: (d: 'tts' | 'qa') => void }> = ({ onToggleDrawer }) => {
  const {
    projects,
    project,
    wsConnected,
    workspaceView,
    openProject,
    setWorkspaceView,
    setShowNewModal,
    updateProjectLocal,
    undo,
    redo,
    runQA,
    startRender,
  } = useStudioStore();
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <header className="h-11 bg-[#111215] border-b border-[#232429] px-3 flex items-center justify-between gap-3 shrink-0 text-xs">
      {/* Left: Brand + Project + Menu */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-5 h-5 rounded bg-[#D4F542] text-zinc-950 font-black text-[11px] flex items-center justify-center">
            M
          </span>
          <span className="font-mono font-bold text-zinc-100 tracking-tight text-xs">
            motionforge studio
          </span>
        </div>

        <select
          className="bg-[#181A1F] border border-[#272930] rounded px-2 py-1 text-[11px] font-mono text-zinc-200 max-w-[190px] truncate outline-none"
          value={project?.id || ''}
          onChange={(e) => openProject(e.target.value)}
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <button
          onClick={() => setShowNewModal(true)}
          className="flex items-center gap-1 text-zinc-400 hover:text-white text-[11px] px-1.5 py-1 rounded hover:bg-[#1C1E24] cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5" /> New
        </button>

        <div className="flex items-center gap-0.5 border-l border-[#232429] pl-2">
          <button onClick={undo} title="Undo" className="p-1 rounded hover:bg-[#1C1E24] text-zinc-400 hover:text-white cursor-pointer">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={redo} title="Redo" className="p-1 rounded hover:bg-[#1C1E24] text-zinc-400 hover:text-white cursor-pointer">
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Clean Studio Mode Tabs */}
        <nav className="flex items-center bg-[#181A1F] border border-[#26282F] rounded p-0.5 text-[11px] font-medium">
          {[
            { id: 'editor', label: 'Studio' },
            { id: 'caption-kits', label: 'Caption Kits (15)' },
            { id: 'effects-library', label: 'Effects Library (188)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setWorkspaceView(tab.id as any)}
              className={`px-2.5 py-0.5 rounded transition cursor-pointer ${
                workspaceView === tab.id
                  ? 'bg-zinc-100 text-zinc-950 font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Right: 12-Agent Swarm Dots + Aspect + AI TTS + QA + Chartreuse Export */}
      <div className="flex items-center gap-2.5 shrink-0">
        {project && (
          <select
            className="hidden xl:block bg-[#181A1F] border border-[#272930] rounded px-2 py-1 text-[10.5px] font-mono text-zinc-300 outline-none"
            value={`${project.width}x${project.height}`}
            onChange={(e) => {
              const [w, h] = e.target.value.split('x').map(Number);
              updateProjectLocal((p) => ({ ...p, width: w, height: h }));
            }}
          >
            <option value="1080x1920">9:16 · 1080×1920</option>
            <option value="1920x1080">16:9 · 1920×1080</option>
            <option value="1080x1080">1:1 · 1080×1080</option>
          </select>
        )}

        {/* 12-Agent Colored Swarm Status Dots (exact signature from reference!) */}
        <div className="hidden lg:flex items-center gap-2 bg-[#16181D] border border-[#25272E] rounded-full px-2.5 py-1">
          <div className="flex items-center -space-x-1">
            {SWARM_DOTS.map((c, i) => (
              <span
                key={i}
                style={{ backgroundColor: c }}
                className="w-2.5 h-2.5 rounded-full border border-[#111215]"
              />
            ))}
          </div>
          <span className="font-mono text-[10px] text-zinc-300">
            {wsConnected ? '12 agents ready · MCP' : 'MCP standby'}
          </span>
        </div>

        <button
          onClick={() => onToggleDrawer('tts')}
          className="flex items-center gap-1 px-2 py-1 rounded bg-[#181A1F] hover:bg-[#22252C] border border-[#272930] text-zinc-200 text-[11px] cursor-pointer"
        >
          <Mic className="w-3 h-3 text-emerald-400" /> AI TTS
        </button>

        <button
          onClick={() => {
            onToggleDrawer('qa');
            runQA();
          }}
          className="flex items-center gap-1 px-2 py-1 rounded bg-[#181A1F] hover:bg-[#22252C] border border-[#272930] text-zinc-200 text-[11px] cursor-pointer"
        >
          <ScanEye className="w-3 h-3 text-amber-400" /> QA
        </button>

        <div className="relative">
          <button
            onClick={() => setExportOpen((v) => !v)}
            className="flex items-center gap-1.5 bg-[#D4F542] hover:bg-[#e1fc66] text-zinc-950 text-[11px] font-extrabold px-3.5 py-1.5 rounded cursor-pointer tracking-tight"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
          {exportOpen && (
            <div className="absolute right-0 mt-1.5 w-56 bg-[#16181D] border border-[#2C2E36] rounded-lg shadow-2xl p-1.5 z-50">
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
                    onToggleDrawer('qa');
                    startRender(fmt.id as any);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#D4F542] hover:text-zinc-950 text-xs text-zinc-200 font-medium cursor-pointer"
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
