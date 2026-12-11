import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Printer, Sparkles } from 'lucide-react';
import { AnalyticsSummary, PageId } from '../types/hr';
import { formatNumber, formatPercent, formatTenureYears } from '../utils/formatters';
import { ChartCanvas } from '../components/ChartCanvas';
import { EmptyFilterState } from '../components/EmptyFilterState';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { AppTabBar } from '../components/AppTabBar';
import { AttritionHeatmap } from '../components/AttritionHeatmap';
import { AttritionPulseStage } from '../components/AttritionPulseStage';

interface ExecutiveOverviewProps {
  analytics: AnalyticsSummary;
  onResetFilters: () => void;
  onNavigate: (page: PageId) => void;
  onOpenSummaryGenerator: () => void;
  onPrintReport: () => void;
}

type OverviewTab = 'story' | 'heatmap' | 'charts-org' | 'charts-trend';

export const ExecutiveOverview: React.FC<ExecutiveOverviewProps> = ({
  analytics,
  onResetFilters,
  onNavigate,
  onOpenSummaryGenerator,
  onPrintReport,
}) => {
  const [activeTab, setActiveTab] = useState<OverviewTab>('story');
  const { kpis, byDepartment, byJobLevel, monthlyExits, story } = analytics;

  const deptChartConfig = useMemo<ChartConfiguration>(() => {
    const sorted = [...byDepartment].sort((a, b) => b.attritionRate - a.attritionRate);
    return {
      type: 'bar',
      data: {
        labels: sorted.map((d) => d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: sorted.map((d) => Number(d.attritionRate.toFixed(2))),
            backgroundColor: sorted.map((d) =>
              d.attritionRate >= 30
                ? '#F43F5E'
                : d.attritionRate >= 22
                ? '#F59E0B'
                : '#4F46E5'
            ),
            borderRadius: 6,
            barThickness: 22,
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
                const item = sorted[ctx.dataIndex];
                return ` ${item.attritionRate.toFixed(2)}% (${item.exits} exits / ${item.total} headcount)`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            title: { display: true, text: 'Attrition Rate (%)', color: '#475569' },
            grid: { color: '#F1F5F9' },
            ticks: { callback: (val) => `${val}%` },
          },
          y: {
            grid: { display: false },
            ticks: { color: '#0F172A', font: { weight: 600 } },
          },
        },
      },
    };
  }, [byDepartment]);

  const exitTypeChartConfig = useMemo<ChartConfiguration>(() => {
    return {
      type: 'doughnut',
      data: {
        labels: ['Voluntary Exits', 'Involuntary Exits'],
        datasets: [
          {
            data: [kpis.voluntaryExits, kpis.involuntaryExits],
            backgroundColor: ['#4F46E5', '#14B8A6'],
            borderColor: '#FFFFFF',
            borderWidth: 3,
          },
        ],
      },
      options: {
        cutout: '64%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { padding: 16, usePointStyle: true, pointStyle: 'rectRounded' },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const val = Number(ctx.raw) || 0;
                const share = kpis.totalExits > 0 ? ((val / kpis.totalExits) * 100).toFixed(2) : '0.00';
                return ` ${ctx.label}: ${val} (${share}% of exits)`;
              },
            },
          },
        },
      },
    };
  }, [kpis.voluntaryExits, kpis.involuntaryExits, kpis.totalExits]);

  const monthlyTrendConfig = useMemo<ChartConfiguration>(() => {
    return {
      type: 'line',
      data: {
        labels: monthlyExits.map((m) => m.label),
        datasets: [
          {
            label: 'Total Exits',
            data: monthlyExits.map((m) => m.total),
            borderColor: '#4F46E5',
            backgroundColor: 'rgba(79, 70, 229, 0.12)',
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointBackgroundColor: '#4F46E5',
          },
          {
            label: 'Voluntary Exits',
            data: monthlyExits.map((m) => m.voluntary),
            borderColor: '#14B8A6',
            backgroundColor: 'transparent',
            borderDash: [4, 4],
            tension: 0.3,
            pointRadius: 3.5,
            pointBackgroundColor: '#14B8A6',
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            position: 'bottom',
            labels: { padding: 14, usePointStyle: true },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${ctx.raw} exits`,
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: 'Exit Month', color: '#475569' },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Employee Exits', color: '#475569' },
            grid: { color: '#F1F5F9' },
            ticks: { precision: 0 },
          },
        },
      },
    };
  }, [monthlyExits]);

  const levelChartConfig = useMemo<ChartConfiguration>(() => {
    return {
      type: 'bar',
      data: {
        labels: byJobLevel.map((l) => l.label),
        datasets: [
          {
            label: 'Overall Attrition Rate (%)',
            data: byJobLevel.map((l) => Number(l.attritionRate.toFixed(2))),
            backgroundColor: '#7C3AED',
            borderRadius: 6,
            barPercentage: 0.55,
          },
          {
            label: 'Voluntary Rate (%)',
            data: byJobLevel.map((l) => Number(l.voluntaryRate.toFixed(2))),
            backgroundColor: '#14B8A6',
            borderRadius: 6,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            position: 'bottom',
            labels: { padding: 14, usePointStyle: true, pointStyle: 'rectRounded' },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const lvl = byJobLevel[ctx.dataIndex];
                const isVol = ctx.datasetIndex === 1;
                const count = isVol ? lvl.voluntaryExits : lvl.exits;
                const rate = isVol ? lvl.voluntaryRate : lvl.attritionRate;
                return ` ${ctx.dataset.label}: ${rate.toFixed(2)}% (${count} / ${lvl.total})`;
              },
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: 'Job Level', color: '#475569' },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Attrition Rate (%)', color: '#475569' },
            grid: { color: '#F1F5F9' },
            ticks: { callback: (v) => `${v}%` },
          },
        },
      },
    };
  }, [byJobLevel]);

  if (kpis.totalHeadcount === 0) {
    return <EmptyFilterState onResetFilters={onResetFilters} />;
  }

  const kpiCards = [
    {
      label: 'Total Headcount',
      value: formatNumber(kpis.totalHeadcount),
      detail: 'Selected workforce population',
      gradient: 'from-indigo-500 to-blue-600',
      textColor: 'text-indigo-700',
    },
    {
      label: 'Total Employee Exits',
      value: formatNumber(kpis.totalExits),
      detail: `${kpis.voluntaryExits} voluntary · ${kpis.involuntaryExits} involuntary`,
      gradient: 'from-rose-500 to-pink-600',
      textColor: 'text-rose-700',
    },
    {
      label: 'Overall Attrition Rate',
      value: formatPercent(kpis.overallAttritionRate),
      detail: `${kpis.totalExits} exits / ${kpis.totalHeadcount} headcount`,
      gradient: 'from-amber-500 to-orange-600',
      textColor: 'text-amber-700',
    },
    {
      label: 'Voluntary Attrition Rate',
      value: formatPercent(kpis.voluntaryAttritionRate),
      detail: `${formatPercent(kpis.voluntaryShareOfExits)} of total exits`,
      gradient: 'from-violet-500 to-purple-600',
      textColor: 'text-violet-700',
    },
    {
      label: 'Avg Tenure of Leavers',
      value: formatTenureYears(kpis.avgTenureLeavers),
      detail: `Across ${formatNumber(kpis.avgTenureLeaversCount)} leavers`,
      gradient: 'from-teal-500 to-emerald-600',
      textColor: 'text-teal-700',
    },
    {
      label: 'High Performer Exits',
      value: formatNumber(kpis.highPerformerExits),
      detail: `${formatPercent(kpis.highPerformerAttritionRate)} of ${kpis.highPerformerTotal} top talent`,
      gradient: 'from-sky-500 to-cyan-600',
      textColor: 'text-sky-700',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Animated Executive Hero & Pulse Stage */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="rounded-2xl border-2 border-[#1E1B4B] bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#EC4899] p-5 text-white shadow-[5px_5px_0px_#1E1B4B]"
      >
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            <div className="inline-block rounded-lg border border-[#1E1B4B] bg-[#FDE047] px-2.5 py-0.5 font-mono-tabular text-[11px] font-extrabold text-[#1E1B4B]">
              {kpis.totalHeadcount.toLocaleString('en-IN')} Employees · {kpis.totalExits} Exits ({formatPercent(kpis.overallAttritionRate)})
            </div>
            <h1 className="font-display text-xl font-extrabold tracking-tight sm:text-2xl [text-wrap:balance]">
              Where Talent Is Leaving &amp; What HR Should Do Next
            </h1>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenSummaryGenerator}
                className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-[#FDE047] px-3.5 py-2 text-xs font-extrabold text-[#1E1B4B] whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Generate Summary</span>
              </button>
              <button
                type="button"
                onClick={onPrintReport}
                className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-white px-3 py-2 text-xs font-bold text-[#1E1B4B] whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>PDF</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('action-plan')}
                className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-[#34D399] px-3.5 py-2 text-xs font-extrabold text-[#1E1B4B] whitespace-nowrap shrink-0"
              >
                <span>Action Plan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <AttritionPulseStage
              analytics={analytics}
              onNavigate={onNavigate}
              onOpenSummaryGenerator={onOpenSummaryGenerator}
            />
          </div>
        </div>
      </motion.section>

      {/* 6 Colorful 3D KPI Cards */}
      <section aria-label="Key workforce attrition metrics">
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
          {kpiCards.map((card, i) => (
            <Tilt3DCard
              key={card.label}
              intensity={10}
              delay={i * 0.04}
              className="h-full rounded-2xl border border-slate-200/90 bg-white p-4"
            >
              <div className="depth-layer-1 flex h-full flex-col justify-between">
                <div>
                  <div className={`h-1.5 w-10 rounded-full bg-gradient-to-r ${card.gradient}`} />
                  <div className="mt-2.5 text-[11px] font-semibold text-slate-500">
                    {card.label}
                  </div>
                  <div className={`mt-1 font-mono-tabular text-2xl font-bold ${card.textColor}`}>
                    {card.value}
                  </div>
                </div>
                <p className="mt-2 text-[11px] leading-snug text-slate-500">{card.detail}</p>
              </div>
            </Tilt3DCard>
          ))}
        </div>
      </section>

      {/* App Tab Bar */}
      <AppTabBar
        layoutGroupId="overview-subtabs"
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={[
          { id: 'story', label: 'Story Cards' },
          { id: 'heatmap', label: 'Attrition Heatmap' },
          { id: 'charts-org', label: 'Org & Exit Split' },
          { id: 'charts-trend', label: 'Trends & Levels' },
        ]}
      />

      {/* Tab Content Viewport */}
      <AnimatePresence mode="wait">
        {activeTab === 'story' && (
          <motion.section
            key="overview-story"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-5 lg:grid-cols-3"
          >
            <Tilt3DCard
              intensity={6}
              className="h-full rounded-2xl bg-gradient-to-b from-[#EEF2FF] to-white p-5"
            >
              <div className="depth-layer-1">
                <span className="inline-block rounded-lg border border-[#1E1B4B] bg-white px-2.5 py-0.5 text-xs font-extrabold text-indigo-700">
                  01 · Context
                </span>
                <p className="mt-2.5 text-sm font-bold leading-snug text-[#1E1B4B]">
                  {story.context.summary}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                  {story.context.bullets.slice(0, 3).map((b, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Tilt3DCard>

            <Tilt3DCard
              intensity={6}
              delay={0.05}
              className="h-full rounded-2xl bg-gradient-to-b from-[#FEF3C7] to-white p-5"
            >
              <div className="depth-layer-1">
                <span className="inline-block rounded-lg border border-[#1E1B4B] bg-white px-2.5 py-0.5 text-xs font-extrabold text-amber-700">
                  02 · Insight
                </span>
                <p className="mt-2.5 text-sm font-bold leading-snug text-[#1E1B4B]">
                  {story.insight.summary}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                  {story.insight.bullets.slice(0, 3).map((b, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Tilt3DCard>

            <Tilt3DCard
              intensity={6}
              delay={0.1}
              className="h-full rounded-2xl bg-gradient-to-b from-[#D1FAE5] to-white p-5"
            >
              <div className="depth-layer-1">
                <span className="inline-block rounded-lg border border-[#1E1B4B] bg-white px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                  03 · Action
                </span>
                <p className="mt-2.5 text-sm font-bold leading-snug text-[#1E1B4B]">
                  {story.action.summary}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                  {story.action.bullets.slice(0, 3).map((b, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Tilt3DCard>
          </motion.section>
        )}

        {activeTab === 'heatmap' && (
          <motion.section
            key="overview-heatmap"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <AttritionHeatmap analytics={analytics} />
          </motion.section>
        )}

        {activeTab === 'charts-org' && (
          <motion.section
            key="overview-charts-org"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <div className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white p-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-base font-extrabold text-[#1E1B4B]">
                  Department Attrition Rate
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('attrition-analysis')}
                  className="text-xs font-bold text-violet-700 hover:underline whitespace-nowrap shrink-0"
                >
                  Details →
                </button>
              </div>
              <div className="mt-4">
                <ChartCanvas
                  config={deptChartConfig}
                  heightClass="h-72"
                  ariaLabel="Horizontal bar chart of attrition rate by department"
                />
              </div>
            </div>

            <div className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white p-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-base font-extrabold text-[#1E1B4B]">
                  Voluntary vs Involuntary Exits
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('exit-analysis')}
                  className="text-xs font-bold text-violet-700 hover:underline whitespace-nowrap shrink-0"
                >
                  Details →
                </button>
              </div>
              <div className="mt-4">
                {kpis.totalExits > 0 ? (
                  <ChartCanvas
                    config={exitTypeChartConfig}
                    heightClass="h-72"
                    ariaLabel="Doughnut chart comparing voluntary and involuntary exits"
                  />
                ) : (
                  <div className="flex h-72 items-center justify-center text-xs text-slate-500">
                    No exits in this filter selection.
                  </div>
                )}
              </div>
            </div>
          </motion.section>
        )}

        {activeTab === 'charts-trend' && (
          <motion.section
            key="overview-charts-trend"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <div className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white p-5">
              <h3 className="font-display text-base font-extrabold text-[#1E1B4B]">
                Monthly Exit Trajectory
              </h3>
              <div className="mt-4">
                {monthlyExits.length > 0 ? (
                  <ChartCanvas
                    config={monthlyTrendConfig}
                    heightClass="h-72"
                    ariaLabel="Line chart of monthly employee exits"
                  />
                ) : (
                  <div className="flex h-72 items-center justify-center text-xs text-slate-500">
                    No dated exit records available.
                  </div>
                )}
              </div>
            </div>

            <div className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white p-5">
              <h3 className="font-display text-base font-extrabold text-[#1E1B4B]">
                Attrition Rate by Job Level
              </h3>
              <div className="mt-4">
                <ChartCanvas
                  config={levelChartConfig}
                  heightClass="h-72"
                  ariaLabel="Vertical bar chart of attrition rate by job level"
                />
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
