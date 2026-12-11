import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Flame } from 'lucide-react';
import { AnalyticsSummary } from '../types/hr';
import { formatPercent } from '../utils/formatters';

interface AttritionHeatmapProps {
  analytics: AnalyticsSummary;
}

type MatrixMode = 'dept-level' | 'dept-location' | 'level-mode';

const JOB_LEVEL_ORDER: Record<string, number> = {
  'L1 Entry': 1,
  'L2 Executive': 2,
  'L3 Manager': 3,
  'L4 Senior Manager': 4,
};

interface CellData {
  row: string;
  col: string;
  total: number;
  exits: number;
  voluntary: number;
  involuntary: number;
  rate: number;
}

function getTileClasses(total: number, rate: number): string {
  if (total === 0) return 'bg-slate-100 text-slate-400 border-dashed border-slate-300';
  if (rate >= 33) return 'bg-rose-500 text-white border-[#1E1B4B]';
  if (rate >= 25) return 'bg-orange-300 text-[#1E1B4B] border-[#1E1B4B]';
  if (rate >= 15) return 'bg-amber-200 text-[#1E1B4B] border-[#1E1B4B]';
  return 'bg-emerald-200 text-[#1E1B4B] border-[#1E1B4B]';
}

export const AttritionHeatmap: React.FC<AttritionHeatmapProps> = ({ analytics }) => {
  const [mode, setMode] = useState<MatrixMode>('dept-level');
  const [selectedCell, setSelectedCell] = useState<CellData | null>(null);

  const matrix = useMemo(() => {
    const exitMap = new Map(analytics.scopedExitRecords.map((r) => [r.Employee_ID, r]));

    const getKeys = (r: (typeof analytics.populationRecords)[number]): [string, string] => {
      if (mode === 'dept-level') return [r.Department, r.Job_Level];
      if (mode === 'dept-location') return [r.Department, r.Location];
      return [r.Job_Level, r.Work_Mode];
    };

    const rowSet = new Set<string>();
    const colSet = new Set<string>();
    const cellMap = new Map<string, CellData>();

    for (const emp of analytics.populationRecords) {
      const [row, col] = getKeys(emp);
      rowSet.add(row);
      colSet.add(col);
      const key = `${row}|||${col}`;
      const existing = cellMap.get(key) ?? {
        row,
        col,
        total: 0,
        exits: 0,
        voluntary: 0,
        involuntary: 0,
        rate: 0,
      };
      existing.total += 1;
      const exitRec = exitMap.get(emp.Employee_ID);
      if (exitRec) {
        existing.exits += 1;
        if (exitRec.Exit_Type === 'Voluntary') existing.voluntary += 1;
        else if (exitRec.Exit_Type === 'Involuntary') existing.involuntary += 1;
      }
      cellMap.set(key, existing);
    }

    for (const c of cellMap.values()) {
      c.rate = c.total > 0 ? (c.exits / c.total) * 100 : 0;
    }

    const sortAxis = (items: string[]) =>
      [...items].sort((a, b) => {
        const ra = JOB_LEVEL_ORDER[a];
        const rb = JOB_LEVEL_ORDER[b];
        if (ra !== undefined && rb !== undefined) return ra - rb;
        return a.localeCompare(b);
      });

    const rows = sortAxis(Array.from(rowSet));
    const cols = sortAxis(Array.from(colSet));

    let hottest: CellData | null = null;
    for (const c of cellMap.values()) {
      if (c.total >= 5 && (!hottest || c.rate > hottest.rate)) {
        hottest = c;
      }
    }

    return { rows, cols, cellMap, hottest };
  }, [analytics.populationRecords, analytics.scopedExitRecords, mode]);

  const activeCell = selectedCell ?? matrix.hottest;

  return (
    <div className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white p-5">
      {/* Top Controls + Live Tile Inspector */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#1E1B4B] bg-gradient-to-br from-rose-400 to-amber-300 text-[#1E1B4B]">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-extrabold text-[#1E1B4B]">
              Attrition Heatmap
            </h2>
            <p className="text-[11px] font-medium text-slate-500">
              Tap or hover any tile to inspect cohort exits
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-[#FFFDF7] p-1">
          {[
            { id: 'dept-level' as const, label: 'Dept × Level' },
            { id: 'dept-location' as const, label: 'Dept × City' },
            { id: 'level-mode' as const, label: 'Level × Mode' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setMode(opt.id);
                setSelectedCell(null);
              }}
              className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                mode === opt.id
                  ? 'bg-[#1E1B4B] text-white'
                  : 'text-[#1E1B4B] hover:bg-amber-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inspector Strip + Legend */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
        {activeCell ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#1E1B4B] bg-[#EEF2FF] px-3 py-1.5 text-xs font-bold text-[#1E1B4B]">
            <span className="rounded-md bg-[#FDE047] px-1.5 py-0.5 text-[11px]">
              {selectedCell ? 'Selected' : 'Hottest (n≥5)'}
            </span>
            <span>
              {activeCell.row} × {activeCell.col}:
            </span>
            <span className="font-mono-tabular text-rose-600">
              {formatPercent(activeCell.rate)}
            </span>
            <span className="font-normal text-slate-600 tabular-nums">
              ({activeCell.exits}/{activeCell.total} · {activeCell.voluntary} vol,{' '}
              {activeCell.involuntary} invol)
            </span>
          </div>
        ) : (
          <div />
        )}

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-[#1E1B4B] bg-emerald-200" />
            &lt;15%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-[#1E1B4B] bg-amber-200" />
            15–25%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-[#1E1B4B] bg-orange-300" />
            25–33%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-[#1E1B4B] bg-rose-500" />
            33%+
          </span>
        </div>
      </div>

      {/* 3D Tactile Matrix Grid */}
      <div className="mt-4 overflow-x-auto pb-1">
        <table className="w-full border-separate border-spacing-1.5 text-xs">
          <thead>
            <tr>
              <th className="px-2 py-1.5 text-left font-bold text-slate-500">Cohort</th>
              {matrix.cols.map((col) => (
                <th
                  key={col}
                  className="px-2 py-1.5 text-center font-extrabold text-[#1E1B4B] whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.rows.map((row) => (
              <tr key={row}>
                <td className="px-2 py-1 font-extrabold text-[#1E1B4B] whitespace-nowrap">
                  {row}
                </td>
                {matrix.cols.map((col) => {
                  const cell = matrix.cellMap.get(`${row}|||${col}`) ?? {
                    row,
                    col,
                    total: 0,
                    exits: 0,
                    voluntary: 0,
                    involuntary: 0,
                    rate: 0,
                  };
                  const isSelected =
                    selectedCell?.row === row && selectedCell?.col === col;
                  return (
                    <td key={col} className="min-w-[84px]">
                      <motion.button
                        type="button"
                        disabled={cell.total === 0}
                        whileHover={cell.total > 0 ? { scale: 1.06, y: -2 } : undefined}
                        whileTap={cell.total > 0 ? { scale: 0.96 } : undefined}
                        onMouseEnter={() => cell.total > 0 && setSelectedCell(cell)}
                        onClick={() => cell.total > 0 && setSelectedCell(cell)}
                        className={`w-full rounded-xl border-2 px-2 py-2 text-center transition-shadow ${getTileClasses(
                          cell.total,
                          cell.rate
                        )} ${
                          isSelected
                            ? 'ring-2 ring-[#4F46E5] ring-offset-1 shadow-[3px_3px_0px_#1E1B4B]'
                            : cell.total > 0
                            ? 'shadow-[2px_2px_0px_#1E1B4B]'
                            : ''
                        }`}
                      >
                        <div className="font-mono-tabular text-xs font-extrabold">
                          {cell.total > 0 ? `${cell.rate.toFixed(1)}%` : '—'}
                        </div>
                        <div className="font-mono-tabular text-[10px] opacity-80">
                          {cell.total > 0 ? `${cell.exits}/${cell.total}` : 'n=0'}
                        </div>
                      </motion.button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
