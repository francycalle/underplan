import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { DeskObstacle, ObstacleKind } from '../lib/types';

interface ObstaclesEditorProps {
  obstacles: readonly DeskObstacle[];
  boardDepthMm: number;
  fitTiles: boolean;
  onChange: (obstacles: DeskObstacle[]) => void;
  onToggleFitTiles: (fit: boolean) => void;
}

const PRESETS: { kind: ObstacleKind; label: string; widthMm: number; depthMm?: number }[] = [
  // Sit-stand frame side bracket: narrow, runs the full desk depth (edit to match your frame)
  { kind: 'leg', label: 'Desk leg', widthMm: 70 },
  // IKEA ALEX drawer unit footprint: 36 × 58 cm
  { kind: 'cabinet', label: 'IKEA ALEX', widthMm: 360, depthMm: 580 },
  { kind: 'custom', label: 'Custom', widthMm: 200, depthMm: 200 },
];

const FIELDS: { key: 'xMm' | 'yMm' | 'widthMm' | 'depthMm'; label: string }[] = [
  { key: 'xMm', label: 'X' },
  { key: 'yMm', label: 'Y' },
  { key: 'widthMm', label: 'W' },
  { key: 'depthMm', label: 'D' },
];

export const ObstaclesEditor: React.FC<ObstaclesEditorProps> = ({ obstacles, boardDepthMm, fitTiles, onChange, onToggleFitTiles }) => {
  const add = (p: (typeof PRESETS)[number]) =>
    onChange([
      ...obstacles,
      {
        id: `obs_${Date.now()}`,
        kind: p.kind,
        label: p.label,
        xMm: 0,
        yMm: 0,
        widthMm: p.widthMm,
        depthMm: p.depthMm ?? boardDepthMm,
      },
    ]);

  const update = (id: string, patch: Partial<DeskObstacle>) =>
    onChange(obstacles.map((o) => (o.id === id ? { ...o, ...patch } : o)));

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] font-['Figtree'] font-bold text-[#929394] uppercase tracking-wider">
        Obstacles (legs, cabinets)
      </label>

      {obstacles.map((o) => (
        <div key={o.id} className="flex flex-col gap-1 p-2 rounded-[10px] bg-[#0E0F12] border border-[#2A2D36]">
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={o.label}
              onChange={(e) => update(o.id, { label: e.target.value })}
              aria-label="Obstacle name"
              className="flex-1 min-w-0 bg-transparent text-xs font-['Figtree'] font-bold text-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onChange(obstacles.filter((x) => x.id !== o.id))}
              className="p-1 text-[#929394] hover:text-red-400 transition-colors"
              title="Remove obstacle"
              aria-label={`Remove ${o.label}`}
            >
              <Trash2 size={12} />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {FIELDS.map((f) => (
              <label key={f.key} className="flex items-center gap-1 text-[10px] font-['Figtree'] font-bold text-[#929394]">
                {f.label}
                <input
                  type="number"
                  step="any"
                  min={f.key === 'widthMm' || f.key === 'depthMm' ? 1 : undefined}
                  value={o[f.key]}
                  onChange={(e) => update(o.id, { [f.key]: Number(e.target.value) || 0 })}
                  className="w-full min-w-0 px-1 py-0.5 rounded bg-[#15161A] border border-[#2A2D36] text-[11px] text-white font-mono focus:outline-none focus:border-[#4B5563]"
                />
              </label>
            ))}
          </div>
        </div>
      ))}

      <div className="grid grid-cols-3 gap-1">
        {PRESETS.map((p) => (
          <button
            key={p.kind}
            type="button"
            onClick={() => add(p)}
            className="flex items-center justify-center gap-1 py-1.5 rounded-[9px] bg-[#1E2028] border border-[#383C48] text-[11px] font-['Figtree'] font-black text-slate-300 hover:text-white transition-colors"
          >
            <Plus size={11} /> {p.label}
          </button>
        ))}
      </div>
      {obstacles.length > 0 && (
        <label className="flex items-center justify-between gap-2 mt-1 cursor-pointer select-none text-[11px] font-['Figtree'] font-bold text-slate-300">
          Fit tiles to obstacles
          <input
            type="checkbox"
            role="switch"
            checked={fitTiles}
            onChange={(e) => onToggleFitTiles(e.target.checked)}
            className="accent-[#3B82F6] w-4 h-4"
          />
        </label>
      )}
      <p className="text-[10px] font-['Figtree'] text-[#929394] leading-snug">
        mm from the board's top-left corner. Can extend past the edges.{' '}
        {fitTiles
          ? 'Tiles are re-cut along obstacle edges; tiles under obstacles are dropped from the BOM.'
          : 'Only fully covered tiles are dropped from the BOM.'}
      </p>
    </div>
  );
};
