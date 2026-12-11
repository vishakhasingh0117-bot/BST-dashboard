import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Search } from 'lucide-react';
import { AnalyticsSummary, EmployeeRecord } from '../types/hr';
import { formatCurrencyLakh, formatDateDisplay } from '../utils/formatters';
import { EmptyFilterState } from '../components/EmptyFilterState';

interface DataExplorerProps {
  analytics: AnalyticsSummary;
  onResetFilters: () => void;
  onExportCsv: (records: EmployeeRecord[], label: string) => void;
}

type SortKey =
  | 'Employee_ID'
  | 'Department'
  | 'Job_Level'
  | 'Location'
  | 'Tenure_Years'
  | 'Annual_CTC_Lakh'
  | 'Overtime'
  | 'Job_Satisfaction'
  | 'Work_Life_Balance'
  | 'Performance_Rating'
  | 'Attrition'
  | 'Exit_Type'
  | 'Exit_Reason';

const PAGE_SIZE = 25;

export const DataExplorer: React.FC<DataExplorerProps> = ({
  analytics,
  onResetFilters,
  onExportCsv,
}) => {
  const { populationRecords, scopedExitRecords, hasExitScopeFilter } = analytics;

  const [searchId, setSearchId] = useState('');
  const [viewMode, setViewMode] = useState<'auto' | 'all' | 'exits'>('auto');
  const [sortKey, setSortKey] = useState<SortKey>('Employee_ID');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const effectiveMode = viewMode === 'auto' ? (hasExitScopeFilter ? 'exits' : 'all') : viewMode;

  const sourceRecords = useMemo(() => {
    return effectiveMode === 'exits' ? scopedExitRecords : populationRecords;
  }, [effectiveMode, scopedExitRecords, populationRecords]);

  const searchedRecords = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    if (!q) return sourceRecords;
    return sourceRecords.filter((r) => r.Employee_ID.toLowerCase().includes(q));
  }, [sourceRecords, searchId]);

  const sortedRecords = useMemo(() => {
    const copy = [...searchedRecords];
    copy.sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (valA === null || valA === '') return 1;
      if (valB === null || valB === '') return -1;
      let cmp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [searchedRecords, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRecords = sortedRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 text-slate-400" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-indigo-600" />
    ) : (
      <ArrowDown className="h-3 w-3 text-indigo-600" />
    );
  };

  if (populationRecords.length === 0) {
    return <EmptyFilterState onResetFilters={onResetFilters} />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="card-3d-surface rounded-2xl border border-slate-200 bg-white"
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchId}
              onChange={(e) => {
                setSearchId(e.target.value);
                setPage(1);
              }}
              placeholder="Search Employee_ID (e.g. EMP0024)"
              aria-label="Search employees by Employee ID"
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setViewMode('all');
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                effectiveMode === 'all'
                  ? 'bg-gradient-to-r from-[#4F46E5] to-[#0D9488] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Population ({populationRecords.length.toLocaleString('en-IN')})
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('exits');
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                effectiveMode === 'exits'
                  ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Exits ({scopedExitRecords.length.toLocaleString('en-IN')})
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onExportCsv(sortedRecords, effectiveMode === 'exits' ? 'exits' : 'workforce')}
          disabled={sortedRecords.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#0D9488] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 disabled:opacity-40 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export Filtered CSV ({sortedRecords.length.toLocaleString('en-IN')})</span>
        </button>
      </div>

      {/* Record count strip */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-2.5 text-xs text-slate-600">
        <span className="tabular-nums">
          Showing {pageRecords.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
          {(safePage - 1) * PAGE_SIZE + pageRecords.length} of{' '}
          <strong className="text-slate-900">{sortedRecords.length.toLocaleString('en-IN')}</strong>{' '}
          matching records
        </span>
        <span className="tabular-nums">
          Page {safePage} of {totalPages}
        </span>
      </div>

      {pageRecords.length === 0 ? (
        <div className="px-6 py-12 text-center text-xs text-slate-500">
          No employee records matched your search query "{searchId}".
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                {(
                  [
                    ['Employee_ID', 'Employee ID', 'left'],
                    ['Department', 'Department', 'left'],
                    ['Job_Level', 'Job Level', 'left'],
                    ['Location', 'Location', 'left'],
                    ['Tenure_Years', 'Tenure', 'right'],
                    ['Annual_CTC_Lakh', 'Annual CTC', 'right'],
                    ['Overtime', 'Overtime', 'left'],
                    ['Job_Satisfaction', 'Job Sat', 'right'],
                    ['Work_Life_Balance', 'WLB', 'right'],
                    ['Performance_Rating', 'Perf', 'right'],
                    ['Attrition', 'Attrition', 'left'],
                    ['Exit_Type', 'Exit Type', 'left'],
                    ['Exit_Reason', 'Exit Reason', 'left'],
                  ] as [SortKey, string, 'left' | 'right'][]
                ).map(([key, label, align]) => (
                  <th key={key} className="px-3.5 py-3 font-semibold whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort(key)}
                      className={`inline-flex items-center gap-1 hover:text-slate-900 ${
                        align === 'right' ? 'ml-auto flex-row-reverse' : ''
                      }`}
                    >
                      <span>{label}</span>
                      {renderSortIcon(key)}
                    </button>
                  </th>
                ))}
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Exit Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRecords.map((rec) => (
                <tr key={rec.Employee_ID} className="hover:bg-indigo-50/40 transition-colors">
                  <td className="px-3.5 py-2.5 font-mono-tabular font-semibold text-indigo-700 whitespace-nowrap">
                    {rec.Employee_ID}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-800 whitespace-nowrap">{rec.Department}</td>
                  <td className="px-3.5 py-2.5 text-slate-700 whitespace-nowrap">{rec.Job_Level}</td>
                  <td className="px-3.5 py-2.5 text-slate-700 whitespace-nowrap">{rec.Location}</td>
                  <td className="px-3.5 py-2.5 text-right font-mono-tabular text-slate-700 whitespace-nowrap">
                    {rec.Tenure_Years !== null ? `${rec.Tenure_Years.toFixed(1)}y` : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-tabular text-slate-800 whitespace-nowrap">
                    {formatCurrencyLakh(rec.Annual_CTC_Lakh)}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700 whitespace-nowrap">{rec.Overtime}</td>
                  <td className="px-3.5 py-2.5 text-right font-mono-tabular text-slate-700">
                    {rec.Job_Satisfaction ?? '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-tabular text-slate-700">
                    {rec.Work_Life_Balance ?? '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-tabular text-slate-700">
                    {rec.Performance_Rating ?? '—'}
                  </td>
                  <td
                    className={`px-3.5 py-2.5 font-semibold whitespace-nowrap ${
                      rec.Attrition === 'Yes' ? 'text-rose-600' : 'text-teal-700'
                    }`}
                  >
                    {rec.Attrition === 'Yes' ? 'Exited' : 'Active'}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700 whitespace-nowrap">
                    {rec.Exit_Type || '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700 whitespace-nowrap">
                    {rec.Exit_Reason || '—'}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                    {formatDateDisplay(rec.Exit_Date)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3.5 text-xs">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <span className="font-mono-tabular text-slate-600">
          Page {safePage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          className="rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </motion.div>
  );
};
