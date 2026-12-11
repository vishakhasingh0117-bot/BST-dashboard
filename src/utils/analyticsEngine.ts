import {
  ActionRecommendation,
  AnalyticsSummary,
  CategoryStat,
  EmployeeRecord,
  ExitAnalysisSummary,
  FilterState,
  HighPerformerSummary,
  MonthlyExitPoint,
  NumericComparison,
  StoryNarrative,
} from '../types/hr';

function avg(nums: (number | null)[]): { mean: number | null; count: number } {
  const valid = nums.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return { mean: null, count: 0 };
  const sum = valid.reduce((acc, v) => acc + v, 0);
  return { mean: sum / valid.length, count: valid.length };
}

function pct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return (numerator / denominator) * 100;
}

const JOB_LEVEL_ORDER: Record<string, number> = {
  'L1 Entry': 1,
  'L2 Executive': 2,
  'L3 Manager': 3,
  'L4 Senior Manager': 4,
};

function compareJobLevels(a: string, b: string): number {
  const rankA = JOB_LEVEL_ORDER[a] ?? 99;
  const rankB = JOB_LEVEL_ORDER[b] ?? 99;
  if (rankA !== rankB) return rankA - rankB;
  return a.localeCompare(b);
}

function buildCategoryStats(
  population: EmployeeRecord[],
  isScopedExit: (r: EmployeeRecord) => boolean,
  getKey: (r: EmployeeRecord) => string,
  orderedKeys?: string[]
): CategoryStat[] {
  const groups = new Map<string, EmployeeRecord[]>();
  for (const r of population) {
    const key = getKey(r);
    const list = groups.get(key);
    if (list) list.push(r);
    else groups.set(key, [r]);
  }

  const keys = orderedKeys
    ? orderedKeys.filter((k) => groups.has(k)).concat(Array.from(groups.keys()).filter((k) => !orderedKeys.includes(k)))
    : Array.from(groups.keys());

  const stats: CategoryStat[] = keys.map((label) => {
    const rows = groups.get(label) ?? [];
    const exits = rows.filter(isScopedExit);
    const voluntaryExits = exits.filter((r) => r.Exit_Type === 'Voluntary');
    const involuntaryExits = exits.filter((r) => r.Exit_Type === 'Involuntary');
    const leaverTenures = avg(exits.map((r) => r.Tenure_Years));
    const allCtc = avg(rows.map((r) => r.Annual_CTC_Lakh));

    return {
      label,
      total: rows.length,
      exits: exits.length,
      voluntaryExits: voluntaryExits.length,
      involuntaryExits: involuntaryExits.length,
      attritionRate: pct(exits.length, rows.length),
      voluntaryRate: pct(voluntaryExits.length, rows.length),
      avgTenureLeavers: leaverTenures.mean,
      avgCtcAll: allCtc.mean,
      smallSample: rows.length < 20,
    };
  });

  return stats;
}

function getTenureBand(tenure: number | null): string {
  if (tenure === null) return 'Unknown';
  if (tenure < 1) return '< 1 Year';
  if (tenure < 2) return '1–2 Years';
  if (tenure < 5) return '2–5 Years';
  return '5+ Years';
}

function getCtcBand(ctc: number | null): string {
  if (ctc === null) return 'Unknown';
  if (ctc < 5) return '< ₹5 L';
  if (ctc < 10) return '₹5–10 L';
  if (ctc < 18) return '₹10–18 L';
  return '₹18+ L';
}

function getPromotionGapBand(years: number | null): string {
  if (years === null) return 'Unknown';
  if (years < 1) return '< 1 Year';
  if (years < 2) return '1–2 Years';
  if (years < 4) return '2–4 Years';
  return '4+ Years';
}

function getTrainingBand(hours: number | null): string {
  if (hours === null) return 'Unknown';
  if (hours < 20) return '< 20 hrs';
  if (hours < 40) return '20–39 hrs';
  return '40+ hrs';
}

function getCommuteBand(mins: number | null): string {
  if (mins === null) return 'Unknown';
  if (mins === 0) return '0 min (Remote)';
  if (mins <= 25) return '1–25 min';
  if (mins <= 45) return '26–45 min';
  return '46+ min';
}

function buildMonthlyTrend(exits: EmployeeRecord[]): MonthlyExitPoint[] {
  const monthMap = new Map<string, { total: number; voluntary: number; involuntary: number }>();

  for (const r of exits) {
    if (!r.Exit_Date || r.Exit_Date.length < 7) continue;
    const monthKey = r.Exit_Date.slice(0, 7);
    const entry = monthMap.get(monthKey) ?? { total: 0, voluntary: 0, involuntary: 0 };
    entry.total++;
    if (r.Exit_Type === 'Voluntary') entry.voluntary++;
    else if (r.Exit_Type === 'Involuntary') entry.involuntary++;
    monthMap.set(monthKey, entry);
  }

  const keys = Array.from(monthMap.keys()).sort();
  return keys.map((monthKey) => {
    const [y, m] = monthKey.split('-').map(Number);
    const d = new Date(y, m - 1, 1);
    const label = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
    const data = monthMap.get(monthKey)!;
    return {
      monthKey,
      label,
      total: data.total,
      voluntary: data.voluntary,
      involuntary: data.involuntary,
    };
  });
}

function buildNumericComparisons(
  stayers: EmployeeRecord[],
  leavers: EmployeeRecord[]
): NumericComparison[] {
  const specs: {
    metric: string;
    unit: string;
    extract: (r: EmployeeRecord) => number | null;
    describe: (sAvg: number | null, lAvg: number | null) => string;
  }[] = [
    {
      metric: 'Job Satisfaction (1–5)',
      unit: '/ 5',
      extract: (r) => r.Job_Satisfaction,
      describe: (s, l) =>
        s !== null && l !== null
          ? l < s - 0.15
            ? 'Leavers recorded a lower average satisfaction score than retained peers.'
            : l > s + 0.15
            ? 'Leavers recorded a slightly higher satisfaction score than retained peers.'
            : 'Average satisfaction scores are closely aligned across retained and exited groups.'
          : 'Insufficient records for comparison.',
    },
    {
      metric: 'Work-Life Balance (1–5)',
      unit: '/ 5',
      extract: (r) => r.Work_Life_Balance,
      describe: (s, l) =>
        s !== null && l !== null
          ? l < s - 0.15
            ? 'Lower work-life balance ratings are observed among employees who exited.'
            : 'Work-life balance averages show modest difference between groups.'
          : 'Insufficient records for comparison.',
    },
    {
      metric: 'Manager Rating (1–5)',
      unit: '/ 5',
      extract: (r) => r.Manager_Rating,
      describe: (s, l) =>
        s !== null && l !== null
          ? l < s - 0.15
            ? 'Lower average manager ratings appear among exited employees in this selection.'
            : 'Manager rating averages are broadly comparable across both groups.'
          : 'Insufficient records for comparison.',
    },
    {
      metric: 'Annual CTC',
      unit: '₹ Lakh',
      extract: (r) => r.Annual_CTC_Lakh,
      describe: (s, l) =>
        s !== null && l !== null
          ? l < s - 0.5
            ? 'Exited employees had a lower average compensation package in this cohort.'
            : l > s + 0.5
            ? 'Exited employees held a higher average CTC than retained peers.'
            : 'Average compensation is comparable across leavers and retained employees.'
          : 'Insufficient records for comparison.',
    },
    {
      metric: 'Tenure',
      unit: 'Years',
      extract: (r) => r.Tenure_Years,
      describe: (s, l) =>
        s !== null && l !== null
          ? l < s - 0.3
            ? 'Exits occur earlier in tenure on average compared with retained employees.'
            : 'Tenure profiles are similar across exited and retained employees.'
          : 'Insufficient records for comparison.',
    },
    {
      metric: 'Years Since Promotion',
      unit: 'Years',
      extract: (r) => r.Years_Since_Promotion,
      describe: (s, l) =>
        s !== null && l !== null
          ? l > s + 0.2
            ? 'Longer intervals since last promotion are observed among leavers.'
            : l < s - 0.2
            ? 'Leavers show shorter promotion intervals, reflecting earlier-tenure exits.'
            : 'Promotion intervals are broadly similar between groups.'
          : 'Insufficient records for comparison.',
    },
    {
      metric: 'Training Hours',
      unit: 'Hours',
      extract: (r) => r.Training_Hours,
      describe: (s, l) =>
        s !== null && l !== null
          ? Math.abs(l - s) > 3
            ? l < s
              ? 'Exited employees logged fewer training hours on average.'
              : 'Exited employees logged more training hours on average.'
            : 'Training hours show minimal divergence between retained and exited groups.'
          : 'Insufficient records for comparison.',
    },
    {
      metric: 'One-Way Commute',
      unit: 'Minutes',
      extract: (r) => r.Commute_Minutes,
      describe: (s, l) =>
        s !== null && l !== null
          ? l > s + 3
            ? 'Slightly longer average commute times are observed among leavers.'
            : 'Average commute durations are closely matched across both groups.'
          : 'Insufficient records for comparison.',
    },
  ];

  return specs.map((spec) => {
    const s = avg(stayers.map(spec.extract));
    const l = avg(leavers.map(spec.extract));
    const diff = s.mean !== null && l.mean !== null ? l.mean - s.mean : null;
    return {
      metric: spec.metric,
      unit: spec.unit,
      stayersAvg: s.mean,
      stayersCount: s.count,
      leaversAvg: l.mean,
      leaversCount: l.count,
      difference: diff,
      observation: spec.describe(s.mean, l.mean),
    };
  });
}

function buildHighPerformerSummary(
  population: EmployeeRecord[],
  isScopedExit: (r: EmployeeRecord) => boolean
): HighPerformerSummary {
  const hp = population.filter((r) => r.Performance_Rating !== null && r.Performance_Rating >= 4);
  const std = population.filter((r) => r.Performance_Rating !== null && r.Performance_Rating < 4);

  const hpExits = hp.filter(isScopedExit);
  const hpStayers = hp.filter((r) => !isScopedExit(r));
  const hpVolExits = hpExits.filter((r) => r.Exit_Type === 'Voluntary');
  const hpInvolExits = hpExits.filter((r) => r.Exit_Type === 'Involuntary');
  const stdExits = std.filter(isScopedExit);

  const byDepartment = buildCategoryStats(hp, isScopedExit, (r) => r.Department).sort(
    (a, b) => b.attritionRate - a.attritionRate
  );
  const byJobLevel = buildCategoryStats(hp, isScopedExit, (r) => r.Job_Level).sort((a, b) =>
    compareJobLevels(a.label, b.label)
  );

  const reasonMap = new Map<string, { count: number; voluntary: number; involuntary: number }>();
  for (const r of hpExits) {
    const reason = r.Exit_Reason || 'Unspecified';
    const cur = reasonMap.get(reason) ?? { count: 0, voluntary: 0, involuntary: 0 };
    cur.count++;
    if (r.Exit_Type === 'Voluntary') cur.voluntary++;
    else if (r.Exit_Type === 'Involuntary') cur.involuntary++;
    reasonMap.set(reason, cur);
  }

  const exitReasons = Array.from(reasonMap.entries())
    .map(([reason, vals]) => ({
      reason,
      count: vals.count,
      voluntary: vals.voluntary,
      involuntary: vals.involuntary,
      share: pct(vals.count, hpExits.length),
    }))
    .sort((a, b) => b.count - a.count);

  const satStayers = avg(hpStayers.map((r) => r.Job_Satisfaction));
  const satLeavers = avg(hpExits.map((r) => r.Job_Satisfaction));
  const wlbStayers = avg(hpStayers.map((r) => r.Work_Life_Balance));
  const wlbLeavers = avg(hpExits.map((r) => r.Work_Life_Balance));
  const mgrStayers = avg(hpStayers.map((r) => r.Manager_Rating));
  const mgrLeavers = avg(hpExits.map((r) => r.Manager_Rating));
  const ctcStayers = avg(hpStayers.map((r) => r.Annual_CTC_Lakh));
  const ctcLeavers = avg(hpExits.map((r) => r.Annual_CTC_Lakh));

  return {
    total: hp.length,
    exits: hpExits.length,
    voluntaryExits: hpVolExits.length,
    involuntaryExits: hpInvolExits.length,
    attritionRate: pct(hpExits.length, hp.length),
    voluntaryRate: pct(hpVolExits.length, hp.length),
    standardPerformerTotal: std.length,
    standardPerformerExits: stdExits.length,
    standardPerformerRate: pct(stdExits.length, std.length),
    byDepartment,
    byJobLevel,
    exitReasons,
    stayersVsLeavers: [
      {
        metric: 'Job Satisfaction (1–5)',
        hpStayersAvg: satStayers.mean,
        hpStayersCount: satStayers.count,
        hpLeaversAvg: satLeavers.mean,
        hpLeaversCount: satLeavers.count,
      },
      {
        metric: 'Work-Life Balance (1–5)',
        hpStayersAvg: wlbStayers.mean,
        hpStayersCount: wlbStayers.count,
        hpLeaversAvg: wlbLeavers.mean,
        hpLeaversCount: wlbLeavers.count,
      },
      {
        metric: 'Manager Rating (1–5)',
        hpStayersAvg: mgrStayers.mean,
        hpStayersCount: mgrStayers.count,
        hpLeaversAvg: mgrLeavers.mean,
        hpLeaversCount: mgrLeavers.count,
      },
      {
        metric: 'Annual CTC (₹ Lakh)',
        hpStayersAvg: ctcStayers.mean,
        hpStayersCount: ctcStayers.count,
        hpLeaversAvg: ctcLeavers.mean,
        hpLeaversCount: ctcLeavers.count,
      },
    ],
  };
}

function buildExitAnalysis(
  population: EmployeeRecord[],
  exits: EmployeeRecord[],
  stayers: EmployeeRecord[]
): ExitAnalysisSummary {
  const voluntary = exits.filter((r) => r.Exit_Type === 'Voluntary');
  const involuntary = exits.filter((r) => r.Exit_Type === 'Involuntary');
  const tenureExit = avg(exits.map((r) => r.Tenure_Years));
  const ctcLeavers = avg(exits.map((r) => r.Annual_CTC_Lakh));
  const ctcStayers = avg(stayers.map((r) => r.Annual_CTC_Lakh));

  const reasonMap = new Map<
    string,
    { count: number; voluntary: number; involuntary: number; tenures: (number | null)[] }
  >();
  for (const r of exits) {
    const reason = r.Exit_Reason || 'Unspecified';
    const cur = reasonMap.get(reason) ?? { count: 0, voluntary: 0, involuntary: 0, tenures: [] };
    cur.count++;
    if (r.Exit_Type === 'Voluntary') cur.voluntary++;
    else if (r.Exit_Type === 'Involuntary') cur.involuntary++;
    cur.tenures.push(r.Tenure_Years);
    reasonMap.set(reason, cur);
  }

  const reasons = Array.from(reasonMap.entries())
    .map(([reason, vals]) => ({
      reason,
      count: vals.count,
      voluntary: vals.voluntary,
      involuntary: vals.involuntary,
      shareOfExits: pct(vals.count, exits.length),
      avgTenure: avg(vals.tenures).mean,
    }))
    .sort((a, b) => b.count - a.count);

  const deptReasonMap = new Map<string, { total: number; counts: Record<string, number> }>();
  const levelReasonMap = new Map<string, { total: number; counts: Record<string, number> }>();

  for (const r of exits) {
    const reason = r.Exit_Reason || 'Unspecified';
    const dEntry = deptReasonMap.get(r.Department) ?? { total: 0, counts: {} };
    dEntry.total++;
    dEntry.counts[reason] = (dEntry.counts[reason] ?? 0) + 1;
    deptReasonMap.set(r.Department, dEntry);

    const lEntry = levelReasonMap.get(r.Job_Level) ?? { total: 0, counts: {} };
    lEntry.total++;
    lEntry.counts[reason] = (lEntry.counts[reason] ?? 0) + 1;
    levelReasonMap.set(r.Job_Level, lEntry);
  }

  const reasonsByDepartment = Array.from(deptReasonMap.entries())
    .map(([department, v]) => ({ department, totalExits: v.total, counts: v.counts }))
    .sort((a, b) => b.totalExits - a.totalExits);

  const reasonsByJobLevel = Array.from(levelReasonMap.entries())
    .map(([jobLevel, v]) => ({ jobLevel, totalExits: v.total, counts: v.counts }))
    .sort((a, b) => compareJobLevels(a.jobLevel, b.jobLevel));

  const levelKeys = Array.from(new Set(population.map((r) => r.Job_Level))).sort(compareJobLevels);
  const compensationByLevel = levelKeys.map((jobLevel) => {
    const lvlStayers = stayers.filter((r) => r.Job_Level === jobLevel);
    const lvlLeavers = exits.filter((r) => r.Job_Level === jobLevel);
    const sAvg = avg(lvlStayers.map((r) => r.Annual_CTC_Lakh));
    const lAvg = avg(lvlLeavers.map((r) => r.Annual_CTC_Lakh));
    return {
      jobLevel,
      stayersAvgCtc: sAvg.mean,
      stayersCount: sAvg.count,
      leaversAvgCtc: lAvg.mean,
      leaversCount: lAvg.count,
      gap: sAvg.mean !== null && lAvg.mean !== null ? lAvg.mean - sAvg.mean : null,
    };
  });

  let narrative = 'No employee exits match the current filter criteria.';
  if (exits.length > 0) {
    const topReasons = reasons.slice(0, 3);
    const reasonPhrase = topReasons
      .map((r) => `${r.reason} (${r.count} exits, ${r.shareOfExits.toFixed(2)}%)`)
      .join(', ');
    narrative = `Across ${exits.length} recorded exits, ${voluntary.length} (${pct(voluntary.length, exits.length).toFixed(2)}%) are voluntary and ${involuntary.length} (${pct(involuntary.length, exits.length).toFixed(2)}%) are involuntary. The most frequently recorded exit reasons are ${reasonPhrase}. Employees who exited had an average tenure of ${tenureExit.mean !== null ? tenureExit.mean.toFixed(2) : '—'} years.`;
  }

  return {
    totalExits: exits.length,
    voluntaryExits: voluntary.length,
    involuntaryExits: involuntary.length,
    voluntaryShare: pct(voluntary.length, exits.length),
    involuntaryShare: pct(involuntary.length, exits.length),
    avgTenureAtExit: tenureExit.mean,
    avgCtcLeavers: ctcLeavers.mean,
    avgCtcStayers: ctcStayers.mean,
    reasons,
    reasonsByDepartment,
    reasonsByJobLevel,
    compensationByLevel,
    narrative,
  };
}

function buildDynamicActionPlan(
  population: EmployeeRecord[],
  exits: EmployeeRecord[],
  stayers: EmployeeRecord[],
  byOvertime: CategoryStat[],
  byWorkLifeBalance: CategoryStat[],
  byManagerRating: CategoryStat[],
  byPromotionGapBand: CategoryStat[],
  exitAnalysis: ExitAnalysisSummary,
  highPerformers: HighPerformerSummary,
  byDepartment: CategoryStat[],
  overallRate: number
): ActionRecommendation[] {
  if (population.length === 0 || exits.length === 0) {
    return [];
  }

  const reasonCount = (label: string) =>
    exitAnalysis.reasons.find((r) => r.reason.toLowerCase().includes(label.toLowerCase()))?.count ?? 0;

  const payExits = reasonCount('Better pay');
  const mgrExits = reasonCount('Manager relationship');
  const wlbExits = reasonCount('Work-life balance');
  const careerExits = reasonCount('Career growth');

  const otYes = byOvertime.find((x) => x.label === 'Yes');
  const otNo = byOvertime.find((x) => x.label === 'No');
  const otGap = otYes && otNo ? otYes.attritionRate - otNo.attritionRate : 0;

  const lowMgr = byManagerRating.filter((x) => x.label === '1' || x.label === '2');
  const lowMgrTotal = lowMgr.reduce((s, x) => s + x.total, 0);
  const lowMgrExits = lowMgr.reduce((s, x) => s + x.exits, 0);
  const lowMgrRate = pct(lowMgrExits, lowMgrTotal);

  const lowWlb = byWorkLifeBalance.filter((x) => x.label === '1' || x.label === '2');
  const lowWlbTotal = lowWlb.reduce((s, x) => s + x.total, 0);
  const lowWlbExits = lowWlb.reduce((s, x) => s + x.exits, 0);
  const lowWlbRate = pct(lowWlbExits, lowWlbTotal);

  const longPromo = byPromotionGapBand.filter((x) => x.label === '4+ Years' || x.label === '2–4 Years');
  const longPromoTotal = longPromo.reduce((s, x) => s + x.total, 0);
  const longPromoExits = longPromo.reduce((s, x) => s + x.exits, 0);
  const longPromoRate = pct(longPromoExits, longPromoTotal);

  const ctcStayersAvg = avg(stayers.map((r) => r.Annual_CTC_Lakh)).mean;
  const ctcLeaversAvg = avg(exits.map((r) => r.Annual_CTC_Lakh)).mean;
  const ctcGap = ctcStayersAvg !== null && ctcLeaversAvg !== null ? ctcStayersAvg - ctcLeaversAvg : 0;

  const topDept = [...byDepartment].filter((d) => !d.smallSample).sort((a, b) => b.attritionRate - a.attritionRate)[0] ??
    [...byDepartment].sort((a, b) => b.attritionRate - a.attritionRate)[0];

  const candidates: Omit<ActionRecommendation, 'priority' | 'priorityRank'>[] = [];

  // 1. Compensation Competitiveness
  if (payExits > 0 || ctcGap > 0.3) {
    const payShare = pct(payExits, exits.length);
    const score = payExits * 2 + (ctcGap > 0 ? ctcGap * 10 : 0);
    candidates.push({
      id: 'compensation-review',
      title: 'Benchmark Compensation & Target Retention Adjustments',
      category: 'Compensation Competitiveness',
      observedFinding: `"Better pay" accounts for ${payExits} of ${exits.length} exits (${payShare.toFixed(2)}%).${
        ctcStayersAvg !== null && ctcLeaversAvg !== null
          ? ` Exited employees averaged ₹${ctcLeaversAvg.toFixed(2)} L CTC versus ₹${ctcStayersAvg.toFixed(2)} L among retained employees.`
          : ''
      }`,
      whyItMatters:
        'When market pay gaps emerge—especially in entry and mid-level cohorts—experienced contributors become highly receptive to external offers, driving replacement and onboarding costs.',
      recommendedIntervention: `Conduct a targeted market compensation benchmark across ${
        topDept ? `${topDept.label} and ` : ''
      }high-exit job levels, prioritising off-cycle market corrections and transparent pay-band communication rather than reactive counteroffers.`,
      suggestedKpi: 'Reduce voluntary exits citing "Better pay" and narrow CTC variance at exit.',
      measurementPlan:
        'Track the share of voluntary exits citing Better pay quarterly and compare leaver vs. stayer median CTC by Job_Level. Baseline compensation gap is established in this dataset; post-adjustment market compa-ratios will require compensation survey integration.',
      baselineAvailable: true,
      baselineText: `Current baseline: ${payExits} Better pay exits (${payShare.toFixed(2)}% of exits).`,
      impactSignalScore: score,
    });
  }

  // 2. Manager Capability & Coaching
  if (mgrExits > 0 || lowMgrRate > overallRate) {
    const mgrShare = pct(mgrExits, exits.length);
    const score = mgrExits * 2 + Math.max(0, lowMgrRate - overallRate) * 1.8;
    candidates.push({
      id: 'manager-development',
      title: 'Strengthen People Manager Coaching & Feedback Cadence',
      category: 'Manager Effectiveness',
      observedFinding: `"Manager relationship" is recorded in ${mgrExits} exits (${mgrShare.toFixed(2)}% of exits).${
        lowMgrTotal > 0
          ? ` Employees reporting Manager Ratings of 1 or 2 (n=${lowMgrTotal}) show an observed attrition rate of ${lowMgrRate.toFixed(2)}% versus ${overallRate.toFixed(2)}% overall.`
          : ''
      }`,
      whyItMatters:
        'Manager effectiveness directly shapes day-to-day clarity, psychological safety, and recognition. Weak manager-employee alignment is a preventable voluntary attrition risk.',
      recommendedIntervention:
        'Roll out structured 1:1 coaching standards, upward feedback reviews for people managers, and targeted leadership capability workshops in departments with elevated manager-related exits.',
      suggestedKpi: 'Improve average Manager_Rating and reduce "Manager relationship" exit share.',
      measurementPlan:
        'Monitor quarterly Manager_Rating distributions (1–5 scale) and track reduction in Manager relationship exits. Current Manager_Rating averages provide an immediate baseline; upward skip-level feedback completion rates will require future HRIS tracking.',
      baselineAvailable: true,
      baselineText: `Current baseline: ${mgrExits} Manager relationship exits (${mgrShare.toFixed(2)}%); Manager Rating 1–2 attrition = ${lowMgrRate.toFixed(2)}%.`,
      impactSignalScore: score,
    });
  }

  // 3. Workload & Work-Life Balance
  if (wlbExits > 0 || otGap > 2) {
    const wlbShare = pct(wlbExits, exits.length);
    const score = wlbExits * 2 + Math.max(0, otGap) * 2.2 + Math.max(0, lowWlbRate - overallRate);
    candidates.push({
      id: 'workload-wlb',
      title: 'Rebalance Workload & Overtime Exposure Across High-Intensity Teams',
      category: 'Workload & Work-Life Balance',
      observedFinding: `"Work-life balance" is cited in ${wlbExits} exits (${wlbShare.toFixed(2)}%).${
        otYes && otNo
          ? ` Employees working overtime (n=${otYes.total}) exhibit a ${otYes.attritionRate.toFixed(2)}% attrition rate compared to ${otNo.attritionRate.toFixed(2)}% for non-overtime peers.`
          : ''
      }${lowWlbTotal > 0 ? ` Low WLB scores (1–2, n=${lowWlbTotal}) show ${lowWlbRate.toFixed(2)}% attrition.` : ''}`,
      whyItMatters:
        'Sustained overtime and strained work-life balance erode engagement over time and precede voluntary departures across customer-facing and quota-driven roles.',
      recommendedIntervention:
        'Audit overtime concentration by team and shift schedule, establish workload caps or rotational coverage during peak cycles, and expand structured hybrid flexibility where operationally feasible.',
      suggestedKpi: 'Lower overtime attrition differential and raise Work-Life Balance (1–5) scores.',
      measurementPlan:
        'Track monthly Overtime incidence alongside Work_Life_Balance survey scores and Work-life balance exit counts. Current Overtime rate and WLB averages serve as the baseline; sprint/shift capacity utilization requires future operational telemetry.',
      baselineAvailable: true,
      baselineText: `Current baseline: ${wlbExits} WLB exits (${wlbShare.toFixed(2)}%); Overtime attrition = ${otYes ? otYes.attritionRate.toFixed(2) : '—'}%.`,
      impactSignalScore: score,
    });
  }

  // 4. High-Performer Retention
  if (highPerformers.exits > 0) {
    const hpDiff = highPerformers.attritionRate - overallRate;
    const score = highPerformers.voluntaryExits * 1.4 + (hpDiff > 0 ? hpDiff * 3 : 0) + 15;
    candidates.push({
      id: 'high-performer-retention',
      title: 'Launch Targeted Retention & Growth Pathways for High Performers',
      category: 'High-Performer Retention',
      observedFinding: `${highPerformers.exits} of ${highPerformers.total} high performers (Performance Rating 4–5) exited (${highPerformers.attritionRate.toFixed(2)}% attrition vs. ${overallRate.toFixed(2)}% overall), including ${highPerformers.voluntaryExits} voluntary exits.`,
      whyItMatters:
        'Losing top-rated contributors creates disproportionate capability gaps, slows team velocity, and weakens institutional knowledge across critical functions.',
      recommendedIntervention:
        'Establish structured career-pathing reviews, high-impact stretch assignments, and differentiated recognition for top performers, aligned with the top exit drivers recorded in this cohort.',
      suggestedKpi: 'Reduce High-Performer Voluntary Attrition Rate and improve HP retention differential.',
      measurementPlan:
        'Track High-Performer attrition rate (Rating 4–5) every quarter against the overall workforce baseline. Retention-interview completion and internal mobility placement rates will require future HR tracking.',
      baselineAvailable: true,
      baselineText: `Current baseline: ${highPerformers.attritionRate.toFixed(2)}% HP attrition (${highPerformers.exits} of ${highPerformers.total}).`,
      impactSignalScore: score,
    });
  }

  // 5. Career Mobility & Promotion Pathways
  if (careerExits > 0 || longPromoRate > overallRate) {
    const careerShare = pct(careerExits, exits.length);
    const score = careerExits * 2 + Math.max(0, longPromoRate - overallRate) * 1.5;
    candidates.push({
      id: 'career-mobility',
      title: 'Build Transparent Internal Mobility & Promotion Pathways',
      category: 'Career Growth & Mobility',
      observedFinding: `"Career growth" accounts for ${careerExits} exits (${careerShare.toFixed(2)}% of exits).${
        longPromoTotal > 0
          ? ` Employees waiting 2+ years since promotion (n=${longPromoTotal}) show a ${longPromoRate.toFixed(2)}% attrition rate.`
          : ''
      }`,
      whyItMatters:
        'When progression criteria feel opaque or internal job movement is slow, ambitious employees look externally for step-up roles.',
      recommendedIntervention:
        'Publish clear level-to-level competency matrices, launch an internal talent marketplace giving existing staff priority visibility on open roles, and mandate semi-annual career growth check-ins.',
      suggestedKpi: 'Increase internal promotion/transfer rate and reduce Career growth exits.',
      measurementPlan:
        'Monitor Years_Since_Promotion distribution and Career growth exit share. While promotion wait-time is baselined here, internal job-fill percentage will require future ATS/HRIS baseline capture.',
      baselineAvailable: true,
      baselineText: `Current baseline: ${careerExits} Career growth exits (${careerShare.toFixed(2)}%).`,
      impactSignalScore: score,
    });
  }

  // Sort by strongest observed data signal and pick top 3
  const topThree = candidates.sort((a, b) => b.impactSignalScore - a.impactSignalScore).slice(0, 3);
  const priorities: ActionRecommendation['priority'][] = [
    'Priority 1 · Immediate',
    'Priority 2 · Near-Term',
    'Priority 3 · Strategic',
  ];

  return topThree.map((item, idx) => ({
    ...item,
    priority: priorities[idx],
    priorityRank: idx + 1,
  }));
}

function buildStoryNarrative(
  population: EmployeeRecord[],
  exits: EmployeeRecord[],
  kpis: {
    totalHeadcount: number;
    totalExits: number;
    voluntaryExits: number;
    involuntaryExits: number;
    overallAttritionRate: number;
    voluntaryAttritionRate: number;
    voluntaryShareOfExits: number;
    avgTenureLeavers: number | null;
    highPerformerTotal: number;
    highPerformerExits: number;
    highPerformerVoluntaryExits: number;
    highPerformerAttritionRate: number;
  },
  byDepartment: CategoryStat[],
  byJobLevel: CategoryStat[],
  byOvertime: CategoryStat[],
  byJobSatisfaction: CategoryStat[],
  byWorkLifeBalance: CategoryStat[],
  byManagerRating: CategoryStat[],
  exitAnalysis: ExitAnalysisSummary,
  actionPlan: ActionRecommendation[],
  hasExitScopeFilter: boolean
): StoryNarrative {
  if (population.length === 0) {
    return {
      headline: 'No Workforce Records Match the Current Filter Selection',
      executiveSummary:
        'Adjust or reset one or more active filters to view calculated attrition metrics, patterns, and recommendations.',
      context: {
        summary: 'Zero employees match the active organisational filter combination.',
        bullets: ['Reset filters to restore the full dataset view.'],
      },
      insight: {
        summary: 'No patterns can be observed without matching records.',
        bullets: ['Select broader Department, Job Level, Location, or Work Mode criteria.'],
      },
      action: {
        summary: 'No actions generated for an empty selection.',
        bullets: ['Reset filters to inspect prioritised HR actions.'],
      },
    };
  }

  if (exits.length === 0) {
    return {
      headline: 'Zero Exits Recorded in the Selected Workforce Segment',
      executiveSummary: `Among ${kpis.totalHeadcount.toLocaleString('en-IN')} employees in the current selection, no exits match the active exit filters.`,
      context: {
        summary: `The selected population includes ${kpis.totalHeadcount.toLocaleString('en-IN')} employees with 0 matching exits (0.00% exit rate).`,
        bullets: [
          `Selected workforce population: ${kpis.totalHeadcount.toLocaleString('en-IN')} employees.`,
          'Matching exits in active scope: 0.',
        ],
      },
      insight: {
        summary: 'No exit concentration or departure reasons are observed within the current filter criteria.',
        bullets: ['Broaden the exit type or exit date range to examine historical attrition patterns.'],
      },
      action: {
        summary: 'Maintain proactive retention monitoring across high-performing and overtime-exposed groups.',
        bullets: ['Continue regular manager check-ins and periodic satisfaction pulse tracking.'],
      },
    };
  }

  const reliableDepts = byDepartment.filter((d) => !d.smallSample);
  const topDept = (reliableDepts.length > 0 ? reliableDepts : byDepartment).reduce((a, b) =>
    b.attritionRate > a.attritionRate ? b : a
  );
  const reliableLevels = byJobLevel.filter((l) => !l.smallSample);
  const topLevel = (reliableLevels.length > 0 ? reliableLevels : byJobLevel).reduce((a, b) =>
    b.attritionRate > a.attritionRate ? b : a
  );
  const topReason = exitAnalysis.reasons[0];
  const otYes = byOvertime.find((x) => x.label === 'Yes');
  const otNo = byOvertime.find((x) => x.label === 'No');
  const lowSat = byJobSatisfaction.filter((x) => x.label === '1' || x.label === '2');
  const lowSatTotal = lowSat.reduce((s, x) => s + x.total, 0);
  const lowSatExits = lowSat.reduce((s, x) => s + x.exits, 0);
  const lowSatRate = pct(lowSatExits, lowSatTotal);

  const lowWlb = byWorkLifeBalance.filter((x) => x.label === '1' || x.label === '2');
  const lowWlbTotal = lowWlb.reduce((s, x) => s + x.total, 0);
  const lowWlbExits = lowWlb.reduce((s, x) => s + x.exits, 0);
  const lowWlbRate = pct(lowWlbExits, lowWlbTotal);

  const lowMgr = byManagerRating.filter((x) => x.label === '1' || x.label === '2');
  const lowMgrTotal = lowMgr.reduce((s, x) => s + x.total, 0);
  const lowMgrExits = lowMgr.reduce((s, x) => s + x.exits, 0);
  const lowMgrRate = pct(lowMgrExits, lowMgrTotal);

  let headline = 'Talent Retention Requires Attention: Key Attrition Signals in Your Workforce';
  if (kpis.overallAttritionRate >= 25 && kpis.highPerformerAttritionRate >= kpis.overallAttritionRate) {
    headline = `Elevated Attrition (${kpis.overallAttritionRate.toFixed(2)}%) Is Impacting High Performers and ${topDept.label}`;
  } else if (kpis.overallAttritionRate >= 25) {
    headline = `${topDept.label} and ${topLevel.label} Lead Elevated Workforce Attrition at ${kpis.overallAttritionRate.toFixed(2)}%`;
  } else if (kpis.overallAttritionRate < 15) {
    headline = `Workforce Attrition Remains Contained at ${kpis.overallAttritionRate.toFixed(2)}%, With Focused Pockets in ${topDept.label}`;
  }

  const scopeLabel = hasExitScopeFilter ? 'scoped exits' : 'total exits';
  const executiveSummary = `Across ${kpis.totalHeadcount.toLocaleString('en-IN')} employees in the selected population, ${kpis.totalExits.toLocaleString('en-IN')} ${scopeLabel} were recorded (${kpis.overallAttritionRate.toFixed(2)}% rate), of which ${kpis.voluntaryShareOfExits.toFixed(2)}% (${kpis.voluntaryExits}) are voluntary. ${topDept.label} (${topDept.attritionRate.toFixed(2)}%) and ${topLevel.label} (${topLevel.attritionRate.toFixed(2)}%) show the highest observed attrition rates, while ${topReason ? `${topReason.reason} (${topReason.count} exits)` : 'voluntary transitions'} stands out among recorded exit reasons.`;

  const contextBullets = [
    `Selected workforce population: ${kpis.totalHeadcount.toLocaleString('en-IN')} employees.`,
    `Recorded exits in scope: ${kpis.totalExits.toLocaleString('en-IN')} (${kpis.overallAttritionRate.toFixed(2)}% of population).`,
    `Voluntary exits: ${kpis.voluntaryExits.toLocaleString('en-IN')} (${kpis.voluntaryAttritionRate.toFixed(2)}% of population; ${kpis.voluntaryShareOfExits.toFixed(2)}% of exits) vs. ${kpis.involuntaryExits.toLocaleString('en-IN')} involuntary.`,
    `Average tenure of leavers: ${kpis.avgTenureLeavers !== null ? `${kpis.avgTenureLeavers.toFixed(2)} years` : '—'}.`,
  ];

  const insightBullets: string[] = [
    `${topDept.label} exhibits the highest observed department attrition rate at ${topDept.attritionRate.toFixed(2)}% (${topDept.exits} of ${topDept.total} employees).`,
    `${topLevel.label} records the highest attrition rate across job levels at ${topLevel.attritionRate.toFixed(2)}% (${topLevel.exits} of ${topLevel.total} employees).`,
  ];

  if (topReason) {
    const secondReason = exitAnalysis.reasons[1];
    insightBullets.push(
      secondReason
        ? `Top recorded exit reasons are ${topReason.reason} (${topReason.count} exits, ${topReason.shareOfExits.toFixed(2)}%) and ${secondReason.reason} (${secondReason.count} exits, ${secondReason.shareOfExits.toFixed(2)}%).`
        : `Most common exit reason is ${topReason.reason} (${topReason.count} exits, ${topReason.shareOfExits.toFixed(2)}%).`
    );
  }

  if (otYes && otNo) {
    insightBullets.push(
      `Overtime shows a clear association: employees working overtime (n=${otYes.total}) have a ${otYes.attritionRate.toFixed(2)}% attrition rate versus ${otNo.attritionRate.toFixed(2)}% among non-overtime peers (n=${otNo.total}).`
    );
  }

  const expNotes: string[] = [];
  if (lowSatTotal > 0) expNotes.push(`low Job Satisfaction (1–2): ${lowSatRate.toFixed(2)}% (n=${lowSatTotal})`);
  if (lowWlbTotal > 0) expNotes.push(`low Work-Life Balance (1–2): ${lowWlbRate.toFixed(2)}% (n=${lowWlbTotal})`);
  if (lowMgrTotal > 0) expNotes.push(`low Manager Rating (1–2): ${lowMgrRate.toFixed(2)}% (n=${lowMgrTotal})`);
  if (expNotes.length > 0) {
    insightBullets.push(`Experience indicators with elevated observed attrition: ${expNotes.join('; ')}.`);
  }

  if (kpis.highPerformerTotal > 0) {
    insightBullets.push(
      `High performers (Rating 4–5, n=${kpis.highPerformerTotal}) experienced ${kpis.highPerformerExits} exits (${kpis.highPerformerAttritionRate.toFixed(2)}% rate; ${kpis.highPerformerVoluntaryExits} voluntary).`
    );
  }

  return {
    headline,
    executiveSummary,
    context: {
      summary: `Out of ${kpis.totalHeadcount.toLocaleString('en-IN')} employees, ${kpis.totalExits.toLocaleString('en-IN')} exited (${kpis.overallAttritionRate.toFixed(2)}%), predominantly driven by voluntary departures (${kpis.voluntaryShareOfExits.toFixed(2)}% of exits).`,
      bullets: contextBullets,
    },
    insight: {
      summary: `Attrition concentrates most visibly in ${topDept.label} (${topDept.attritionRate.toFixed(2)}%) and ${topLevel.label} (${topLevel.attritionRate.toFixed(2)}%), alongside strong associations with overtime and high-performer departures.`,
      bullets: insightBullets,
    },
    action: {
      summary: 'Prioritise targeted retention actions aligned with the strongest observed signals in this cohort:',
      bullets: actionPlan.map((act) => `${act.priority}: ${act.title} — ${act.suggestedKpi}`),
    },
  };
}

export function computeAnalytics(
  allRecords: EmployeeRecord[],
  filters: FilterState
): AnalyticsSummary {
  // 1. Selected Workforce Population (org / demographic / work-mode filters)
  const populationRecords = allRecords.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department) return false;
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) return false;
    if (filters.location !== 'All' && r.Location !== filters.location) return false;
    if (filters.workMode !== 'All' && r.Work_Mode !== filters.workMode) return false;
    return true;
  });

  const hasExitScopeFilter =
    filters.attritionType !== 'All' ||
    filters.exitDateStart !== '' ||
    filters.exitDateEnd !== '';

  // 2. Scoped Exit Predicate (distinguishes exit filters from workforce denominator)
  const isScopedExit = (r: EmployeeRecord): boolean => {
    if (r.Attrition !== 'Yes') return false;
    if (filters.attritionType !== 'All' && r.Exit_Type !== filters.attritionType) return false;
    if (filters.exitDateStart && (!r.Exit_Date || r.Exit_Date < filters.exitDateStart)) return false;
    if (filters.exitDateEnd && (!r.Exit_Date || r.Exit_Date > filters.exitDateEnd)) return false;
    return true;
  };

  const scopedExitRecords = populationRecords.filter(isScopedExit);
  const stayerRecords = populationRecords.filter((r) => r.Attrition === 'No');

  const voluntaryExits = scopedExitRecords.filter((r) => r.Exit_Type === 'Voluntary');
  const involuntaryExits = scopedExitRecords.filter((r) => r.Exit_Type === 'Involuntary');
  const leaverTenureStats = avg(scopedExitRecords.map((r) => r.Tenure_Years));

  const hpRecords = populationRecords.filter(
    (r) => r.Performance_Rating !== null && r.Performance_Rating >= 4
  );
  const hpExits = hpRecords.filter(isScopedExit);
  const hpVoluntaryExits = hpExits.filter((r) => r.Exit_Type === 'Voluntary');

  const kpis = {
    totalHeadcount: populationRecords.length,
    totalExits: scopedExitRecords.length,
    voluntaryExits: voluntaryExits.length,
    involuntaryExits: involuntaryExits.length,
    overallAttritionRate: pct(scopedExitRecords.length, populationRecords.length),
    voluntaryAttritionRate: pct(voluntaryExits.length, populationRecords.length),
    voluntaryShareOfExits: pct(voluntaryExits.length, scopedExitRecords.length),
    avgTenureLeavers: leaverTenureStats.mean,
    avgTenureLeaversCount: leaverTenureStats.count,
    highPerformerTotal: hpRecords.length,
    highPerformerExits: hpExits.length,
    highPerformerVoluntaryExits: hpVoluntaryExits.length,
    highPerformerAttritionRate: pct(hpExits.length, hpRecords.length),
  };

  const byDepartment = buildCategoryStats(populationRecords, isScopedExit, (r) => r.Department).sort(
    (a, b) => b.attritionRate - a.attritionRate
  );
  const byJobLevel = buildCategoryStats(populationRecords, isScopedExit, (r) => r.Job_Level).sort(
    (a, b) => compareJobLevels(a.label, b.label)
  );
  const byLocation = buildCategoryStats(populationRecords, isScopedExit, (r) => r.Location).sort(
    (a, b) => b.attritionRate - a.attritionRate
  );
  const byWorkMode = buildCategoryStats(populationRecords, isScopedExit, (r) => r.Work_Mode, [
    'Office',
    'Hybrid',
    'Remote',
  ]).sort((a, b) => b.attritionRate - a.attritionRate);
  const byOvertime = buildCategoryStats(populationRecords, isScopedExit, (r) => r.Overtime, ['Yes', 'No']);
  const byTenureBand = buildCategoryStats(
    populationRecords,
    isScopedExit,
    (r) => getTenureBand(r.Tenure_Years),
    ['< 1 Year', '1–2 Years', '2–5 Years', '5+ Years']
  );

  const byJobSatisfaction = buildCategoryStats(
    populationRecords.filter((r) => r.Job_Satisfaction !== null),
    isScopedExit,
    (r) => String(r.Job_Satisfaction),
    ['1', '2', '3', '4', '5']
  );
  const byWorkLifeBalance = buildCategoryStats(
    populationRecords.filter((r) => r.Work_Life_Balance !== null),
    isScopedExit,
    (r) => String(r.Work_Life_Balance),
    ['1', '2', '3', '4', '5']
  );
  const byManagerRating = buildCategoryStats(
    populationRecords.filter((r) => r.Manager_Rating !== null),
    isScopedExit,
    (r) => String(r.Manager_Rating),
    ['1', '2', '3', '4', '5']
  );
  const byCtcBand = buildCategoryStats(
    populationRecords.filter((r) => r.Annual_CTC_Lakh !== null),
    isScopedExit,
    (r) => getCtcBand(r.Annual_CTC_Lakh),
    ['< ₹5 L', '₹5–10 L', '₹10–18 L', '₹18+ L']
  );
  const byPromotionGapBand = buildCategoryStats(
    populationRecords.filter((r) => r.Years_Since_Promotion !== null),
    isScopedExit,
    (r) => getPromotionGapBand(r.Years_Since_Promotion),
    ['< 1 Year', '1–2 Years', '2–4 Years', '4+ Years']
  );
  const byTrainingBand = buildCategoryStats(
    populationRecords.filter((r) => r.Training_Hours !== null),
    isScopedExit,
    (r) => getTrainingBand(r.Training_Hours),
    ['< 20 hrs', '20–39 hrs', '40+ hrs']
  );
  const byCommuteBand = buildCategoryStats(
    populationRecords.filter((r) => r.Commute_Minutes !== null),
    isScopedExit,
    (r) => getCommuteBand(r.Commute_Minutes),
    ['0 min (Remote)', '1–25 min', '26–45 min', '46+ min']
  );

  const monthlyExits = buildMonthlyTrend(scopedExitRecords);
  const numericComparisons = buildNumericComparisons(stayerRecords, scopedExitRecords);
  const highPerformers = buildHighPerformerSummary(populationRecords, isScopedExit);
  const exitAnalysis = buildExitAnalysis(populationRecords, scopedExitRecords, stayerRecords);

  const actionPlan = buildDynamicActionPlan(
    populationRecords,
    scopedExitRecords,
    stayerRecords,
    byOvertime,
    byWorkLifeBalance,
    byManagerRating,
    byPromotionGapBand,
    exitAnalysis,
    highPerformers,
    byDepartment,
    kpis.overallAttritionRate
  );

  const story = buildStoryNarrative(
    populationRecords,
    scopedExitRecords,
    kpis,
    byDepartment,
    byJobLevel,
    byOvertime,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    exitAnalysis,
    actionPlan,
    hasExitScopeFilter
  );

  return {
    populationRecords,
    scopedExitRecords,
    hasExitScopeFilter,
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    byWorkMode,
    byOvertime,
    byTenureBand,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    byCtcBand,
    byPromotionGapBand,
    byTrainingBand,
    byCommuteBand,
    monthlyExits,
    numericComparisons,
    highPerformers,
    exitAnalysis,
    story,
    actionPlan,
  };
}
