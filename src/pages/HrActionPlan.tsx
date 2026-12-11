import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FileText, Printer } from 'lucide-react';
import { AnalyticsSummary } from '../types/hr';
import { formatPercent } from '../utils/formatters';
import { EmptyFilterState } from '../components/EmptyFilterState';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { AppTabBar } from '../components/AppTabBar';

interface HrActionPlanProps {
  analytics: AnalyticsSummary;
  onResetFilters: () => void;
  onExportStoryBrief: () => void;
  onPrintReport: () => void;
}

type ActionTab = 'priorities' | 'kpi-matrix';

export const HrActionPlan: React.FC<HrActionPlanProps> = ({
  analytics,
  onResetFilters,
  onExportStoryBrief,
  onPrintReport,
}) => {
  const [activeTab, setActiveTab] = useState<ActionTab>('priorities');
  const { kpis, actionPlan, byDepartment, numericComparisons } = analytics;

  if (kpis.totalHeadcount === 0) {
    return <EmptyFilterState onResetFilters={onResetFilters} />;
  }

  if (actionPlan.length === 0) {
    return (
      <EmptyFilterState
        title="No exit signals require corrective HR action in this selection"
        description="Zero employee exits match your active filter criteria. Broaden or reset filters to generate data-backed retention priorities."
        onResetFilters={onResetFilters}
      />
    );
  }

  const reliableDepts = byDepartment.filter((d) => !d.smallSample);
  const highestDept = (reliableDepts.length > 0 ? reliableDepts : byDepartment)[0];
  const avgSat = numericComparisons.find((n) => n.metric.startsWith('Job Satisfaction'));

  const kpiFrameworkRows = [
    {
      kpi: 'Voluntary Attrition Rate',
      currentBaseline: `${formatPercent(kpis.voluntaryAttritionRate)} (${kpis.voluntaryExits} / ${kpis.totalHeadcount})`,
      baselineStatus: 'Established in dataset',
      cadence: 'Monthly & Quarterly HRIS tracking',
    },
    {
      kpi: 'Attrition in Highest-Risk Department',
      currentBaseline: highestDept
        ? `${highestDept.label}: ${formatPercent(highestDept.attritionRate)} (${highestDept.exits} / ${highestDept.total})`
        : '—',
      baselineStatus: 'Established in dataset',
      cadence: 'Monthly department review',
    },
    {
      kpi: 'High Performer Retention Rate (Rating 4–5)',
      currentBaseline: `${formatPercent(100 - kpis.highPerformerAttritionRate)} retained (${kpis.highPerformerExits} exits of ${kpis.highPerformerTotal})`,
      baselineStatus: 'Established in dataset',
      cadence: 'Quarterly talent review',
    },
    {
      kpi: 'Employee Job Satisfaction Score (1–5)',
      currentBaseline: avgSat
        ? `Retained ${avgSat.stayersAvg?.toFixed(2) ?? '—'} vs. Leavers ${avgSat.leaversAvg?.toFixed(2) ?? '—'}`
        : '—',
      baselineStatus: 'Established in dataset',
      cadence: 'Bi-annual pulse & exit surveys',
    },
    {
      kpi: 'Internal Promotion & Role Mobility Rate',
      currentBaseline: 'Requires ATS / HRIS internal transfer tracking',
      baselineStatus: 'Future measurement requirement',
      cadence: 'Quarterly internal fill audit',
    },
  ];

  const cardThemes = [
    {
      border: 'border-rose-200',
      bg: 'from-rose-50/70 to-white',
      accentText: 'text-rose-700',
      bar: 'from-rose-500 to-amber-500',
    },
    {
      border: 'border-indigo-200',
      bg: 'from-indigo-50/70 to-white',
      accentText: 'text-indigo-700',
      bar: 'from-indigo-500 to-violet-500',
    },
    {
      border: 'border-teal-200',
      bg: 'from-teal-50/70 to-white',
      accentText: 'text-teal-700',
      bar: 'from-teal-500 to-emerald-500',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact App Hero */}
      <section className="rounded-2xl border-2 border-[#1E1B4B] bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#10B981] px-5 py-4 text-white shadow-[5px_5px_0px_#1E1B4B]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-block rounded-lg border border-[#1E1B4B] bg-[#FDE047] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E1B4B]">
              {kpis.totalExits} Exits · Top 3 Priorities
            </div>
            <h1 className="mt-1.5 font-display text-lg font-extrabold sm:text-xl">
              HR Action Playbook
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onExportStoryBrief}
              className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-white px-3.5 py-2 text-xs font-bold text-[#1E1B4B] whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Export Brief</span>
            </button>
            <button
              type="button"
              onClick={onPrintReport}
              className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-[#34D399] px-3.5 py-2 text-xs font-extrabold text-[#1E1B4B] whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print PDF</span>
            </button>
          </div>
        </div>
      </section>

      {/* App Sub-Tabs */}
      <AppTabBar
        layoutGroupId="action-plan-tabs"
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={[
          { id: 'priorities', label: 'Action Quests' },
          { id: 'kpi-matrix', label: 'KPI Matrix' },
        ]}
      />

      <AnimatePresence mode="wait">
        {activeTab === 'priorities' && (
          <motion.section
            key="action-priorities"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-5 lg:grid-cols-3"
          >
            {actionPlan.map((rec, idx) => {
              const theme = cardThemes[idx % cardThemes.length];
              return (
                <Tilt3DCard
                  key={rec.id}
                  intensity={6}
                  delay={idx * 0.06}
                  className={`flex h-full flex-col justify-between rounded-2xl bg-gradient-to-b ${theme.bg} p-5`}
                >
                  <div className="depth-layer-1 flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={`font-extrabold ${theme.accentText}`}>{rec.priority}</span>
                        <span className="rounded-md border border-[#1E1B4B] bg-white px-2 py-0.5 text-[11px] font-bold text-[#1E1B4B]">
                          {rec.category}
                        </span>
                      </div>

                      <h2 className="mt-2.5 font-display text-base font-extrabold leading-snug text-[#1E1B4B]">
                        {rec.title}
                      </h2>

                      <div className="mt-3 space-y-2.5 border-t border-slate-200/80 pt-3 text-xs leading-snug">
                        <div>
                          <span className="font-extrabold text-[#1E1B4B]">Signal: </span>
                          <span className="text-slate-700">{rec.observedFinding}</span>
                        </div>
                        <div>
                          <span className="font-extrabold text-violet-700">Move: </span>
                          <span className="text-slate-800">{rec.recommendedIntervention}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-[#1E1B4B] bg-white p-3 text-xs">
                      <div className="font-extrabold text-emerald-700">Target KPI</div>
                      <div className="mt-0.5 font-bold text-[#1E1B4B]">{rec.suggestedKpi}</div>
                      <div className="mt-1 font-mono-tabular text-[11px] text-slate-500">
                        {rec.baselineText}
                      </div>
                    </div>
                  </div>
                </Tilt3DCard>
              );
            })}
          </motion.section>
        )}

        {activeTab === 'kpi-matrix' && (
          <motion.section
            key="action-kpi-matrix"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="card-3d-surface rounded-2xl border border-slate-200 bg-white"
          >
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                Retention Success KPI & Baseline Readiness Matrix
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Distinguishes metrics baselined directly from the active CSV versus metrics requiring future HRIS tracking
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="px-6 py-3 font-semibold">Suggested KPI</th>
                    <th className="px-4 py-3 font-semibold">Current Baseline (Filtered Scope)</th>
                    <th className="px-4 py-3 font-semibold">Baseline Readiness</th>
                    <th className="px-6 py-3 font-semibold">Recommended Tracking Cadence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {kpiFrameworkRows.map((row) => (
                    <tr key={row.kpi} className="hover:bg-indigo-50/40">
                      <td className="px-6 py-3 font-semibold text-slate-900">{row.kpi}</td>
                      <td className="px-4 py-3 font-mono-tabular text-slate-700">
                        {row.currentBaseline}
                      </td>
                      <td
                        className={`px-4 py-3 font-semibold ${
                          row.baselineStatus.includes('Future') ? 'text-amber-700' : 'text-teal-700'
                        }`}
                      >
                        {row.baselineStatus}
                      </td>
                      <td className="px-6 py-3 text-slate-600">{row.cadence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
