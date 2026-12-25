import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crosshair,
  Eraser,
  Grid3X3,
  MessageSquarePlus,
  Pause,
  Pencil,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { cinemaAssets, evaluateCamera, renderFrame } from '@motionforge/compositor';
import { clamp } from '@motionforge/shared';
import { useStudioStore } from '../store.js';

interface ReviewComment {
  id: string;
  frame: number;
  timeSec: number;
  sceneIndex: number;
  text: string;
  status: 'open' | 'resolved';
  annotatedUrl?: string;
}

export const CanvasStage: React.FC = () => {
  const {
    project,
    voiceEnv,
    currentFrame,
    isPlaying,
    showCoordGrid,
    showHandles,
    selectedSceneIdx,
    selectedLayerId,
    setCurrentFrame,
    setIsPlaying,
    setShowCoordGrid,
    setShowHandles,
    setSelectedLayerId,
    updateFXLayer,
  } = useStudioStore();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const imagesRef = useRef<Map<string, HTMLImageElement>>(new Map());

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [imgTick, setImgTick] = useState(0);

  // Pen (P) Draw-On-Frame Review State!
  const [penMode, setPenMode] = useState(false);
  const [penColor, setPenColor] = useState('#FACC15');
  const [isDrawingStroke, setIsDrawingStroke] = useState(false);
  const [hasStrokes, setHasStrokes] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<ReviewComment[]>([]);
  const [copiedMcpPrompt, setCopiedMcpPrompt] = useState(false);

  // Preload cinema assets + project plates + review comments
  useEffect(() => {
    cinemaAssets.ensureLoaded().then(() => setImgTick((n) => n + 1));
    return cinemaAssets.onReady(() => setImgTick((n) => n + 1));
  }, []);

  useEffect(() => {
    if (!project) return;
    let cancelled = false;
    fetch(`/api/projects/${project.id}/comments`)
      .then((r) => (r.ok ? r.json() : { comments: [] }))
      .then((d) => {
        if (!cancelled) setComments(d.comments || []);
      })
      .catch(() => {});

    for (const sc of project.scenes) {
      if (!sc.platePath) continue;
      const key = `${project.id}:${sc.platePath}`;
      if (imagesRef.current.has(key)) continue;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!cancelled) {
          imagesRef.current.set(key, img);
          setImgTick((t) => t + 1);
        }
      };
      img.src = `/projects/${project.id}/${sc.platePath}`;
    }
    return () => {
      cancelled = true;
    };
  }, [project?.id, project?.scenes]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying || !project) return;
    const totalFrames = Math.max(1, Math.round(project.duration * project.fps));
    const startWall = performance.now();
    const startFrame = currentFrame;

    if (audioRef.current && project.audio.masterWavPath) {
      audioRef.current.currentTime = startFrame / project.fps;
      audioRef.current.play().catch(() => {});
    }

    let rafId = 0;
    const tick = (now: number) => {
      const elapsedSec = (now - startWall) / 1000;
      const nextFrame = Math.floor(startFrame + elapsedSec * project.fps);
      if (nextFrame >= totalFrames) {
        setCurrentFrame(0);
        setIsPlaying(false);
        return;
      }
      setCurrentFrame(nextFrame);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      audioRef.current?.pause();
    };
  }, [isPlaying, project?.id]);

  // Render active frame onto HTML5 canvas
  useEffect(() => {
    if (!project || !canvasRef.current) return;
    const canvas = canvasRef.current;
    if (canvas.width !== project.width || canvas.height !== project.height) {
      canvas.width = project.width;
      canvas.height = project.height;
      if (drawCanvasRef.current) {
        drawCanvasRef.current.width = project.width;
        drawCanvasRef.current.height = project.height;
      }
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const localMap = new Map<string, CanvasImageSource>();
    for (const sc of project.scenes) {
      if (!sc.platePath) continue;
      const img = imagesRef.current.get(`${project.id}:${sc.platePath}`);
      if (img) localMap.set(sc.platePath, img);
    }

    renderFrame(ctx, project, currentFrame, {
      images: localMap,
      voiceEnv,
      showCoordGrid,
      showStudioHandles: showHandles && !penMode,
      selectedLayerId,
    });
  }, [project, voiceEnv, currentFrame, showCoordGrid, showHandles, penMode, selectedLayerId, imgTick]);

  // Keyboard shortcuts: Space (Play/Pause), P (Toggle Pen Draw-on-Frame)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(!useStudioStore.getState().isPlaying);
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setIsPlaying(false);
        setPenMode((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!project) return null;

  const totalFrames = Math.max(1, Math.round(project.duration * project.fps));
  const curSec = currentFrame / project.fps;
  const activeScene =
    project.scenes.find((s) => curSec >= s.startTime && curSec < s.endTime) ??
    project.scenes[selectedSceneIdx] ??
    project.scenes[0];
  const activePhraseIdx = project.phrases.findIndex((p) => curSec >= p.start && curSec <= p.end);
  const activePhrase = activePhraseIdx >= 0 ? project.phrases[activePhraseIdx] : project.phrases[0];

  const clearPenCanvas = () => {
    const dc = drawCanvasRef.current;
    if (dc) dc.getContext('2d')?.clearRect(0, 0, dc.width, dc.height);
    setHasStrokes(false);
  };

  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      sx: ((e.clientX - rect.left) / rect.width) * project.width,
      sy: ((e.clientY - rect.top) / rect.height) * project.height,
    };
  };

  // Pen stroke handlers
  const onDrawDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!penMode || !drawCanvasRef.current) return;
    setIsPlaying(false);
    const ctx = drawCanvasRef.current.getContext('2d')!;
    const { sx, sy } = getCanvasPoint(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = Math.max(5, project.width / 260);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    setIsDrawingStroke(true);
    setHasStrokes(true);
  };

  const onDrawMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingStroke || !drawCanvasRef.current) return;
    const ctx = drawCanvasRef.current.getContext('2d')!;
    const { sx, sy } = getCanvasPoint(e);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  };

  const saveFrameComment = async () => {
    if (!commentText.trim() && !hasStrokes) return;
    // Composite video frame + user pen strokes into one annotated JPEG for Antigravity!
    const comp = document.createElement('canvas');
    comp.width = project.width;
    comp.height = project.height;
    const cctx = comp.getContext('2d')!;
    if (canvasRef.current) cctx.drawImage(canvasRef.current, 0, 0);
    if (drawCanvasRef.current) cctx.drawImage(drawCanvasRef.current, 0, 0);
    const annotatedDataUrl = comp.toDataURL('image/jpeg', 0.88);

    const res = await fetch(`/api/projects/${project.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        frame: currentFrame,
        timeSec: Number(curSec.toFixed(2)),
        sceneIndex: activeScene?.index ?? 0,
        text: commentText.trim() || 'Visual adjustment marked on frame',
        annotatedDataUrl,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setComments(data.comments || []);
      setCommentText('');
      clearPenCanvas();
      setPenMode(false);
    }
  };

  // FX handle drag when not in Pen Mode
  const handlePointerDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (penMode || !activeScene || !showHandles) return;
    const { sx, sy } = getCanvasPoint(e);
    const cam = evaluateCamera(activeScene, Math.max(0, curSec - activeScene.startTime), curSec);
    for (const fx of activeScene.fxLayers) {
      if (!fx.enabled) continue;
      const px = fx.worldAnchored
        ? (fx.ux * project.width - cam.ux * project.width) * cam.zoom + project.width / 2
        : fx.ux * project.width;
      const py = fx.worldAnchored
        ? (fx.uy * project.height - cam.uy * project.height) * cam.zoom + project.height / 2
        : fx.uy * project.height;
      if (Math.hypot(sx - px, sy - py) < 34) {
        setSelectedLayerId(fx.id);
        setDraggingId(fx.id);
        return;
      }
    }
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!draggingId || !activeScene) return;
    const fx = activeScene.fxLayers.find((l) => l.id === draggingId);
    if (!fx) return;
    const { sx, sy } = getCanvasPoint(e);
    const cam = evaluateCamera(activeScene, Math.max(0, curSec - activeScene.startTime), curSec);
    let ux = sx / project.width;
    let uy = sy / project.height;
    if (fx.worldAnchored) {
      ux = ((sx - project.width / 2) / cam.zoom + cam.ux * project.width) / project.width;
      uy = ((sy - project.height / 2) / cam.zoom + cam.uy * project.height) / project.height;
    }
    updateFXLayer(fx.id, {
      ux: Number(clamp(ux, 0.02, 0.98).toFixed(3)),
      uy: Number(clamp(uy, 0.02, 0.98).toFixed(3)),
    });
  };

  // Build 3-wave pacing SVG polylines (Voice Energy, Camera/Motion Velocity, Music/SFX)
  const wavePoints = (fn: (u: number) => number) =>
    Array.from({ length: 90 }, (_, i) => {
      const u = i / 89;
      const y = 24 - clamp(fn(u), 0, 1) * 20;
      return `${(u * 1000).toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

  const voiceWave = wavePoints((u) => {
    if (voiceEnv.length > 0) {
      return voiceEnv[Math.min(voiceEnv.length - 1, Math.floor(u * voiceEnv.length))] ?? 0.2;
    }
    return 0.25 + 0.55 * Math.abs(Math.sin(u * 26));
  });
  const motionWave = wavePoints((u) => 0.2 + 0.65 * Math.pow(Math.abs(Math.sin(u * 15 + 0.8)), 2));
  const openComments = comments.filter((c) => c.status === 'open');

  return (
    <div className="flex-1 flex flex-col bg-[#111318] min-w-0 overflow-hidden">
      {/* Top Phrase Line Navigation & Pen (P) Review Bar (inspired by reference workbench!) */}
      <div className="h-9 bg-[#171920] border-b border-zinc-800/90 px-3 flex items-center justify-between gap-3 text-xs shrink-0">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          {activePhrase ? (
            <select
              value={activePhrase.id}
              onChange={(e) => {
                const ph = project.phrases.find((p) => p.id === e.target.value);
                if (ph) setCurrentFrame(Math.round(ph.start * project.fps));
              }}
              className="bg-transparent text-zinc-200 font-medium outline-none truncate max-w-md cursor-pointer"
            >
              {project.phrases.map((p, idx) => (
                <option key={p.id} value={p.id} className="bg-[#171920]">
                  Line {idx + 1} — {p.voice}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-zinc-400">{activeScene?.title}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              setIsPlaying(false);
              setPenMode((v) => !v);
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer ${
              penMode
                ? 'bg-amber-400 text-zinc-950 border-amber-400 font-bold'
                : 'bg-[#22252E] border-zinc-700 text-zinc-200 hover:border-zinc-500'
            }`}
            title="Draw directly on frame (Shortcut: P)"
          >
            <Pencil className="w-3 h-3" /> Pen (P)
          </button>

          {penMode && (
            <>
              {['#FACC15', '#EF4444', '#38BDF8'].map((c) => (
                <button
                  key={c}
                  onClick={() => setPenColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-4 h-4 rounded-full cursor-pointer ${
                    penColor === c ? 'ring-2 ring-white' : 'opacity-70'
                  }`}
                />
              ))}
              <button
                onClick={clearPenCanvas}
                className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                title="Clear drawing"
              >
                <Eraser className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {openComments.length > 0 && (
            <button
              onClick={() => {
                navigator.clipboard?.writeText(
                  `Please check and apply my ${openComments.length} open Draw-on-Frame review comments on project "${project.id}" using review_list_comments.`
                );
                setCopiedMcpPrompt(true);
                setTimeout(() => setCopiedMcpPrompt(false), 2200);
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-blue-500 hover:bg-blue-400 text-white font-semibold text-[11px] cursor-pointer"
            >
              {copiedMcpPrompt ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedMcpPrompt ? 'Copied for Antigravity!' : `Send to Antigravity (${openComments.length})`}
            </button>
          )}
        </div>
      </div>

      {/* Main Viewport */}
      <div className="flex-1 flex items-center justify-center p-3 overflow-hidden relative">
        <div
          className={`relative shadow-2xl border border-zinc-800 rounded overflow-hidden max-w-full max-h-full ${
            project.transparentBackground ? 'checker-alpha' : 'bg-black'
          }`}
          style={{ aspectRatio: `${project.width} / ${project.height}` }}
        >
          <canvas
            ref={canvasRef}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={() => setDraggingId(null)}
            onMouseLeave={() => setDraggingId(null)}
            className="w-full h-full block"
          />
          {/* Transparent Draw-on-Frame Pen Overlay */}
          <canvas
            ref={drawCanvasRef}
            width={project.width}
            height={project.height}
            onMouseDown={onDrawDown}
            onMouseMove={onDrawMove}
            onMouseUp={() => setIsDrawingStroke(false)}
            onMouseLeave={() => setIsDrawingStroke(false)}
            className={`absolute inset-0 w-full h-full ${
              penMode ? 'cursor-crosshair pointer-events-auto' : 'pointer-events-none'
            }`}
          />
        </div>

        {project.audio.masterWavPath && (
          <audio
            ref={audioRef}
            muted={muted}
            src={`/projects/${project.id}/${project.audio.masterWavPath}`}
          />
        )}
      </div>

      {/* Multi-Wave Pacing & Audio Curve Strip (Voice + Motion Energy) */}
      <div
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const u = clamp((e.clientX - r.left) / r.width, 0, 1);
          setCurrentFrame(Math.round(u * (totalFrames - 1)));
        }}
        className="h-7 bg-[#14161D] border-t border-zinc-800/80 relative cursor-ew-resize shrink-0"
      >
        <svg viewBox="0 0 1000 28" preserveAspectRatio="none" className="w-full h-full">
          <polyline fill="none" stroke="#38BDF8" strokeWidth="1.6" strokeOpacity="0.85" points={voiceWave} />
          <polyline fill="none" stroke="#F43F5E" strokeWidth="1.5" strokeOpacity="0.75" points={motionWave} />
        </svg>
        {openComments.map((c) => (
          <button
            key={c.id}
            onClick={(e) => {
              e.stopPropagation();
              setCurrentFrame(c.frame);
            }}
            title={`${c.timeSec}s: ${c.text}`}
            style={{ left: `${(c.frame / Math.max(1, totalFrames)) * 100}%` }}
            className="absolute top-1 w-2.5 h-2.5 -translate-x-1/2 rounded-full bg-amber-400 border border-black cursor-pointer"
          />
        ))}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white pointer-events-none"
          style={{ left: `${(currentFrame / Math.max(1, totalFrames)) * 100}%` }}
        />
      </div>

      {/* Pen Comment Input Bar (when Pen active or strokes drawn) */}
      {(penMode || hasStrokes) && (
        <div className="bg-[#191C24] border-t border-amber-400/40 px-3 py-2 flex items-center gap-2 shrink-0">
          <input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && saveFrameComment()}
            placeholder={`Note @ ${curSec.toFixed(2)}s — Draw with pen, type what you want changed, press Enter...`}
            className="flex-1 bg-[#101218] border border-zinc-700 rounded px-2.5 py-1 text-xs text-white outline-none focus:border-amber-400"
          />
          <button
            onClick={saveFrameComment}
            className="bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs px-3 py-1 rounded flex items-center gap-1 cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" /> Add Comment
          </button>
        </div>
      )}

      {/* Stage Transport Bar */}
      <div className="h-10 bg-[#151820] border-t border-zinc-800/90 px-4 flex items-center justify-between text-xs shrink-0">
        <div className="flex items-center gap-2 font-mono text-zinc-300">
          <span className="text-amber-400">{curSec.toFixed(2)}s</span>
          <span className="text-zinc-600">/</span>
          <span>{project.duration.toFixed(2)}s</span>
          <span className="text-zinc-500 ml-1 hidden sm:inline">
            ({currentFrame}/{totalFrames} • {project.fps}fps)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCurrentFrame(Math.max(0, currentFrame - project.fps))}
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-3.5 py-1 rounded bg-zinc-100 hover:bg-white text-zinc-950 font-bold flex items-center gap-1 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            onClick={() => setCurrentFrame(Math.min(totalFrames - 1, currentFrame + project.fps))}
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCoordGrid(!showCoordGrid)}
            className={`flex items-center gap-1 px-2 py-1 rounded border text-[11px] cursor-pointer ${
              showCoordGrid
                ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                : 'border-zinc-700 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            (ux,uy)
          </button>
          <button
            onClick={() => setShowHandles(!showHandles)}
            className={`flex items-center gap-1 px-2 py-1 rounded border text-[11px] cursor-pointer ${
              showHandles
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                : 'border-zinc-700 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            Anchors
          </button>
          <button
            onClick={() => setMuted(!muted)}
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
