import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { AnimatePresence, motion } from 'motion/react';
import { AnalyticsSummary } from '../types/hr';
import {
  formatCurrencyLakh,
  formatNumber,
  formatPercent,
  formatTenureYears,
} from '../utils/formatters';
import { ChartCanvas } from '../components/ChartCanvas';
import { EmptyFilterState } from '../components/EmptyFilterState';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { AppTabBar } from '../components/AppTabBar';

interface ExitAnalysisProps {
  analytics: AnalyticsSummary;
  onResetFilters: () => void;
}

type ExitTab = 'reasons-split' | 'monthly' | 'matrices' | 'compensation';

export const ExitAnalysis: React.FC<ExitAnalysisProps> = ({ analytics, onResetFilters }) => {
  const [activeTab, setActiveTab] = useState<ExitTab>('reasons-split');
  const { kpis, exitAnalysis, monthlyExits } = analytics;

  const exitTypeDoughnut = useMemo<ChartConfiguration>(
    () => ({
      type: 'doughnut',
      data: {
        labels: ['Voluntary Exits', 'Involuntary Exits'],
        datasets: [
          {
            data: [exitAnalysis.voluntaryExits, exitAnalysis.involuntaryExits],
            backgroundColor: ['#4F46E5', '#F59E0B'],
            borderColor: '#FFFFFF',
            borderWidth: 3,
          },
        ],
      },
      options: {
        cutout: '64%',
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const count = Number(ctx.raw) || 0;
                const share =
                  exitAnalysis.totalExits > 0
                    ? ((count / exitAnalysis.totalExits) * 100).toFixed(2)
                    : '0.00';
                return ` ${ctx.label}: ${count} (${share}%)`;
              },
            },
          },
        },
      },
    }),
    [exitAnalysis]
  );

  const reasonsBarConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: exitAnalysis.reasons.map((r) => r.reason),
        datasets: [
          {
            label: 'Voluntary',
            data: exitAnalysis.reasons.map((r) => r.voluntary),
            backgroundColor: '#7C3AED',
            borderRadius: 4,
          },
          {
            label: 'Involuntary',
            data: exitAnalysis.reasons.map((r) => r.involuntary),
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
                const r = exitAnalysis.reasons[idx];
                return `Total: ${r.count} (${r.shareOfExits.toFixed(2)}% of exits) · Avg Tenure: ${
                  r.avgTenure !== null ? `${r.avgTenure.toFixed(2)} yrs` : '—'
                }`;
              },
            },
          },
        },
        scales: {
          x: {
            stacked: true,
            beginAtZero: true,
            title: { display: true, text: 'Number of Exits' },
            grid: { color: '#F1F5F9' },
            ticks: { precision: 0 },
          },
          y: { stacked: true, grid: { display: false } },
        },
      },
    }),
    [exitAnalysis.reasons]
  );

  const monthlyStackedConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: monthlyExits.map((m) => m.label),
        datasets: [
          {
            label: 'Voluntary Exits',
            data: monthlyExits.map((m) => m.voluntary),
            backgroundColor: '#4F46E5',
            borderRadius: 4,
          },
          {
            label: 'Involuntary Exits',
            data: monthlyExits.map((m) => m.involuntary),
            backgroundColor: '#F59E0B',
            borderRadius: 4,
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true } },
        },
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: {
            stacked: true,
            beginAtZero: true,
            title: { display: true, text: 'Monthly Exits' },
            grid: { color: '#F1F5F9' },
            ticks: { precision: 0 },
          },
        },
      },
    }),
    [monthlyExits]
  );

  if (kpis.totalHeadcount === 0) {
    return <EmptyFilterState onResetFilters={onResetFilters} />;
  }

  if (exitAnalysis.totalExits === 0) {
    return (
      <EmptyFilterState
        title="No exited employees match the active filter criteria"
        description="Adjust Exit Type Scope or Exit Date range filters to examine exit reasons, monthly trends, and compensation at exit."
        onResetFilters={onResetFilters}
      />
    );
  }

  const allReasonsList = exitAnalysis.reasons.map((r) => r.reason);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tilt3DCard
          intensity={9}
          className="rounded-2xl border border-indigo-200 bg-white p-4"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-indigo-700">Total Exits in Scope</div>
            <div className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
              {formatNumber(exitAnalysis.totalExits)}
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              {exitAnalysis.voluntaryExits} vol · {exitAnalysis.involuntaryExits} invol
            </div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard
          intensity={9}
          delay={0.05}
          className="rounded-2xl border border-violet-200 bg-white p-4"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-violet-700">Voluntary Exit Share</div>
            <div className="mt-1 font-mono-tabular text-2xl font-bold text-violet-700">
              {formatPercent(exitAnalysis.voluntaryShare)}
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              Involuntary: {formatPercent(exitAnalysis.involuntaryShare)}
            </div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard
          intensity={9}
          delay={0.1}
          className="rounded-2xl border border-teal-200 bg-white p-4"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-teal-700">Average Tenure at Exit</div>
            <div className="mt-1 font-mono-tabular text-2xl font-bold text-teal-700">
              {formatTenureYears(exitAnalysis.avgTenureAtExit)}
            </div>
            <div className="text-xs text-slate-500">Across recorded exits</div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard
          intensity={9}
          delay={0.15}
          className="rounded-2xl border border-amber-200 bg-white p-4"
        >
          <div className="depth-layer-1">
            <div className="text-xs font-semibold text-amber-700">Avg CTC (Leavers vs. Stayers)</div>
            <div className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
              {formatCurrencyLakh(exitAnalysis.avgCtcLeavers)}
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              Stayers: {formatCurrencyLakh(exitAnalysis.avgCtcStayers)}
            </div>
          </div>
        </Tilt3DCard>
      </div>

      {/* App Sub-Tabs */}
      <AppTabBar
        layoutGroupId="exit-analysis-tabs"
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={[
          { id: 'reasons-split', label: 'Reasons & Split' },
          { id: 'monthly', label: 'Monthly Exits' },
          { id: 'matrices', label: 'Cohort Matrices' },
          { id: 'compensation', label: 'Pay at Exit' },
        ]}
      />

      <AnimatePresence mode="wait">
        {activeTab === 'reasons-split' && (
          <motion.section
            key="exit-reasons-split"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-3"
          >
            <div className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white p-5">
              <h2 className="font-display text-base font-extrabold text-[#1E1B4B]">Exit Split</h2>
              <div className="mt-4">
                <ChartCanvas
                  config={exitTypeDoughnut}
                  heightClass="h-72"
                  ariaLabel="Doughnut chart of exit types"
                />
              </div>
            </div>

            <div className="card-3d-surface rounded-2xl border-2 border-[#1E1B4B] bg-white p-5 lg:col-span-2">
              <h2 className="font-display text-base font-extrabold text-[#1E1B4B]">
                Exit Reasons
              </h2>
              <div className="mt-4">
                <ChartCanvas
                  config={reasonsBarConfig}
                  heightClass="h-72"
                  ariaLabel="Horizontal bar chart of exit reasons"
                />
              </div>
            </div>
          </motion.section>
        )}

        {activeTab === 'monthly' && (
          <motion.section
            key="exit-monthly"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="card-3d-surface rounded-2xl border border-slate-200 bg-white p-6"
          >
            <h2 className="font-display text-base font-bold text-slate-900">
              Monthly Exit Volume by Exit Type
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Monthly voluntary and involuntary exits based on Exit_Date
            </p>
            <div className="mt-5">
              <ChartCanvas
                config={monthlyStackedConfig}
                heightClass="h-80"
                ariaLabel="Stacked monthly bar chart of voluntary and involuntary exits"
              />
            </div>
          </motion.section>
        )}

        {activeTab === 'matrices' && (
          <motion.section
            key="exit-matrices"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Exit Reasons by Department
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-6 py-3 font-semibold">Department</th>
                      <th className="px-3 py-3 text-right font-semibold">Total Exits</th>
                      {allReasonsList.map((reason) => (
                        <th key={reason} className="px-3 py-3 text-right font-semibold">
                          {reason}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {exitAnalysis.reasonsByDepartment.map((row) => (
                      <tr key={row.department} className="hover:bg-indigo-50/40">
                        <td className="px-6 py-3 font-semibold text-slate-900">{row.department}</td>
                        <td className="px-3 py-3 text-right font-mono-tabular font-bold text-indigo-700">
                          {row.totalExits}
                        </td>
                        {allReasonsList.map((reason) => (
                          <td
                            key={reason}
                            className={`px-3 py-3 text-right font-mono-tabular ${
                              row.counts[reason] ? 'font-semibold text-slate-800' : 'text-slate-300'
                            }`}
                          >
                            {row.counts[reason] ?? 0}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card-3d-surface rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Exit Reasons by Job Level
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-6 py-3 font-semibold">Job Level</th>
                      <th className="px-3 py-3 text-right font-semibold">Exits</th>
                      {allReasonsList.map((reason) => (
                        <th key={reason} className="px-3 py-3 text-right font-semibold">
                          {reason}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {exitAnalysis.reasonsByJobLevel.map((row) => (
                      <tr key={row.jobLevel} className="hover:bg-indigo-50/40">
                        <td className="px-6 py-3 font-semibold text-slate-900 whitespace-nowrap">
                          {row.jobLevel}
                        </td>
                        <td className="px-3 py-3 text-right font-mono-tabular font-bold text-indigo-700">
                          {row.totalExits}
                        </td>
                        {allReasonsList.map((reason) => (
                          <td
                            key={reason}
                            className={`px-3 py-3 text-right font-mono-tabular ${
                              row.counts[reason] ? 'font-semibold text-slate-800' : 'text-slate-300'
                            }`}
                          >
                            {row.counts[reason] ?? 0}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.section>
        )}

        {activeTab === 'compensation' && (
          <motion.section
            key="exit-compensation"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="card-3d-surface rounded-2xl border border-slate-200 bg-white"
          >
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                Compensation Patterns Among Leavers vs. Stayers
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Average Annual CTC (₹ Lakh) controlled by Job Level with sample sizes
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="px-6 py-3 font-semibold">Job Level</th>
                    <th className="px-4 py-3 text-right font-semibold">Stayers CTC (n)</th>
                    <th className="px-4 py-3 text-right font-semibold">Leavers CTC (n)</th>
                    <th className="px-6 py-3 text-right font-semibold">Gap (L − S)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exitAnalysis.compensationByLevel.map((row) => (
                    <tr key={row.jobLevel} className="hover:bg-indigo-50/40">
                      <td className="px-6 py-3 font-semibold text-slate-900">{row.jobLevel}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular text-slate-700">
                        {formatCurrencyLakh(row.stayersAvgCtc)}{' '}
                        <span className="text-slate-400">(n={row.stayersCount})</span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-slate-900">
                        {formatCurrencyLakh(row.leaversAvgCtc)}{' '}
                        <span className="text-slate-400 font-normal">(n={row.leaversCount})</span>
                      </td>
                      <td
                        className={`px-6 py-3 text-right font-mono-tabular ${
                          row.gap !== null && row.gap < -0.2
                            ? 'font-bold text-rose-600'
                            : 'text-slate-700'
                        }`}
                      >
                        {row.gap !== null
                          ? `${row.gap >= 0 ? '+' : ''}₹${row.gap.toFixed(2)} L`
                          : '—'}
                      </td>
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
