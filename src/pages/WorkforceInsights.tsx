import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { AnimatePresence, motion } from 'motion/react';
import { AnalyticsSummary, CategoryStat } from '../types/hr';
import { formatPercent } from '../utils/formatters';
import { ChartCanvas } from '../components/ChartCanvas';
import { EmptyFilterState } from '../components/EmptyFilterState';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { AppTabBar } from '../components/AppTabBar';

interface WorkforceInsightsProps {
  analytics: AnalyticsSummary;
  onResetFilters: () => void;
}

type InsightsTab = 'comparison' | 'ratings' | 'compensation' | 'mobility-commute';

function makeRatingBarConfig(
  rows: CategoryStat[],
  xLabel: string,
  color: string
): ChartConfiguration {
  return {
    type: 'bar',
    data: {
      labels: rows.map((r) => `Rating ${r.label} (n=${r.total})`),
      datasets: [
        {
          label: 'Observed Attrition Rate (%)',
          data: rows.map((r) => Number(r.attritionRate.toFixed(2))),
          backgroundColor: color,
          borderRadius: 6,
          barThickness: 28,
        },
      ],
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const item = rows[ctx.dataIndex];
              return ` ${item.attritionRate.toFixed(2)}% (${item.exits} exits / ${item.total} employees)`;
            },
          },
        },
      },
      scales: {
        x: { title: { display: true, text: xLabel }, grid: { display: false } },
        y: {
          beginAtZero: true,
          title: { display: true, text: 'Attrition Rate (%)' },
          grid: { color: '#F1F5F9' },
          ticks: { callback: (v) => `${v}%` },
        },
      },
    },
  };
}

export const WorkforceInsights: React.FC<WorkforceInsightsProps> = ({
  analytics,
  onResetFilters,
}) => {
  const [activeTab, setActiveTab] = useState<InsightsTab>('comparison');
  const {
    populationRecords,
    scopedExitRecords,
    kpis,
    byOvertime,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    byCtcBand,
    byPromotionGapBand,
    byTrainingBand,
    byCommuteBand,
    numericComparisons,
  } = analytics;

  const satConfig = useMemo(
    () => makeRatingBarConfig(byJobSatisfaction, 'Job Satisfaction (1–5)', '#4F46E5'),
    [byJobSatisfaction]
  );

  const wlbConfig = useMemo(
    () => makeRatingBarConfig(byWorkLifeBalance, 'Work-Life Balance (1–5)', '#14B8A6'),
    [byWorkLifeBalance]
  );

  const mgrConfig = useMemo(
    () => makeRatingBarConfig(byManagerRating, 'Manager Rating (1–5)', '#F59E0B'),
    [byManagerRating]
  );

  const ctcPromoConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: byCtcBand.map((c) => `${c.label} (n=${c.total})`),
        datasets: [
          {
            label: 'Overall Attrition Rate (%)',
            data: byCtcBand.map((c) => Number(c.attritionRate.toFixed(2))),
            backgroundColor: '#7C3AED',
            borderRadius: 6,
          },
          {
            label: 'Voluntary Attrition Rate (%)',
            data: byCtcBand.map((c) => Number(c.voluntaryRate.toFixed(2))),
            backgroundColor: '#14B8A6',
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const item = byCtcBand[ctx.dataIndex];
                const count = ctx.datasetIndex === 0 ? item.exits : item.voluntaryExits;
                const val = ctx.datasetIndex === 0 ? item.attritionRate : item.voluntaryRate;
                return ` ${ctx.dataset.label}: ${val.toFixed(2)}% (${count} of ${item.total})`;
              },
            },
          },
        },
        scales: {
          x: { title: { display: true, text: 'Annual CTC Band (₹ Lakh)' }, grid: { display: false } },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Attrition Rate (%)' },
            grid: { color: '#F1F5F9' },
            ticks: { callback: (v) => `${v}%` },
          },
        },
      },
    }),
    [byCtcBand]
  );

  const promoTrainingCommuteConfig = useMemo<ChartConfiguration>(() => {
    const combined = [
      ...byPromotionGapBand.map((r) => ({ ...r, prefix: 'Promo Gap' })),
      ...byTrainingBand.map((r) => ({ ...r, prefix: 'Training' })),
      ...byCommuteBand.map((r) => ({ ...r, prefix: 'Commute' })),
    ];
    return {
      type: 'bar',
      data: {
        labels: combined.map((c) => `${c.prefix}: ${c.label}`),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: combined.map((c) => Number(c.attritionRate.toFixed(2))),
            backgroundColor: combined.map((c) =>
              c.prefix === 'Promo Gap'
                ? '#4F46E5'
                : c.prefix === 'Training'
                ? '#14B8A6'
                : '#F59E0B'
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
                const item = combined[ctx.dataIndex];
                return ` ${item.attritionRate.toFixed(2)}% (${item.exits} exits / ${item.total} employees)`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            title: { display: true, text: 'Observed Attrition Rate (%)' },
            grid: { color: '#F1F5F9' },
            ticks: { callback: (v) => `${v}%` },
          },
          y: { grid: { display: false } },
        },
      },
    };
  }, [byPromotionGapBand, byTrainingBand, byCommuteBand]);

  const scatterConfig = useMemo<ChartConfiguration>(() => {
    const exitSet = new Set(scopedExitRecords.map((r) => r.Employee_ID));
    const stayerPts = populationRecords
      .filter((r) => !exitSet.has(r.Employee_ID) && r.Tenure_Years !== null && r.Annual_CTC_Lakh !== null)
      .map((r) => ({ x: r.Tenure_Years!, y: r.Annual_CTC_Lakh!, id: r.Employee_ID }));
    const leaverPts = scopedExitRecords
      .filter((r) => r.Tenure_Years !== null && r.Annual_CTC_Lakh !== null)
      .map((r) => ({ x: r.Tenure_Years!, y: r.Annual_CTC_Lakh!, id: r.Employee_ID }));

    return {
      type: 'scatter',
      data: {
        datasets: [
          {
            label: `Retained / Outside Scope (n=${stayerPts.length})`,
            data: stayerPts,
            backgroundColor: 'rgba(20, 184, 166, 0.42)',
            pointRadius: 3.5,
          },
          {
            label: `Exited Employees in Scope (n=${leaverPts.length})`,
            data: leaverPts,
            backgroundColor: 'rgba(244, 63, 94, 0.78)',
            pointRadius: 4.5,
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const pt = ctx.raw as { x: number; y: number; id: string };
                return ` ${pt.id}: Tenure ${pt.x.toFixed(1)} yrs, CTC ₹${pt.y.toFixed(2)} L`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            title: { display: true, text: 'Tenure (Years)' },
            grid: { color: '#F1F5F9' },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Annual CTC (₹ Lakh)' },
            grid: { color: '#F1F5F9' },
          },
        },
      },
    };
  }, [populationRecords, scopedExitRecords]);

  if (kpis.totalHeadcount === 0) {
    return <EmptyFilterState onResetFilters={onResetFilters} />;
  }

  const otYes = byOvertime.find((o) => o.label === 'Yes');
  const otNo = byOvertime.find((o) => o.label === 'No');

  return (
    <div className="space-y-5">
      {/* Overtime 3D Comparison Strip */}
      {otYes && otNo && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Tilt3DCard
            intensity={8}
            className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5"
          >
            <div className="depth-layer-1 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-amber-800">
                  Overtime = Yes (Observed Association)
                </div>
                <div className="mt-1 text-xs text-slate-600 tabular-nums">
                  {otYes.exits} exits out of {otYes.total} employees
                </div>
              </div>
              <div className="font-mono-tabular text-3xl font-bold text-amber-700">
                {formatPercent(otYes.attritionRate)}
              </div>
            </div>
          </Tilt3DCard>

          <Tilt3DCard
            intensity={8}
            delay={0.05}
            className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 to-white p-5"
          >
            <div className="depth-layer-1 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-teal-800">
                  Overtime = No (Observed Association)
                </div>
                <div className="mt-1 text-xs text-slate-600 tabular-nums">
                  {otNo.exits} exits out of {otNo.total} employees
                </div>
              </div>
              <div className="font-mono-tabular text-3xl font-bold text-teal-700">
                {formatPercent(otNo.attritionRate)}
              </div>
            </div>
          </Tilt3DCard>
        </div>
      )}

      {/* App Sub-Tabs */}
      <AppTabBar
        layoutGroupId="workforce-insights-tabs"
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={[
          { id: 'comparison', label: 'Stayers vs. Leavers' },
          { id: 'ratings', label: 'Ratings' },
          { id: 'compensation', label: 'Pay & Scatter' },
          { id: 'mobility-commute', label: 'Mobility & Commute' },
        ]}
      />

      <AnimatePresence mode="wait">
        {activeTab === 'comparison' && (
          <motion.section
            key="insights-comparison"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white"
          >
            <div className="border-b border-slate-200 px-6 py-3.5">
              <h2 className="font-display text-base font-extrabold text-[#1E1B4B]">
                Retained vs. Leavers Averages
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="px-6 py-3 font-semibold">Experience / Workforce Factor</th>
                    <th className="px-4 py-3 text-right font-semibold">Retained Avg (n)</th>
                    <th className="px-4 py-3 text-right font-semibold">Leavers Avg (n)</th>
                    <th className="px-4 py-3 text-right font-semibold">Difference (L − S)</th>
                    <th className="px-6 py-3 font-semibold">Observed Pattern</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {numericComparisons.map((row) => (
                    <tr key={row.metric} className="hover:bg-indigo-50/40 transition-colors">
                      <td className="px-6 py-3 font-semibold text-slate-900">{row.metric}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular text-slate-700">
                        {row.stayersAvg !== null ? row.stayersAvg.toFixed(2) : '—'}{' '}
                        <span className="text-slate-400">(n={row.stayersCount})</span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-indigo-700">
                        {row.leaversAvg !== null ? row.leaversAvg.toFixed(2) : '—'}{' '}
                        <span className="text-slate-400 font-normal">(n={row.leaversCount})</span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular text-slate-700">
                        {row.difference !== null
                          ? `${row.difference >= 0 ? '+' : ''}${row.difference.toFixed(2)}`
                          : '—'}
                      </td>
                      <td className="px-6 py-3 text-slate-600">{row.observation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.section>
        )}

        {activeTab === 'ratings' && (
          <motion.section
            key="insights-ratings"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-3"
          >
            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Job Satisfaction vs. Attrition Rate
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">Observed exit rate across 1–5 ratings</p>
              <div className="mt-4">
                <ChartCanvas
                  config={satConfig}
                  heightClass="h-72"
                  ariaLabel="Bar chart of attrition rate by job satisfaction rating"
                />
              </div>
            </div>

            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Work-Life Balance vs. Attrition Rate
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">Observed exit rate across 1–5 ratings</p>
              <div className="mt-4">
                <ChartCanvas
                  config={wlbConfig}
                  heightClass="h-72"
                  ariaLabel="Bar chart of attrition rate by work-life balance rating"
                />
              </div>
            </div>

            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Manager Rating vs. Attrition Rate
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">Observed exit rate across 1–5 ratings</p>
              <div className="mt-4">
                <ChartCanvas
                  config={mgrConfig}
                  heightClass="h-72"
                  ariaLabel="Bar chart of attrition rate by manager rating"
                />
              </div>
            </div>
          </motion.section>
        )}

        {activeTab === 'compensation' && (
          <motion.section
            key="insights-comp"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-bold text-slate-900">
                Annual CTC Band vs. Attrition Rate
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Observed overall and voluntary attrition across compensation tiers (₹ Lakh)
              </p>
              <div className="mt-4">
                <ChartCanvas
                  config={ctcPromoConfig}
                  heightClass="h-80"
                  ariaLabel="Grouped bar chart of attrition rate by annual CTC band"
                />
              </div>
            </div>

            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-bold text-slate-900">
                Tenure vs. Annual CTC Distribution
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Scatter plot comparing retained vs. exited employees across tenure and pay
              </p>
              <div className="mt-4">
                <ChartCanvas
                  config={scatterConfig}
                  heightClass="h-80"
                  ariaLabel="Scatter plot of tenure versus annual CTC"
                />
              </div>
            </div>
          </motion.section>
        )}

        {activeTab === 'mobility-commute' && (
          <motion.section
            key="insights-mobility"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-6"
          >
            <h3 className="font-display text-base font-bold text-slate-900">
              Promotion Interval, Training Hours & Commute Duration vs. Attrition
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Observed attrition rates across Years Since Promotion, Training Hours, and One-Way Commute bands
            </p>
            <div className="mt-4">
              <ChartCanvas
                config={promoTrainingCommuteConfig}
                heightClass="h-80"
                ariaLabel="Horizontal bar chart comparing attrition across promotion gap, training hours, and commute bands"
              />
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
