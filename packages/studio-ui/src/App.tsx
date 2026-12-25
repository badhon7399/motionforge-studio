import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useStudioStore } from './store.js';
import { TopBar } from './components/TopBar.js';
import { LeftDock } from './components/LeftDock.js';
import { CanvasStage } from './components/CanvasStage.js';
import { RightInspector } from './components/RightInspector.js';
import { Timeline } from './components/Timeline.js';
import { NewProjectModal } from './components/NewProjectModal.js';
import { CaptionKitsView } from './components/CaptionKitsView.js';
import { EffectsLibraryView } from './components/EffectsLibraryView.js';

export default function App() {
  const { init, workspaceView, busyMessage, toast } = useStudioStore();

  useEffect(() => {
    init();
  }, [init]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#090B10] text-slate-100 overflow-hidden">
      <TopBar />
      {workspaceView === 'caption-kits' ? (
        <CaptionKitsView />
      ) : workspaceView === 'effects-library' ? (
        <EffectsLibraryView />
      ) : (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <LeftDock />
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <CanvasStage />
            <Timeline />
          </div>
          <RightInspector />
        </div>
      )}
      <NewProjectModal />

      {busyMessage && (
        <div className="fixed bottom-5 right-5 bg-[#121826] border border-cyan-500/50 text-cyan-200 px-4 py-2.5 rounded-lg shadow-2xl flex items-center gap-2.5 text-xs z-50">
          <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
          {busyMessage}
        </div>
      )}

      {toast && !busyMessage && (
        <div className="fixed bottom-5 right-5 bg-[#121826] border border-emerald-500/40 text-emerald-200 px-4 py-2 rounded-lg shadow-xl text-xs z-40">
          {toast}
        </div>
      )}
    </div>
  );
}
