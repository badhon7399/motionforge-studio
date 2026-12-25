import React, { useEffect, useRef, useState } from 'react';
import { Plus, RotateCcw, Sparkles } from 'lucide-react';
import {
  CAPTION_KITS,
  type CaptionKitBg,
  type CaptionKitSpec,
  type CaptionKitTexture,
} from '@motionforge/shared';
import { drawCaptionKitCard } from '@motionforge/compositor';
import { useStudioStore } from '../store.js';

const KitThumb: React.FC<{
  kit: CaptionKitSpec;
  lang: 'en' | 'bn';
  selected: boolean;
  onSelect: () => void;
}> = ({ kit, lang, selected, onSelect }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    document.fonts.ready.then(() => {
      drawCaptionKitCard(ctx, c.width, c.height, {
        kitId: kit.id,
        lang,
        progress: 1,
        timeSec: 1,
      });
    });
  }, [kit.id, lang]);

  return (
    <button
      onClick={onSelect}
      className={`text-left rounded-lg overflow-hidden border transition cursor-pointer bg-[#121622] ${
        selected
          ? 'border-amber-400 ring-2 ring-amber-400/40'
          : 'border-slate-800 hover:border-slate-600'
      }`}
    >
      <canvas ref={ref} width={480} height={270} className="w-full aspect-video block" />
      <div className="p-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-100 truncate">
            {kit.nameEn} · <span className="text-amber-300/90">{kit.nameBn}</span>
          </div>
          <div className="text-[10px] font-mono text-slate-500">{kit.era}</div>
        </div>
      </div>
    </button>
  );
};

export const CaptionKitsView: React.FC = () => {
  const { addCaptionKitLayer, setWorkspaceView, selectedSceneIdx } = useStudioStore();
  const [selectedKitId, setSelectedKitId] = useState(CAPTION_KITS[0].id);
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const [smallLine, setSmallLine] = useState('');
  const [mainWord, setMainWord] = useState('');
  const [texture, setTexture] = useState<CaptionKitTexture>('kit');
  const [background, setBackground] = useState<CaptionKitBg>('kit');
  const [animNonce, setAnimNonce] = useState(0);

  const stageRef = useRef<HTMLCanvasElement | null>(null);
  const activeKit = CAPTION_KITS.find((k) => k.id === selectedKitId) ?? CAPTION_KITS[0];

  // Live animated big preview stage
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      const c = stageRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          const elapsed = (now - start) / 1000;
          drawCaptionKitCard(ctx, c.width, c.height, {
            kitId: activeKit.id,
            lang,
            smallLine: smallLine || undefined,
            mainWord: mainWord || undefined,
            texture,
            background,
            progress: Math.min(1, elapsed / 0.75),
            timeSec: elapsed,
          });
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [activeKit.id, lang, smallLine, mainWord, texture, background, animNonce]);

  const handleAddToScene = (fullFrame: boolean) => {
    addCaptionKitLayer({
      kitId: activeKit.id,
      lang,
      smallLine: smallLine || (lang === 'bn' ? activeKit.sampleSmallBn : activeKit.sampleSmallEn),
      mainWord: mainWord || (lang === 'bn' ? activeKit.sampleMainBn : activeKit.sampleMainEn),
      texture,
      background,
      fullFrame,
    });
    setWorkspaceView('editor');
  };

  return (
    <div className="flex-1 flex flex-col bg-[#090B10] overflow-hidden">
      {/* Controls Bar */}
      <div className="bg-[#0F131D] border-b border-slate-800 px-5 py-3 flex flex-wrap items-end gap-3 shrink-0">
        <div>
          <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">Language</div>
          <div className="flex rounded overflow-hidden border border-slate-700 text-xs">
            <button
              onClick={() => setLang('en')}
              className={`px-3 py-1.5 cursor-pointer ${
                lang === 'en' ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-[#151B28] text-slate-300'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLang('bn')}
              className={`px-3 py-1.5 cursor-pointer ${
                lang === 'bn' ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-[#151B28] text-slate-300'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>

        <label className="flex-1 min-w-[160px]">
          <span className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Small line</span>
          <input
            value={smallLine}
            onChange={(e) => setSmallLine(e.target.value)}
            placeholder={lang === 'bn' ? activeKit.sampleSmallBn : activeKit.sampleSmallEn}
            className="w-full bg-[#151B28] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
          />
        </label>

        <label className="flex-1 min-w-[180px]">
          <span className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Main word</span>
          <input
            value={mainWord}
            onChange={(e) => setMainWord(e.target.value)}
            placeholder={lang === 'bn' ? activeKit.sampleMainBn : activeKit.sampleMainEn}
            className="w-full bg-[#151B28] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
          />
        </label>

        <label>
          <span className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Texture</span>
          <select
            value={texture}
            onChange={(e) => setTexture(e.target.value as CaptionKitTexture)}
            className="bg-[#151B28] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="kit">The kit's own</option>
            <option value="cotton-paper">Cotton Paper</option>
            <option value="parchment">Parchment</option>
            <option value="chalkboard">Chalkboard</option>
            <option value="carved-stone">Carved Stone</option>
            <option value="newsprint">Newsprint</option>
            <option value="dossier-dark">Dark Dossier</option>
            <option value="velvet-gold">Velvet Gold</option>
            <option value="cinema-35mm">35mm Cinema</option>
          </select>
        </label>

        <label>
          <span className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Background</span>
          <select
            value={background}
            onChange={(e) => setBackground(e.target.value as CaptionKitBg)}
            className="bg-[#151B28] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="kit">The kit's own</option>
            <option value="aged-cream">Aged Cream</option>
            <option value="warm-ochre">Warm Ochre</option>
            <option value="slate-green">Blackboard Green</option>
            <option value="charcoal-ink">Charcoal Ink</option>
            <option value="deep-obsidian">Deep Obsidian</option>
            <option value="monument-slate">Monument Slate</option>
            <option value="archival-blue">Archival Blue</option>
          </select>
        </label>

        <button
          onClick={() => {
            setSmallLine('');
            setMainWord('');
            setTexture('kit');
            setBackground('kit');
            setAnimNonce((n) => n + 1);
          }}
          className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Hero Live Stage + Kit Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8 rounded-xl overflow-hidden border border-slate-800 shadow-2xl bg-black">
            <canvas ref={stageRef} width={960} height={540} className="w-full aspect-video block" />
          </div>

          <div className="lg:col-span-4 bg-[#10141F] border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-amber-300 text-xs font-mono uppercase">
                <Sparkles className="w-3.5 h-3.5" /> {activeKit.era}
              </div>
              <h2 className="text-xl font-bold text-white">
                {activeKit.nameEn} <span className="text-amber-300">/ {activeKit.nameBn}</span>
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">{activeKit.useCases}</p>

              <div className="pt-2 border-t border-slate-800 space-y-1 text-[11px] font-mono text-slate-400">
                <div>Kit ID: <span className="text-cyan-300">{activeKit.id}</span></div>
                <div>Texture: <span className="text-slate-200">{texture === 'kit' ? activeKit.texture : texture}</span></div>
                <div>Target: <span className="text-slate-200">Scene {selectedSceneIdx + 1}</span></div>
              </div>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => handleAddToScene(true)}
                className="w-full py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Full-Frame Title Card to Scene {selectedSceneIdx + 1}
              </button>
              <button
                onClick={() => handleAddToScene(false)}
                className="w-full py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add as World-Anchored Card Overlay
              </button>
            </div>
          </div>
        </div>

        {/* 15-Kit Visual Gallery */}
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3">
            15 Historical & Editorial Caption Kits ({lang === 'bn' ? 'বাংলা' : 'English'})
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {CAPTION_KITS.map((kit) => (
              <KitThumb
                key={kit.id}
                kit={kit}
                lang={lang}
                selected={kit.id === selectedKitId}
                onSelect={() => {
                  setSelectedKitId(kit.id);
                  setAnimNonce((n) => n + 1);
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
