import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Plus, Search } from 'lucide-react';
import {
  DOCUMENTARY_EFFECTS,
  EFFECT_CATEGORIES,
  type DocumentaryEffect,
  type EffectCategoryId,
} from '@motionforge/shared';
import { cinemaAssets, drawEffectPreview } from '@motionforge/compositor';
import { useStudioStore } from '../store.js';

const EffectCard: React.FC<{
  effect: DocumentaryEffect;
  assetTick: number;
  autoPlayAll: boolean;
  onApply: (eff: DocumentaryEffect) => void;
}> = ({ effect, assetTick, autoPlayAll, onApply }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const active = hovered || autoPlayAll;

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    if (!active) {
      // Render at rich peak reveal moment (t = 1.65s)
      drawEffectPreview(ctx, c.width, c.height, effect, 1.65);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      drawEffectPreview(ctx, c.width, c.height, effect, (now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [effect, active, assetTick]);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="flex flex-col group"
    >
      <div
        className={`relative rounded overflow-hidden border transition bg-[#141518] ${
          hovered ? 'border-amber-400 ring-1 ring-amber-400/50' : 'border-zinc-800'
        }`}
      >
        <canvas ref={canvasRef} width={480} height={270} className="w-full aspect-video block" />
        <button
          onClick={() => onApply(effect)}
          className="absolute bottom-2.5 right-2.5 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs px-3 py-1.5 rounded shadow-xl flex items-center gap-1 opacity-0 group-hover:opacity-100 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Apply to Scene
        </button>
      </div>

      {/* Editorial Metadata Below Card (exact clean layout from reference!) */}
      <div className="pt-2.5 pb-1 flex items-start gap-2.5">
        <span className="font-mono text-[11px] font-bold text-zinc-400 pt-0.5 shrink-0">
          {effect.id}
        </span>
        <div className="min-w-0 space-y-1">
          <div className="text-[14px] font-bold text-zinc-100 leading-snug">
            {effect.title}
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {effect.description}
          </p>
          <div className="text-[11px] pt-0.5">
            <span className="text-zinc-400">{effect.difficulty}</span>
            <span className="text-zinc-600 mx-1.5">·</span>
            {effect.verified ? (
              <span className="text-amber-400 font-semibold">Seen in real footage</span>
            ) : (
              <span className="text-zinc-500">Documented recipe</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const EffectsLibraryView: React.FC = () => {
  const { applyLibraryEffect, setWorkspaceView, selectedSceneIdx } = useStudioStore();
  const [category, setCategory] = useState<'all' | EffectCategoryId>('maps');
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<'all' | 'Beginner' | 'Intermediate' | 'Advanced'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified'>('all');
  const [autoPlayAll, setAutoPlayAll] = useState(true);
  const [assetTick, setAssetTick] = useState(0);

  useEffect(() => {
    cinemaAssets.ensureLoaded().then(() => setAssetTick((n) => n + 1));
    return cinemaAssets.onReady(() => setAssetTick((n) => n + 1));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DOCUMENTARY_EFFECTS.filter((e) => {
      if (category !== 'all' && e.category !== category) return false;
      if (difficulty !== 'all' && e.difficulty !== difficulty) return false;
      if (statusFilter === 'verified' && !e.verified) return false;
      if (
        q &&
        !e.id.toLowerCase().includes(q) &&
        !e.title.toLowerCase().includes(q) &&
        !e.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [category, query, difficulty, statusFilter]);

  const handleApply = async (eff: DocumentaryEffect) => {
    await applyLibraryEffect(eff.id);
    setWorkspaceView('editor');
  };

  const verifiedTotal = useMemo(() => DOCUMENTARY_EFFECTS.filter((e) => e.verified).length, []);

  return (
    <div className="flex-1 flex bg-[#1C1D21] text-zinc-100 overflow-hidden">
      {/* Left Clean Graphite Category Sidebar */}
      <aside className="w-64 bg-[#18191D] border-r border-zinc-800/90 flex flex-col shrink-0 overflow-hidden">
        <div className="p-5 border-b border-zinc-800/80">
          <h1 className="text-lg font-bold text-white leading-tight">
            Documentary<br />effects library
          </h1>
          <p className="text-[11px] text-zinc-400 mt-1.5 leading-relaxed">
            {DOCUMENTARY_EFFECTS.length} effects, {verifiedTotal} with live moving footage & cartography demos.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-0.5 text-xs">
          <button
            onClick={() => setCategory('all')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded cursor-pointer transition ${
              category === 'all'
                ? 'bg-zinc-100 text-zinc-950 font-bold'
                : 'text-zinc-300 hover:bg-zinc-800/70'
            }`}
          >
            <span>All effects</span>
            <span className={`font-mono text-[11px] ${category === 'all' ? 'text-zinc-700' : 'text-zinc-500'}`}>
              {DOCUMENTARY_EFFECTS.length}
            </span>
          </button>

          {EFFECT_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded cursor-pointer transition ${
                  active
                    ? 'bg-zinc-100 text-zinc-950 font-bold'
                    : 'text-zinc-300 hover:bg-zinc-800/70'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span className={`font-mono text-[11px] ${active ? 'text-zinc-700' : 'text-zinc-500'}`}>
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main 2-to-3 Column Cinema Grid */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="h-14 bg-[#1C1D21] border-b border-zinc-800/80 px-6 flex items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search effects..."
              className="w-full bg-[#25272C] border border-zinc-700/80 rounded pl-9 pr-3 py-1.5 text-xs text-white outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <button
              onClick={() => setAutoPlayAll((v) => !v)}
              className={`px-2.5 py-1.5 rounded border text-xs flex items-center gap-1.5 cursor-pointer ${
                autoPlayAll
                  ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                  : 'bg-[#25272C] border-zinc-700 text-zinc-300'
              }`}
            >
              <Play className="w-3 h-3" /> {autoPlayAll ? 'Live Motion ON' : 'Hover Only'}
            </button>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
              className="bg-[#25272C] border border-zinc-700/80 rounded px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="all">Any difficulty</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-[#25272C] border border-zinc-700/80 rounded px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="all">Any status</option>
              <option value="verified">Seen in real footage</option>
            </select>

            <span className="text-xs text-zinc-400 ml-1">
              {filtered.length} effects → Scene {selectedSceneIdx + 1}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-8">
            {filtered.map((eff) => (
              <EffectCard
                key={eff.id}
                effect={eff}
                assetTick={assetTick}
                autoPlayAll={autoPlayAll}
                onApply={handleApply}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
