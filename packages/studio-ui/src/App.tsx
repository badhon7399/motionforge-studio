import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { useStudioStore } from './store.js';
import { TopBar } from './components/TopBar.js';
import { StudioLibraryPanel } from './components/StudioLibraryPanel.js';
import { LayersAgentLogPanel } from './components/LayersAgentLogPanel.js';
import { LiveSceneCodePanel } from './components/LiveSceneCodePanel.js';
import { MotionInspectorPanel } from './components/MotionInspectorPanel.js';
import { CanvasStage } from './components/CanvasStage.js';
import { Timeline } from './components/Timeline.js';
import { LeftDock } from './components/LeftDock.js';
import { RightInspector } from './components/RightInspector.js';
import { NewProjectModal } from './components/NewProjectModal.js';
import { CaptionKitsView } from './components/CaptionKitsView.js';
import { EffectsLibraryView } from './components/EffectsLibraryView.js';

export default function App() {
  const { init, workspaceView, busyMessage, toast, setLeftTab, setRightTab } = useStudioStore();
  const [drawer, setDrawer] = useState<'none' | 'tts' | 'qa'>('none');

  useEffect(() => {
    init();
  }, [init]);

  const toggleDrawer = (target: 'tts' | 'qa') => {
    if (target === 'tts') setLeftTab('tts');
    if (target === 'qa') setRightTab('qa');
    setDrawer((cur) => (cur === target ? 'none' : target));
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0C0D0F] text-zinc-100 overflow-hidden">
      <TopBar onToggleDrawer={toggleDrawer} />

      {workspaceView === 'caption-kits' ? (
        <CaptionKitsView />
      ) : workspaceView === 'effects-library' ? (
        <EffectsLibraryView />
      ) : (
        /* Exact 6-Panel Pro Motion IDE Split: Left 65% (4 IDE Columns + Bottom Timeline) | Right 35% (Full-Height STAGE) */
        <div className="flex-1 flex min-h-0 overflow-hidden relative">
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <div className="flex-1 flex min-h-0 overflow-hidden">
              <StudioLibraryPanel onOpenTTS={() => toggleDrawer('tts')} />
              <LayersAgentLogPanel />
              <LiveSceneCodePanel />
              <MotionInspectorPanel />
            </div>
            <Timeline />
          </div>

          {/* Right Full-Height STAGE Column */}
          <div className="w-[38%] min-w-[380px] max-w-[660px] border-l border-[#232429] flex flex-col overflow-hidden bg-[#101114]">
            <CanvasStage />
          </div>

          {/* Slide-over AI TTS or QA/Export Drawer */}
          {drawer !== 'none' && (
            <div className="absolute top-0 right-0 bottom-0 z-40 flex shadow-2xl border-l border-[#2C2E36] bg-[#0F1115]">
              <button
                onClick={() => setDrawer('none')}
                className="absolute top-2 right-2 z-50 p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              {drawer === 'tts' ? <LeftDock /> : <RightInspector />}
            </div>
          )}
        </div>
      )}

      <NewProjectModal />

      {busyMessage && (
        <div className="fixed bottom-4 right-4 bg-[#16181D] border border-[#D4F542]/60 text-zinc-100 px-4 py-2.5 rounded-lg shadow-2xl flex items-center gap-2.5 text-xs font-mono z-50">
          <Loader2 className="w-4 h-4 animate-spin text-[#D4F542]" />
          {busyMessage}
        </div>
      )}

      {toast && !busyMessage && (
        <div className="fixed bottom-4 right-4 bg-[#16181D] border border-[#2C2E36] text-[#D4F542] px-3.5 py-2 rounded-lg shadow-xl text-xs font-mono z-40">
          {toast}
        </div>
      )}
    </div>
  );
}
