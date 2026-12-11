import React from 'react';
import { AnalyticsSummary, DatasetMeta, FilterState } from '../types/hr';
import { describeActiveFilters } from '../utils/exportUtils';
import { formatNumber, formatPercent, formatTenureYears } from '../utils/formatters';

interface PrintSummaryViewProps {
  analytics: AnalyticsSummary;
  filters: FilterState;
  meta: DatasetMeta;
}

export const PrintSummaryView: React.FC<PrintSummaryViewProps> = ({
  analytics,
  filters,
  meta,
}) => {
  const { kpis, story, byDepartment, exitAnalysis, actionPlan } = analytics;

  return (
    <div className="hidden print-only bg-white p-2 text-slate-900">
      <div className="border-b-2 border-[#0B1F3A] pb-3">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="font-display text-xl font-bold text-[#0B1F3A]">
              AttritionLens — Executive Attrition Summary
            </div>
            <div className="text-xs text-slate-600">
              Dataset: {meta.fileName} · Reporting Period: {meta.reportingPeriodLabel}
            </div>
          </div>
          <div className="text-right text-xs text-slate-500">
            Generated: {new Date().toLocaleDateString('en-IN')}
          </div>
        </div>
        <div className="mt-1.5 text-xs text-slate-700">
          <span className="font-semibold">Active Scope: </span>
          {describeActiveFilters(filters)}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[11px] text-slate-500">Total Headcount</div>
          <div className="font-mono-tabular text-lg font-bold">{formatNumber(kpis.totalHeadcount)}</div>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[11px] text-slate-500">Total Exits (Vol / Invol)</div>
          <div className="font-mono-tabular text-lg font-bold">
            {formatNumber(kpis.totalExits)} ({kpis.voluntaryExits} / {kpis.involuntaryExits})
          </div>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[11px] text-slate-500">Overall / Voluntary Rate</div>
          <div className="font-mono-tabular text-lg font-bold">
            {formatPercent(kpis.overallAttritionRate)} / {formatPercent(kpis.voluntaryAttritionRate)}
          </div>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[11px] text-slate-500">Avg Tenure of Leavers</div>
          <div className="font-mono-tabular text-lg font-bold">
            {formatTenureYears(kpis.avgTenureLeavers)}
          </div>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[11px] text-slate-500">High Performer Exits (4–5)</div>
          <div className="font-mono-tabular text-lg font-bold">
            {kpis.highPerformerExits} / {kpis.highPerformerTotal} ({formatPercent(kpis.highPerformerAttritionRate)})
          </div>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[11px] text-slate-500">Top Recorded Exit Reason</div>
          <div className="text-sm font-bold">
            {exitAnalysis.reasons[0]
              ? `${exitAnalysis.reasons[0].reason} (${exitAnalysis.reasons[0].count})`
              : '—'}
          </div>
        </div>
      </div>

      {/* Story Briefing */}
      <div className="mt-5 rounded-lg border border-slate-300 p-4 print-break-inside-avoid">
        <div className="font-display text-sm font-bold text-[#0B1F3A]">{story.headline}</div>
        <p className="mt-1 text-xs leading-relaxed text-slate-700">{story.executiveSummary}</p>

        <div className="mt-3 grid grid-cols-3 gap-4 border-t border-slate-200 pt-3 text-[11px]">
          <div>
            <div className="font-bold text-slate-800">1. CONTEXT</div>
            <ul className="mt-1 space-y-1 text-slate-600">
              {story.context.bullets.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-bold text-amber-800">2. INSIGHT</div>
            <ul className="mt-1 space-y-1 text-slate-600">
              {story.insight.bullets.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-bold text-teal-800">3. ACTION</div>
            <ul className="mt-1 space-y-1 text-slate-600">
              {story.action.bullets.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Department Snapshot */}
      <div className="mt-4 print-break-inside-avoid">
        <div className="font-display text-xs font-bold text-slate-800 mb-1.5">
          Department Attrition Summary
        </div>
        <table className="w-full border-collapse border border-slate-300 text-[11px]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1 text-left">Department</th>
              <th className="border border-slate-300 px-2 py-1 text-right">Headcount</th>
              <th className="border border-slate-300 px-2 py-1 text-right">Exits</th>
              <th className="border border-slate-300 px-2 py-1 text-right">Attrition Rate</th>
              <th className="border border-slate-300 px-2 py-1 text-right">Voluntary Rate</th>
            </tr>
          </thead>
          <tbody>
            {byDepartment.map((d) => (
              <tr key={d.label}>
                <td className="border border-slate-300 px-2 py-1">{d.label}</td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono-tabular">
                  {d.total}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono-tabular">
                  {d.exits}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono-tabular">
                  {formatPercent(d.attritionRate)}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono-tabular">
                  {formatPercent(d.voluntaryRate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Top 3 Action Plan */}
      <div className="mt-4 space-y-2 print-break-inside-avoid">
        <div className="font-display text-xs font-bold text-[#0B1F3A]">
          Prioritised HR Action Plan
        </div>
        {actionPlan.map((act) => (
          <div key={act.id} className="rounded border border-slate-300 p-2.5 text-[11px]">
            <div className="font-bold">
              {act.priority}: {act.title}
            </div>
            <div className="mt-0.5 text-slate-700">
              <span className="font-semibold">Finding: </span>
              {act.observedFinding}
            </div>
            <div className="mt-0.5 text-slate-700">
              <span className="font-semibold">Intervention: </span>
              {act.recommendedIntervention}
            </div>
            <div className="mt-0.5 text-teal-800">
              <span className="font-semibold">KPI: </span>
              {act.suggestedKpi} ({act.baselineText})
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
