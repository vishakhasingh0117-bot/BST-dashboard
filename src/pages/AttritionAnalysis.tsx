import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { AnimatePresence, motion } from 'motion/react';
import { AnalyticsSummary, CategoryStat } from '../types/hr';
import { formatPercent, formatTenureYears } from '../utils/formatters';
import { ChartCanvas } from '../components/ChartCanvas';
import { EmptyFilterState } from '../components/EmptyFilterState';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { AppTabBar } from '../components/AppTabBar';
import { AttritionHeatmap } from '../components/AttritionHeatmap';

interface AttritionAnalysisProps {
  analytics: AnalyticsSummary;
  onResetFilters: () => void;
}

type DimensionKey = 'department' | 'jobLevel' | 'location' | 'workMode' | 'overtime' | 'tenureBand';
type ViewTab = 'heatmap' | 'table' | 'location-mode' | 'tenure';

const DIMENSION_META: Record<DimensionKey, { title: string; subtitle: string }> = {
  department: {
    title: 'Department Breakdown',
    subtitle: 'Observed attrition rate and exit volume across functional units',
  },
  jobLevel: {
    title: 'Job Level Breakdown',
    subtitle: 'Attrition rate across career hierarchy from L1 Entry to L4 Senior Manager',
  },
  location: {
    title: 'Location Breakdown',
    subtitle: 'Regional office attrition rates and underlying headcount',
  },
  workMode: {
    title: 'Work Mode Breakdown',
    subtitle: 'Comparison across Office, Hybrid, and Remote work arrangements',
  },
  overtime: {
    title: 'Overtime Status Breakdown',
    subtitle: 'Attrition rates among overtime vs. non-overtime employees',
  },
  tenureBand: {
    title: 'Tenure Band Breakdown',
    subtitle: 'Observed exit rates across employee length-of-service brackets',
  },
};

export const AttritionAnalysis: React.FC<AttritionAnalysisProps> = ({
  analytics,
  onResetFilters,
}) => {
  const [viewTab, setViewTab] = useState<ViewTab>('heatmap');
  const [selectedDimension, setSelectedDimension] = useState<DimensionKey>('department');

  const {
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    byWorkMode,
    byOvertime,
    byTenureBand,
  } = analytics;

  const activeRows: CategoryStat[] = useMemo(() => {
    switch (selectedDimension) {
      case 'department':
        return byDepartment;
      case 'jobLevel':
        return byJobLevel;
      case 'location':
        return byLocation;
      case 'workMode':
        return byWorkMode;
      case 'overtime':
        return byOvertime;
      case 'tenureBand':
        return byTenureBand;
    }
  }, [selectedDimension, byDepartment, byJobLevel, byLocation, byWorkMode, byOvertime, byTenureBand]);

  const locationConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: byLocation.map((l) => l.label),
        datasets: [
          {
            label: 'Voluntary Exits',
            data: byLocation.map((l) => l.voluntaryExits),
            backgroundColor: '#4F46E5',
            borderRadius: 4,
          },
          {
            label: 'Involuntary Exits',
            data: byLocation.map((l) => l.involuntaryExits),
            backgroundColor: '#14B8A6',
            borderRadius: 4,
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true } },
          tooltip: {
            callbacks: {
              afterBody: (items) => {
                const idx = items[0]?.dataIndex;
                if (idx === undefined) return '';
                const row = byLocation[idx];
                return `Total: ${row.exits} / ${row.total} (${row.attritionRate.toFixed(2)}% rate)`;
              },
            },
          },
        },
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: {
            stacked: true,
            beginAtZero: true,
            title: { display: true, text: 'Number of Exits' },
            grid: { color: '#F1F5F9' },
            ticks: { precision: 0 },
          },
        },
      },
    }),
    [byLocation]
  );

  const workModeOvertimeConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: [
          ...byWorkMode.map((w) => `Mode: ${w.label}`),
          ...byOvertime.map((o) => `Overtime: ${o.label}`),
        ],
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: [
              ...byWorkMode.map((w) => Number(w.attritionRate.toFixed(2))),
              ...byOvertime.map((o) => Number(o.attritionRate.toFixed(2))),
            ],
            backgroundColor: [
              ...byWorkMode.map((w) => (w.attritionRate >= 28 ? '#F43F5E' : '#7C3AED')),
              ...byOvertime.map((o) => (o.label === 'Yes' ? '#F59E0B' : '#10B981')),
            ],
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
                const combined = [...byWorkMode, ...byOvertime];
                const item = combined[ctx.dataIndex];
                return ` ${item.attritionRate.toFixed(2)}% (${item.exits} exits / ${item.total} employees)`;
              },
            },
          },
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Attrition Rate (%)' },
            grid: { color: '#F1F5F9' },
            ticks: { callback: (v) => `${v}%` },
          },
        },
      },
    }),
    [byWorkMode, byOvertime]
  );

  const tenureConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: byTenureBand.map((t) => `${t.label} (n=${t.total})`),
        datasets: [
          {
            label: 'Overall Attrition Rate (%)',
            data: byTenureBand.map((t) => Number(t.attritionRate.toFixed(2))),
            backgroundColor: '#4F46E5',
            borderRadius: 6,
          },
          {
            label: 'Voluntary Rate (%)',
            data: byTenureBand.map((t) => Number(t.voluntaryRate.toFixed(2))),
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
                const item = byTenureBand[ctx.dataIndex];
                const count = ctx.datasetIndex === 0 ? item.exits : item.voluntaryExits;
                const val = ctx.datasetIndex === 0 ? item.attritionRate : item.voluntaryRate;
                return ` ${ctx.dataset.label}: ${val.toFixed(2)}% (${count} of ${item.total})`;
              },
            },
          },
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Attrition Rate (%)' },
            grid: { color: '#F1F5F9' },
            ticks: { callback: (v) => `${v}%` },
          },
        },
      },
    }),
    [byTenureBand]
  );

  if (kpis.totalHeadcount === 0) {
    return <EmptyFilterState onResetFilters={onResetFilters} />;
  }

  const reliableDepts = byDepartment.filter((d) => !d.smallSample);
  const topDept = (reliableDepts.length > 0 ? reliableDepts : byDepartment)[0];
  const reliableLocs = byLocation.filter((l) => !l.smallSample);
  const topLoc = (reliableLocs.length > 0 ? reliableLocs : byLocation)[0];
  const topTenure = [...byTenureBand]
    .filter((t) => !t.smallSample)
    .sort((a, b) => b.attritionRate - a.attritionRate)[0];

  return (
    <div className="space-y-5">
      {/* Top Highlight 3D Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Tilt3DCard
          intensity={9}
          className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white p-5"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-rose-700">Top Department Hotspot (n ≥ 20)</div>
            <div className="mt-1 font-display text-xl font-bold text-slate-900">
              {topDept ? `${topDept.label} · ${formatPercent(topDept.attritionRate)}` : '—'}
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              {topDept ? `${topDept.exits} exits out of ${topDept.total} employees` : ''}
            </div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard
          intensity={9}
          delay={0.05}
          className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-5"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-indigo-700">Top Location Hotspot (n ≥ 20)</div>
            <div className="mt-1 font-display text-xl font-bold text-slate-900">
              {topLoc ? `${topLoc.label} · ${formatPercent(topLoc.attritionRate)}` : '—'}
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              {topLoc ? `${topLoc.exits} exits out of ${topLoc.total} employees` : ''}
            </div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard
          intensity={9}
          delay={0.1}
          className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-amber-700">Highest Tenure Band (n ≥ 20)</div>
            <div className="mt-1 font-display text-xl font-bold text-slate-900">
              {topTenure ? `${topTenure.label} · ${formatPercent(topTenure.attritionRate)}` : '—'}
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              {topTenure ? `${topTenure.exits} exits out of ${topTenure.total} employees` : ''}
            </div>
          </div>
        </Tilt3DCard>
      </div>

      {/* App Sub-Tabs */}
      <AppTabBar
        layoutGroupId="attrition-analysis-tabs"
        activeTab={viewTab}
        onChangeTab={setViewTab}
        tabs={[
          { id: 'heatmap', label: 'Attrition Heatmap' },
          { id: 'table', label: 'Cohort Table' },
          { id: 'location-mode', label: 'Location & Mode' },
          { id: 'tenure', label: 'Tenure Bands' },
        ]}
      />

      <AnimatePresence mode="wait">
        {viewTab === 'heatmap' && (
          <motion.section
            key="attrition-heatmap"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <AttritionHeatmap analytics={analytics} />
          </motion.section>
        )}

        {viewTab === 'table' && (
          <motion.section
            key="attrition-table"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  {DIMENSION_META[selectedDimension].title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {DIMENSION_META[selectedDimension].subtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
                {(Object.keys(DIMENSION_META) as DimensionKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedDimension(key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      selectedDimension === key
                        ? 'bg-gradient-to-r from-[#4F46E5] to-[#0D9488] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {key === 'department'
                      ? 'Department'
                      : key === 'jobLevel'
                      ? 'Job Level'
                      : key === 'location'
                      ? 'Location'
                      : key === 'workMode'
                      ? 'Work Mode'
                      : key === 'overtime'
                      ? 'Overtime'
                      : 'Tenure Bands'}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="px-6 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 text-right font-semibold">Headcount (n)</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Exits</th>
                    <th className="px-4 py-3 text-right font-semibold">Voluntary</th>
                    <th className="px-4 py-3 text-right font-semibold">Involuntary</th>
                    <th className="px-4 py-3 text-right font-semibold">Attrition Rate</th>
                    <th className="px-4 py-3 text-right font-semibold">Voluntary Rate</th>
                    <th className="px-6 py-3 text-right font-semibold">Avg Leaver Tenure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeRows.map((row) => {
                    const isElevated = !row.smallSample && row.attritionRate >= kpis.overallAttritionRate + 3;
                    return (
                      <tr key={row.label} className="hover:bg-indigo-50/40 transition-colors">
                        <td className="px-6 py-3 font-semibold text-slate-900">
                          <span>{row.label}</span>
                          {row.smallSample && (
                            <span className="ml-2 text-[11px] font-normal text-amber-700">
                              (Small sample: n &lt; 20)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-slate-700">
                          {row.total.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-slate-900">
                          {row.exits.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-slate-700">
                          {row.voluntaryExits.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-slate-700">
                          {row.involuntaryExits.toLocaleString('en-IN')}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono-tabular font-bold ${
                            isElevated ? 'text-rose-600' : 'text-slate-900'
                          }`}
                        >
                          {formatPercent(row.attritionRate)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-indigo-700">
                          {formatPercent(row.voluntaryRate)}
                        </td>
                        <td className="px-6 py-3 text-right font-mono-tabular text-slate-600">
                          {formatTenureYears(row.avgTenureLeavers)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.section>
        )}

        {viewTab === 'location-mode' && (
          <motion.section
            key="attrition-location-mode"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-bold text-slate-900">
                Stacked Exits by Location (Voluntary vs. Involuntary)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Hover bars to inspect underlying headcount and location attrition rate
              </p>
              <div className="mt-5">
                <ChartCanvas
                  config={locationConfig}
                  heightClass="h-80"
                  ariaLabel="Stacked bar chart of exits by location"
                />
              </div>
            </div>

            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-bold text-slate-900">
                Attrition Rate by Work Mode & Overtime Status
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Percentage of employees exiting within each work arrangement and overtime group
              </p>
              <div className="mt-5">
                <ChartCanvas
                  config={workModeOvertimeConfig}
                  heightClass="h-80"
                  ariaLabel="Bar chart of attrition rates by work mode and overtime status"
                />
              </div>
            </div>
          </motion.section>
        )}

        {viewTab === 'tenure' && (
          <motion.section
            key="attrition-tenure"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-6"
          >
            <h3 className="font-display text-base font-bold text-slate-900">
              Attrition Rate Across Tenure Bands
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Overall and voluntary exit rates segmented by length of service (denominator shown on x-axis)
            </p>
            <div className="mt-5">
              <ChartCanvas
                config={tenureConfig}
                heightClass="h-80"
                ariaLabel="Grouped bar chart of attrition rate across tenure bands"
              />
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
