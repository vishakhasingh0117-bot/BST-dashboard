import React, { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { User } from 'firebase/auth';
import defaultCsvRaw from '../data/hrAttritionData.csv?raw';
import { DatasetMeta, EmployeeRecord, FilterState, PageId } from '../types/hr';
import { parseHrCsv } from '../utils/csvParser';
import { computeAnalytics } from '../utils/analyticsEngine';
import {
  downloadContextInsightActionBrief,
  downloadFilteredCsv,
  triggerPrintExecutiveSummary,
} from '../utils/exportUtils';
import { NAV_ITEMS, Sidebar } from './Sidebar';
import { Header } from './Header';
import { FilterBar } from './FilterBar';
import { CsvUploadModal } from './CsvUploadModal';
import { ExecutiveSummaryModal } from './ExecutiveSummaryModal';
import { PrintSummaryView } from './PrintSummaryView';
import { ExecutiveOverview } from '../pages/ExecutiveOverview';
import { AttritionAnalysis } from '../pages/AttritionAnalysis';
import { WorkforceInsights } from '../pages/WorkforceInsights';
import { PerformanceRetention } from '../pages/PerformanceRetention';
import { ExitAnalysis } from '../pages/ExitAnalysis';
import { HrActionPlan } from '../pages/HrActionPlan';
import { DataExplorer } from '../pages/DataExplorer';

const INITIAL_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
  workMode: 'All',
  attritionType: 'All',
  exitDateStart: '',
  exitDateEnd: '',
};

const JOB_LEVEL_SORT: Record<string, number> = {
  'L1 Entry': 1,
  'L2 Executive': 2,
  'L3 Manager': 3,
  'L4 Senior Manager': 4,
};

function loadDefaultDataset(): { records: EmployeeRecord[]; meta: DatasetMeta } {
  const parsed = parseHrCsv(defaultCsvRaw, 'HR_Attrition_Dataset.csv', true);
  if (!parsed.ok || !parsed.meta) {
    return {
      records: [],
      meta: {
        fileName: 'HR_Attrition_Dataset.csv',
        isDefault: true,
        recordCount: 0,
        refreshedAt: new Date().toISOString(),
        reportingPeriodLabel: '1 April 2025 – 31 March 2026',
        minExitDate: '2025-04-01',
        maxExitDate: '2026-03-31',
      },
    };
  }
  return { records: parsed.records, meta: parsed.meta };
}

interface AuthenticatedWorkspaceProps {
  user: User;
  onSignOut: () => Promise<void>;
}

export const AuthenticatedWorkspace: React.FC<AuthenticatedWorkspaceProps> = ({
  user,
  onSignOut,
}) => {
  const initialData = useMemo(() => loadDefaultDataset(), []);
  const [records, setRecords] = useState<EmployeeRecord[]>(initialData.records);
  const [meta, setMeta] = useState<DatasetMeta>(initialData.meta);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);

  const filterOptions = useMemo(() => {
    const departments = Array.from(new Set(records.map((r) => r.Department))).sort();
    const jobLevels = Array.from(new Set(records.map((r) => r.Job_Level))).sort((a, b) => {
      const ra = JOB_LEVEL_SORT[a] ?? 99;
      const rb = JOB_LEVEL_SORT[b] ?? 99;
      return ra !== rb ? ra - rb : a.localeCompare(b);
    });
    const locations = Array.from(new Set(records.map((r) => r.Location))).sort();
    const workModes = Array.from(new Set(records.map((r) => r.Work_Mode))).sort();
    return { departments, jobLevels, locations, workModes };
  }, [records]);

  const analytics = useMemo(() => computeAnalytics(records, filters), [records, filters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.department !== 'All') count++;
    if (filters.jobLevel !== 'All') count++;
    if (filters.location !== 'All') count++;
    if (filters.workMode !== 'All') count++;
    if (filters.attritionType !== 'All') count++;
    if (filters.exitDateStart !== '') count++;
    if (filters.exitDateEnd !== '') count++;
    return count;
  }, [filters]);

  const activeModuleLabel = useMemo(
    () => NAV_ITEMS.find((item) => item.id === activePage)?.label ?? 'Executive Overview',
    [activePage]
  );

  const handleFilterChange = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleImportCsvText = useCallback((csvText: string, fileName: string) => {
    const parsed = parseHrCsv(csvText, fileName, false);
    if (!parsed.ok || !parsed.meta) {
      return { ok: false, error: parsed.error ?? 'Failed to parse CSV file.' };
    }
    setRecords(parsed.records);
    setMeta(parsed.meta);
    setFilters(INITIAL_FILTERS);
    return {
      ok: true,
      recordCount: parsed.records.length,
      warnings: parsed.warnings,
    };
  }, []);

  const handleResetToDefaultDataset = useCallback(() => {
    const fresh = loadDefaultDataset();
    setRecords(fresh.records);
    setMeta(fresh.meta);
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleExportFilteredCsv = useCallback(() => {
    const exportList = analytics.hasExitScopeFilter
      ? analytics.scopedExitRecords
      : analytics.populationRecords;
    downloadFilteredCsv(exportList, analytics.hasExitScopeFilter ? 'scoped_exits' : 'workforce');
  }, [analytics]);

  const handleExportStoryBrief = useCallback(() => {
    downloadContextInsightActionBrief(analytics, filters, meta);
  }, [analytics, filters, meta]);

  const handlePrintReport = useCallback(() => {
    triggerPrintExecutiveSummary();
  }, []);

  const handleSignOutClick = useCallback(() => {
    setActivePage('overview');
    setFiltersOpen(false);
    void onSignOut();
  }, [onSignOut]);

  const userSummary = {
    displayName: user.displayName || user.email?.split('@')[0] || 'HR Leader',
    email: user.email || 'Signed in with Google',
    photoURL: user.photoURL,
  };

  return (
    <div className="min-h-screen text-[#1E1B4B]">
      <div className="flex min-h-screen">
        <Sidebar
          activePage={activePage}
          onSelectPage={setActivePage}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          datasetCount={meta.recordCount}
          fileName={meta.fileName}
          user={userSummary}
          onSignOut={handleSignOutClick}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            meta={meta}
            activeModuleLabel={activeModuleLabel}
            activeFilterCount={activeFilterCount}
            filtersOpen={filtersOpen}
            onToggleFilters={() => setFiltersOpen((prev) => !prev)}
            onOpenMobileNav={() => setMobileNavOpen(true)}
            onOpenUploadModal={() => setUploadModalOpen(true)}
            onOpenSummaryGenerator={() => setSummaryModalOpen(true)}
            onResetFilters={handleResetFilters}
            onExportFilteredCsv={handleExportFilteredCsv}
            onExportStoryBrief={handleExportStoryBrief}
            onPrintReport={handlePrintReport}
          />

          <FilterBar
            open={filtersOpen}
            filters={filters}
            options={filterOptions}
            minExitDate={meta.minExitDate}
            maxExitDate={meta.maxExitDate}
            populationCount={analytics.populationRecords.length}
            scopedExitsCount={analytics.scopedExitRecords.length}
            hasExitScopeFilter={analytics.hasExitScopeFilter}
            onChangeFilter={handleFilterChange}
            onResetFilters={handleResetFilters}
          />

          <main className="no-print mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePage}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {activePage === 'overview' && (
                  <ExecutiveOverview
                    analytics={analytics}
                    onResetFilters={handleResetFilters}
                    onNavigate={setActivePage}
                    onOpenSummaryGenerator={() => setSummaryModalOpen(true)}
                    onPrintReport={handlePrintReport}
                  />
                )}

                {activePage === 'attrition-analysis' && (
                  <AttritionAnalysis analytics={analytics} onResetFilters={handleResetFilters} />
                )}

                {activePage === 'workforce-insights' && (
                  <WorkforceInsights analytics={analytics} onResetFilters={handleResetFilters} />
                )}

                {activePage === 'performance-retention' && (
                  <PerformanceRetention analytics={analytics} onResetFilters={handleResetFilters} />
                )}

                {activePage === 'exit-analysis' && (
                  <ExitAnalysis analytics={analytics} onResetFilters={handleResetFilters} />
                )}

                {activePage === 'action-plan' && (
                  <HrActionPlan
                    analytics={analytics}
                    onResetFilters={handleResetFilters}
                    onExportStoryBrief={handleExportStoryBrief}
                    onPrintReport={handlePrintReport}
                  />
                )}

                {activePage === 'data-explorer' && (
                  <DataExplorer
                    analytics={analytics}
                    onResetFilters={handleResetFilters}
                    onExportCsv={downloadFilteredCsv}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="no-print border-t-2 border-[#1E1B4B] bg-[#FFFDF7]/90 px-4 py-3.5 text-xs font-medium text-slate-600 backdrop-blur-xs sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#1E1B4B]">
                AttritionLens — Quirky HR Story Desk · Period: {meta.reportingPeriodLabel}
              </span>
              <span>
                3D client-side analytics · Organisational decision support only
              </span>
            </div>
          </footer>
        </div>
      </div>

      {/* Print-Only Boardroom PDF Report */}
      <PrintSummaryView analytics={analytics} filters={filters} meta={meta} />

      {/* CSV Upload Modal */}
      <CsvUploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onImportCsvText={handleImportCsvText}
        onResetToDefault={handleResetToDefaultDataset}
        isDefaultDataset={meta.isDefault}
        currentFileName={meta.fileName}
      />

      {/* Executive Summary Generator Modal */}
      <ExecutiveSummaryModal
        open={summaryModalOpen}
        onClose={() => setSummaryModalOpen(false)}
        analytics={analytics}
        filters={filters}
        meta={meta}
        onDownloadBrief={handleExportStoryBrief}
      />
    </div>
  );
};

export default AuthenticatedWorkspace;
