export type PageId =
  | 'overview'
  | 'attrition-analysis'
  | 'workforce-insights'
  | 'performance-retention'
  | 'exit-analysis'
  | 'action-plan'
  | 'data-explorer';

export type AttritionStatus = 'Yes' | 'No';
export type ExitType = 'Voluntary' | 'Involuntary' | '';

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number | null;
  Tenure_Years: number | null;
  Annual_CTC_Lakh: number | null;
  Work_Mode: string;
  Commute_Minutes: number | null;
  Overtime: string;
  Job_Satisfaction: number | null;
  Work_Life_Balance: number | null;
  Manager_Rating: number | null;
  Performance_Rating: number | null;
  Years_Since_Promotion: number | null;
  Training_Hours: number | null;
  Attrition: AttritionStatus;
  Exit_Date: string; // YYYY-MM-DD or ''
  Exit_Date_Obj: Date | null;
  Exit_Type: ExitType;
  Exit_Reason: string;
}

export interface DatasetMeta {
  fileName: string;
  isDefault: boolean;
  recordCount: number;
  refreshedAt: string; // ISO string
  reportingPeriodLabel: string;
  minExitDate: string;
  maxExitDate: string;
}

export interface FilterState {
  department: string; // 'All' or specific value
  jobLevel: string;
  location: string;
  workMode: string;
  attritionType: 'All' | 'Voluntary' | 'Involuntary';
  exitDateStart: string;
  exitDateEnd: string;
}

export interface CategoryStat {
  label: string;
  total: number;
  exits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  attritionRate: number; // 0-100
  voluntaryRate: number; // 0-100
  avgTenureLeavers: number | null;
  avgCtcAll: number | null;
  smallSample: boolean; // true if total < 20
}

export interface NumericComparison {
  metric: string;
  unit: string;
  stayersAvg: number | null;
  stayersCount: number;
  leaversAvg: number | null;
  leaversCount: number;
  difference: number | null;
  observation: string;
}

export interface KpiSummary {
  totalHeadcount: number;
  totalExits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  overallAttritionRate: number;
  voluntaryAttritionRate: number;
  voluntaryShareOfExits: number;
  avgTenureLeavers: number | null;
  avgTenureLeaversCount: number;
  highPerformerTotal: number;
  highPerformerExits: number;
  highPerformerVoluntaryExits: number;
  highPerformerAttritionRate: number;
}

export interface MonthlyExitPoint {
  monthKey: string; // YYYY-MM
  label: string; // e.g. Apr 2025
  total: number;
  voluntary: number;
  involuntary: number;
}

export interface StoryNarrative {
  headline: string;
  executiveSummary: string;
  context: {
    summary: string;
    bullets: string[];
  };
  insight: {
    summary: string;
    bullets: string[];
  };
  action: {
    summary: string;
    bullets: string[];
  };
}

export interface ActionRecommendation {
  id: string;
  priority: 'Priority 1 · Immediate' | 'Priority 2 · Near-Term' | 'Priority 3 · Strategic';
  priorityRank: number;
  title: string;
  category: string;
  observedFinding: string;
  whyItMatters: string;
  recommendedIntervention: string;
  suggestedKpi: string;
  measurementPlan: string;
  baselineAvailable: boolean;
  baselineText: string;
  impactSignalScore: number;
}

export interface HighPerformerSummary {
  total: number;
  exits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  attritionRate: number;
  voluntaryRate: number;
  standardPerformerTotal: number;
  standardPerformerExits: number;
  standardPerformerRate: number;
  byDepartment: CategoryStat[];
  byJobLevel: CategoryStat[];
  exitReasons: { reason: string; count: number; voluntary: number; involuntary: number; share: number }[];
  stayersVsLeavers: {
    metric: string;
    hpStayersAvg: number | null;
    hpStayersCount: number;
    hpLeaversAvg: number | null;
    hpLeaversCount: number;
  }[];
}

export interface ExitAnalysisSummary {
  totalExits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  voluntaryShare: number;
  involuntaryShare: number;
  avgTenureAtExit: number | null;
  avgCtcLeavers: number | null;
  avgCtcStayers: number | null;
  reasons: {
    reason: string;
    count: number;
    voluntary: number;
    involuntary: number;
    shareOfExits: number;
    avgTenure: number | null;
  }[];
  reasonsByDepartment: {
    department: string;
    totalExits: number;
    counts: Record<string, number>;
  }[];
  reasonsByJobLevel: {
    jobLevel: string;
    totalExits: number;
    counts: Record<string, number>;
  }[];
  compensationByLevel: {
    jobLevel: string;
    stayersAvgCtc: number | null;
    stayersCount: number;
    leaversAvgCtc: number | null;
    leaversCount: number;
    gap: number | null;
  }[];
  narrative: string;
}

export interface AnalyticsSummary {
  populationRecords: EmployeeRecord[];
  scopedExitRecords: EmployeeRecord[];
  hasExitScopeFilter: boolean;
  kpis: KpiSummary;
  byDepartment: CategoryStat[];
  byJobLevel: CategoryStat[];
  byLocation: CategoryStat[];
  byWorkMode: CategoryStat[];
  byOvertime: CategoryStat[];
  byTenureBand: CategoryStat[];
  byJobSatisfaction: CategoryStat[];
  byWorkLifeBalance: CategoryStat[];
  byManagerRating: CategoryStat[];
  byCtcBand: CategoryStat[];
  byPromotionGapBand: CategoryStat[];
  byTrainingBand: CategoryStat[];
  byCommuteBand: CategoryStat[];
  monthlyExits: MonthlyExitPoint[];
  numericComparisons: NumericComparison[];
  highPerformers: HighPerformerSummary;
  exitAnalysis: ExitAnalysisSummary;
  story: StoryNarrative;
  actionPlan: ActionRecommendation[];
}
