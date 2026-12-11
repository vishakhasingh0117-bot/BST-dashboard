import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { AnimatePresence, motion } from 'motion/react';
import { AnalyticsSummary } from '../types/hr';
import { formatNumber, formatPercent } from '../utils/formatters';
import { ChartCanvas } from '../components/ChartCanvas';
import { EmptyFilterState } from '../components/EmptyFilterState';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { AppTabBar } from '../components/AppTabBar';

interface PerformanceRetentionProps {
  analytics: AnalyticsSummary;
  onResetFilters: () => void;
}

type PerfTab = 'retention-reasons' | 'dept-level' | 'stayers-leavers';

export const PerformanceRetention: React.FC<PerformanceRetentionProps> = ({
  analytics,
  onResetFilters,
}) => {
  const [activeTab, setActiveTab] = useState<PerfTab>('retention-reasons');
  const { kpis, highPerformers } = analytics;

  const comparisonConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: [
          `High Performers (Rating 4–5, n=${highPerformers.total})`,
          `Standard Performers (Rating 1–3, n=${highPerformers.standardPerformerTotal})`,
        ],
        datasets: [
          {
            label: 'Retained Rate (%)',
            data: [
              Number((100 - highPerformers.attritionRate).toFixed(2)),
              Number((100 - highPerformers.standardPerformerRate).toFixed(2)),
            ],
            backgroundColor: '#14B8A6',
            borderRadius: 6,
            barThickness: 38,
          },
          {
            label: 'Attrition Rate (%)',
            data: [
              Number(highPerformers.attritionRate.toFixed(2)),
              Number(highPerformers.standardPerformerRate.toFixed(2)),
            ],
            backgroundColor: '#F43F5E',
            borderRadius: 6,
            barThickness: 38,
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true } },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${Number(ctx.raw).toFixed(2)}%`,
            },
          },
        },
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: {
            stacked: true,
            max: 100,
            title: { display: true, text: 'Share of Cohort (%)' },
            grid: { color: '#F1F5F9' },
            ticks: { callback: (v) => `${v}%` },
          },
        },
      },
    }),
    [highPerformers]
  );

  const hpDeptConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: highPerformers.byDepartment.map((d) => `${d.label} (n=${d.total})`),
        datasets: [
          {
            label: 'High Performer Attrition Rate (%)',
            data: highPerformers.byDepartment.map((d) => Number(d.attritionRate.toFixed(2))),
            backgroundColor: highPerformers.byDepartment.map((d) =>
              d.attritionRate >= 30 ? '#F43F5E' : '#4F46E5'
            ),
            borderRadius: 6,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const item = highPerformers.byDepartment[ctx.dataIndex];
                return ` ${item.attritionRate.toFixed(2)}% (${item.exits} HP exits / ${item.total} HP total)`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            title: { display: true, text: 'High Performer Attrition Rate (%)' },
            grid: { color: '#F1F5F9' },
            ticks: { callback: (v) => `${v}%` },
          },
          y: { grid: { display: false } },
        },
      },
    }),
    [highPerformers.byDepartment]
  );

  const hpReasonsConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: highPerformers.exitReasons.map((r) => r.reason),
        datasets: [
          {
            label: 'Voluntary HP Exits',
            data: highPerformers.exitReasons.map((r) => r.voluntary),
            backgroundColor: '#7C3AED',
            borderRadius: 4,
          },
          {
            label: 'Involuntary HP Exits',
            data: highPerformers.exitReasons.map((r) => r.involuntary),
            backgroundColor: '#F59E0B',
            borderRadius: 4,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true } },
          tooltip: {
            callbacks: {
              afterBody: (items) => {
                const idx = items[0]?.dataIndex;
                if (idx === undefined) return '';
                const r = highPerformers.exitReasons[idx];
                return `Total: ${r.count} (${r.share.toFixed(2)}% of HP exits)`;
              },
            },
          },
        },
        scales: {
          x: {
            stacked: true,
            beginAtZero: true,
            title: { display: true, text: 'High Performer Exits' },
            grid: { color: '#F1F5F9' },
            ticks: { precision: 0 },
          },
          y: { stacked: true, grid: { display: false } },
        },
      },
    }),
    [highPerformers.exitReasons]
  );

  if (kpis.totalHeadcount === 0) {
    return <EmptyFilterState onResetFilters={onResetFilters} />;
  }

  const topHpReason = highPerformers.exitReasons[0];

  return (
    <div className="space-y-5">
      {/* 4 Colorful 3D HP KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tilt3DCard
          intensity={9}
          className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-5"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-indigo-700">Total High Performers (4–5)</div>
            <div className="mt-1 font-mono-tabular text-3xl font-bold text-slate-900">
              {formatNumber(highPerformers.total)}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {formatPercent((highPerformers.total / Math.max(1, kpis.totalHeadcount)) * 100)} of selected workforce
            </div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard
          intensity={9}
          delay={0.05}
          className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white p-5"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-rose-700">High Performers Who Left</div>
            <div className="mt-1 font-mono-tabular text-3xl font-bold text-rose-700">
              {formatNumber(highPerformers.exits)}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {highPerformers.voluntaryExits} voluntary · {highPerformers.involuntaryExits} involuntary
            </div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard
          intensity={9}
          delay={0.1}
          className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-5"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-violet-700">HP Attrition Rate</div>
            <div className="mt-1 font-mono-tabular text-3xl font-bold text-violet-700">
              {formatPercent(highPerformers.attritionRate)}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              vs. {formatPercent(highPerformers.standardPerformerRate)} among Rating 1–3
            </div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard
          intensity={9}
          delay={0.15}
          className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-amber-700">HP Voluntary Rate</div>
            <div className="mt-1 font-mono-tabular text-3xl font-bold text-amber-700">
              {formatPercent(highPerformers.voluntaryRate)}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Top reason: {topHpReason ? `${topHpReason.reason} (${topHpReason.count})` : '—'}
            </div>
          </div>
        </Tilt3DCard>
      </div>

      {/* App Sub-Tabs */}
      <AppTabBar
        layoutGroupId="perf-retention-tabs"
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={[
          { id: 'retention-reasons', label: 'Split & Reasons' },
          { id: 'dept-level', label: 'Dept & Level' },
          { id: 'stayers-leavers', label: 'Stayers vs. Leavers' },
        ]}
      />

      <AnimatePresence mode="wait">
        {activeTab === 'retention-reasons' && (
          <motion.section
            key="perf-retention-reasons"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <div className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white p-5">
              <h2 className="font-display text-base font-extrabold text-[#1E1B4B]">
                High vs. Standard Performers
              </h2>
              <div className="mt-4">
                {highPerformers.total > 0 ? (
                  <ChartCanvas
                    config={comparisonConfig}
                    heightClass="h-72"
                    ariaLabel="Stacked retention comparison between high performers and standard performers"
                  />
                ) : (
                  <div className="flex h-72 items-center justify-center text-xs text-slate-500">
                    No high performers (Rating 4–5) in selection.
                  </div>
                )}
              </div>
            </div>

            <div className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white p-5">
              <h2 className="font-display text-base font-extrabold text-[#1E1B4B]">
                HP Exit Reasons ({highPerformers.exits})
              </h2>
              <div className="mt-4">
                {highPerformers.exitReasons.length > 0 ? (
                  <ChartCanvas
                    config={hpReasonsConfig}
                    heightClass="h-72"
                    ariaLabel="Horizontal bar chart of exit reasons among high performers"
                  />
                ) : (
                  <div className="flex h-72 items-center justify-center text-xs text-slate-500">
                    No high-performer exits recorded in the active scope.
                  </div>
                )}
              </div>
            </div>
          </motion.section>
        )}

        {activeTab === 'dept-level' && (
          <motion.section
            key="perf-dept-level"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-slate-900">
                High Performer Exits by Department
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Department attrition rates calculated strictly within the Rating 4–5 cohort
              </p>
              <div className="mt-4">
                {highPerformers.byDepartment.length > 0 ? (
                  <ChartCanvas
                    config={hpDeptConfig}
                    heightClass="h-72"
                    ariaLabel="Horizontal bar chart of high performer attrition rate by department"
                  />
                ) : (
                  <div className="flex h-72 items-center justify-center text-xs text-slate-500">
                    No department breakdown available.
                  </div>
                )}
              </div>
            </div>

            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  High Performer Exits by Job Level
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Headcount, exits, and voluntary attrition rate by level
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-6 py-3 font-semibold">Job Level</th>
                      <th className="px-4 py-3 text-right font-semibold">HP Headcount</th>
                      <th className="px-4 py-3 text-right font-semibold">HP Exits</th>
                      <th className="px-4 py-3 text-right font-semibold">Voluntary</th>
                      <th className="px-6 py-3 text-right font-semibold">HP Attrition Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {highPerformers.byJobLevel.map((lvl) => (
                      <tr key={lvl.label} className="hover:bg-indigo-50/40">
                        <td className="px-6 py-3 font-semibold text-slate-900">
                          {lvl.label}
                          {lvl.smallSample && (
                            <span className="ml-1.5 text-[11px] font-normal text-amber-700">
                              (n &lt; 20)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-slate-700">
                          {lvl.total}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-slate-900">
                          {lvl.exits}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-slate-700">
                          {lvl.voluntaryExits}
                        </td>
                        <td className="px-6 py-3 text-right font-mono-tabular font-bold text-indigo-700">
                          {formatPercent(lvl.attritionRate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.section>
        )}

        {activeTab === 'stayers-leavers' && (
          <motion.section
            key="perf-stayers-leavers"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="card-3d-surface rounded-2xl border border-slate-200 bg-white"
          >
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                High Performers Who Stayed vs. High Performers Who Left
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Comparing Job Satisfaction, Work-Life Balance, Manager Rating, and Annual CTC within Rating 4–5
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="px-6 py-3 font-semibold">Experience Metric</th>
                    <th className="px-4 py-3 text-right font-semibold">HP Retained Avg (n)</th>
                    <th className="px-4 py-3 text-right font-semibold">HP Leavers Avg (n)</th>
                    <th className="px-6 py-3 text-right font-semibold">Difference (L − S)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {highPerformers.stayersVsLeavers.map((row) => {
                    const diff =
                      row.hpStayersAvg !== null && row.hpLeaversAvg !== null
                        ? row.hpLeaversAvg - row.hpStayersAvg
                        : null;
                    return (
                      <tr key={row.metric} className="hover:bg-indigo-50/40">
                        <td className="px-6 py-3 font-semibold text-slate-900">{row.metric}</td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-slate-700">
                          {row.hpStayersAvg !== null ? row.hpStayersAvg.toFixed(2) : '—'}{' '}
                          <span className="text-slate-400">(n={row.hpStayersCount})</span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-rose-700">
                          {row.hpLeaversAvg !== null ? row.hpLeaversAvg.toFixed(2) : '—'}{' '}
                          <span className="text-slate-400 font-normal">(n={row.hpLeaversCount})</span>
                        </td>
                        <td className="px-6 py-3 text-right font-mono-tabular text-slate-700">
                          {diff !== null ? `${diff >= 0 ? '+' : ''}${diff.toFixed(2)}` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
