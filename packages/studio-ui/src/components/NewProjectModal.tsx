import React, { useEffect, useState } from 'react';
import { FolderInput, Sparkles, X } from 'lucide-react';
import { BUILTIN_SKILLS, type SkillId } from '@motionforge/shared';
import { useStudioStore } from '../store.js';

export const NewProjectModal: React.FC = () => {
  const { showNewModal, setShowNewModal, createProject, importScratch } = useStudioStore();
  const [name, setName] = useState('New Motion Documentary');
  const [skill, setSkill] = useState<SkillId>('cinematic-motion-doc');
  const [scratchItems, setScratchItems] = useState<Array<{ slug: string; hasTimeline: boolean; hasImages: boolean }>>([]);

  useEffect(() => {
    if (!showNewModal) return;
    fetch('/api/scratch')
      .then((r) => r.json())
      .then((d) => setScratchItems(d.items || []))
      .catch(() => {});
  }, [showNewModal]);

  if (!showNewModal) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#0F131D] border border-slate-700/80 rounded-xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-300 font-bold">
            <Sparkles className="w-4 h-4" />
            Create from 12 Built-In Skills or Import Scratch Project
          </div>
          <button onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="flex items-center gap-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Project Title..."
              className="flex-1 bg-[#161B29] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
            />
            <button
              onClick={() => createProject(name.trim() || 'Untitled Project', skill)}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-5 py-2 rounded-lg text-sm cursor-pointer"
            >
              Create Project
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
            {BUILTIN_SKILLS.map((sk) => (
              <button
                key={sk.id}
                onClick={() => setSkill(sk.id)}
                className={`text-left p-3 rounded-lg border transition cursor-pointer ${
                  skill === sk.id
                    ? 'bg-cyan-500/15 border-cyan-400'
                    : 'bg-[#141925] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-xs font-bold text-slate-100">{sk.name}</span>
                  <span className="text-[9px] font-mono text-cyan-300">{sk.defaultAspect.width}×{sk.defaultAspect.height}</span>
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-2">{sk.tagline}</p>
              </button>
            ))}
          </div>

          {scratchItems.length > 0 && (
            <div className="pt-4 border-t border-slate-800 space-y-2">
              <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                <FolderInput className="w-4 h-4" /> Import Previous Scratch Projects (~/.gemini/antigravity/scratch)
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {scratchItems.map((it) => (
                  <button
                    key={it.slug}
                    onClick={() => importScratch(it.slug)}
                    className="text-left p-2.5 rounded bg-[#141925] hover:bg-amber-500/15 border border-slate-800 hover:border-amber-500/40 text-xs cursor-pointer"
                  >
                    <div className="font-mono font-semibold text-slate-200">{it.slug}</div>
                    <div className="text-[10px] text-slate-400">
                      {it.hasImages ? 'Plates ✓' : ''} {it.hasTimeline ? '• Timeline ✓' : ''}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
