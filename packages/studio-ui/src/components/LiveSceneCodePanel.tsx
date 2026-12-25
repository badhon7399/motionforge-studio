import React, { useMemo, useState } from 'react';
import { Check, Code2, Copy } from 'lucide-react';
import { useStudioStore } from '../store.js';

export const LiveSceneCodePanel: React.FC = () => {
  const { project, selectedSceneIdx } = useStudioStore();
  const [copied, setCopied] = useState(false);

  const codeLines = useMemo(() => {
    if (!project) return [];
    const sc = project.scenes[selectedSceneIdx] ?? project.scenes[0];
    if (!sc) return [];
    const idxStr = String(sc.index + 1).padStart(2, '0');
    const lines: string[] = [
      `export const Scene${idxStr}: React.FC = () => {`,
      `  const t = useT();`,
      `  const beat = useBeat(${project.audio.scoreBpm.toFixed(1)});`,
      `  const V = useVoice("${project.audio.voice}");`,
      `  return (`,
      `    <Frame w={${project.width}} h={${project.height}} fps={${project.fps}}>`,
      `      <Sheet preset="${project.artDirection.preset}" />`,
      `      <CutIn kind="${sc.transition}" at={${sc.startTime.toFixed(2)}} />`,
    ];

    if (sc.platePath) {
      lines.push(`      <Plate src="${sc.platePath}" handheld={${sc.handheldAmp}} />`);
    }

    sc.cameraTrack.forEach((kf, i) => {
      lines.push(
        `      <Cam idx={${i}} at={${kf.t}} ux={${kf.ux}} uy={${kf.uy}} zoom={${kf.zoom}} ease="${kf.easing}" />`
      );
    });

    sc.fxLayers.forEach((fx) => {
      lines.push(
        `      <FX type="${fx.type}" ux={${fx.ux}} uy={${fx.uy}} scale={${fx.scale}} at={${fx.startTime}} />`
      );
    });

    lines.push(
      `      <Sound score="${project.audio.scoreStyle}" bus="master" />`,
      `    </Frame>`,
      `  );`,
      `};`
    );
    return lines;
  }, [project, selectedSceneIdx]);

  if (!project) return null;

  return (
    <div className="flex-1 min-w-[230px] bg-[#101114] border-r border-[#232429] flex flex-col overflow-hidden">
      <div className="h-7 px-2.5 border-b border-[#232429] flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400 shrink-0">
        <span className="flex items-center gap-1.5">
          <Code2 className="w-3 h-3 text-[#D4F542]" />
          SCENE.TSX
        </span>
        <div className="flex items-center gap-2">
          <span className="text-zinc-600">{codeLines.length} lines</span>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(codeLines.join('\n'));
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="text-zinc-400 hover:text-white cursor-pointer"
            title="Copy Scene TSX"
          >
            {copied ? <Check className="w-3 h-3 text-[#D4F542]" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-2.5 font-mono text-[10.5px] leading-[1.55] select-text">
        {codeLines.map((line, i) => {
          const isKeyword = line.trim().startsWith('export') || line.trim().startsWith('const') || line.trim().startsWith('return');
          const isTag = line.trim().startsWith('<');
          return (
            <div key={i} className="flex gap-2.5 hover:bg-white/[0.03] px-1 rounded">
              <span className="w-5 text-right text-zinc-600 select-none shrink-0">{i + 1}</span>
              <span
                className={
                  isKeyword
                    ? 'text-sky-300'
                    : isTag
                    ? line.includes('<FX')
                      ? 'text-[#D4F542]'
                      : line.includes('<Cam')
                      ? 'text-amber-300'
                      : 'text-emerald-300'
                    : 'text-zinc-300'
                }
              >
                {line}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
