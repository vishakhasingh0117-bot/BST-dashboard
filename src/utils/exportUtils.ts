import { AnalyticsSummary, DatasetMeta, EmployeeRecord, FilterState } from '../types/hr';
import { serializeRecordsToCsv } from './csvParser';

function triggerBlobDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadFilteredCsv(records: EmployeeRecord[], label = 'filtered') {
  const csv = serializeRecordsToCsv(records);
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(csv, `AttritionLens_${label}_${dateStamp}.csv`, 'text/csv;charset=utf-8;');
}

export function describeActiveFilters(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') parts.push(`Job Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') parts.push(`Location: ${filters.location}`);
  if (filters.workMode !== 'All') parts.push(`Work Mode: ${filters.workMode}`);
  if (filters.attritionType !== 'All') parts.push(`Exit Type: ${filters.attritionType}`);
  if (filters.exitDateStart || filters.exitDateEnd) {
    parts.push(`Exit Date: ${filters.exitDateStart || 'Start'} to ${filters.exitDateEnd || 'End'}`);
  }
  return parts.length > 0 ? parts.join(' | ') : 'All Workforce Records (No Filters Applied)';
}

export function downloadContextInsightActionBrief(
  analytics: AnalyticsSummary,
  filters: FilterState,
  meta: DatasetMeta
) {
  const { kpis, story, actionPlan } = analytics;
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filterDesc = describeActiveFilters(filters);

  const lines: string[] = [
    '====================================================================',
    'ATTRITIONLENS — HR ATTRITION STORY BRIEFING',
    '====================================================================',
    `Dataset: ${meta.fileName} (${meta.recordCount.toLocaleString('en-IN')} total records)`,
    `Reporting Period: ${meta.reportingPeriodLabel}`,
    `Active Scope: ${filterDesc}`,
    `Exported On: ${new Date().toLocaleString('en-IN')}`,
    '',
    `HEADLINE: ${story.headline}`,
    '',
    story.executiveSummary,
    '',
    '--------------------------------------------------------------------',
    'KEY WORKFORCE METRICS',
    '--------------------------------------------------------------------',
    `Total Headcount (Selected Population): ${kpis.totalHeadcount.toLocaleString('en-IN')}`,
    `Total Employee Exits: ${kpis.totalExits.toLocaleString('en-IN')} (${kpis.voluntaryExits} Voluntary / ${kpis.involuntaryExits} Involuntary)`,
    `Overall Attrition Rate: ${kpis.overallAttritionRate.toFixed(2)}%`,
    `Voluntary Attrition Rate: ${kpis.voluntaryAttritionRate.toFixed(2)}%`,
    `Average Tenure of Leavers: ${kpis.avgTenureLeavers !== null ? `${kpis.avgTenureLeavers.toFixed(2)} years` : 'N/A'}`,
    `High Performer Exits (Rating 4-5): ${kpis.highPerformerExits} of ${kpis.highPerformerTotal} (${kpis.highPerformerAttritionRate.toFixed(2)}%)`,
    '',
    '--------------------------------------------------------------------',
    '1. CONTEXT — WHAT IS HAPPENING?',
    '--------------------------------------------------------------------',
    story.context.summary,
    ...story.context.bullets.map((b) => `  - ${b}`),
    '',
    '--------------------------------------------------------------------',
    '2. INSIGHT — WHAT STANDS OUT?',
    '--------------------------------------------------------------------',
    story.insight.summary,
    ...story.insight.bullets.map((b) => `  - ${b}`),
    '',
    '--------------------------------------------------------------------',
    '3. ACTION — WHAT SHOULD HR DO NEXT?',
    '--------------------------------------------------------------------',
    story.action.summary,
    '',
    ...actionPlan.flatMap((act) => [
      `[${act.priority}] ${act.title} (${act.category})`,
      `  Observed Data Finding: ${act.observedFinding}`,
      `  Why It Matters to HR: ${act.whyItMatters}`,
      `  Recommended Intervention: ${act.recommendedIntervention}`,
      `  Suggested Success KPI: ${act.suggestedKpi}`,
      `  Measurement & Baseline: ${act.measurementPlan}`,
      '',
    ]),
  ];

  triggerBlobDownload(
    lines.join('\n'),
    `AttritionLens_Story_Brief_${dateStamp}.txt`,
    'text/plain;charset=utf-8;'
  );
}

export function triggerPrintExecutiveSummary() {
  window.print();
}
