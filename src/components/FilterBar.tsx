import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FilterState } from '../types/hr';

interface FilterBarProps {
  open: boolean;
  filters: FilterState;
  options: {
    departments: string[];
    jobLevels: string[];
    locations: string[];
    workModes: string[];
  };
  minExitDate: string;
  maxExitDate: string;
  populationCount: number;
  scopedExitsCount: number;
  hasExitScopeFilter: boolean;
  onChangeFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  onResetFilters: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  open,
  filters,
  options,
  minExitDate,
  maxExitDate,
  populationCount,
  scopedExitsCount,
  hasExitScopeFilter,
  onChangeFilter,
  onResetFilters,
}) => {
  const hasAnyFilter =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All' ||
    filters.workMode !== 'All' ||
    filters.attritionType !== 'All' ||
    filters.exitDateStart !== '' ||
    filters.exitDateEnd !== '';

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.section
          key="global-filter-tray"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          aria-label="Global workforce filters"
          className="no-print overflow-hidden border-b-2 border-[#1E1B4B] bg-gradient-to-r from-[#FEF9C3]/75 via-[#FFFDF7] to-[#E0E7FF]/75"
        >
          <div className="px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
              <div>
                <label
                  htmlFor="filter-department"
                  className="mb-1 block text-[11px] font-semibold text-slate-600"
                >
                  Department
                </label>
                <select
                  id="filter-department"
                  value={filters.department}
                  onChange={(e) => onChangeFilter('department', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="All">All Departments</option>
                  {options.departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-job-level"
                  className="mb-1 block text-[11px] font-semibold text-slate-600"
                >
                  Job Level
                </label>
                <select
                  id="filter-job-level"
                  value={filters.jobLevel}
                  onChange={(e) => onChangeFilter('jobLevel', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="All">All Job Levels</option>
                  {options.jobLevels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-location"
                  className="mb-1 block text-[11px] font-semibold text-slate-600"
                >
                  Location
                </label>
                <select
                  id="filter-location"
                  value={filters.location}
                  onChange={(e) => onChangeFilter('location', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="All">All Locations</option>
                  {options.locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-work-mode"
                  className="mb-1 block text-[11px] font-semibold text-slate-600"
                >
                  Work Mode
                </label>
                <select
                  id="filter-work-mode"
                  value={filters.workMode}
                  onChange={(e) => onChangeFilter('workMode', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="All">All Work Modes</option>
                  {options.workModes.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-attrition-type"
                  className="mb-1 block text-[11px] font-semibold text-slate-600"
                >
                  Exit Type Scope
                </label>
                <select
                  id="filter-attrition-type"
                  value={filters.attritionType}
                  onChange={(e) =>
                    onChangeFilter('attritionType', e.target.value as FilterState['attritionType'])
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="All">All Exits (Vol + Invol)</option>
                  <option value="Voluntary">Voluntary Only</option>
                  <option value="Involuntary">Involuntary Only</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-date-start"
                  className="mb-1 block text-[11px] font-semibold text-slate-600"
                >
                  Exit From
                </label>
                <input
                  id="filter-date-start"
                  type="date"
                  value={filters.exitDateStart}
                  min={minExitDate}
                  max={filters.exitDateEnd || maxExitDate}
                  onChange={(e) => onChangeFilter('exitDateStart', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 tabular-nums focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-date-end"
                  className="mb-1 block text-[11px] font-semibold text-slate-600"
                >
                  Exit To
                </label>
                <input
                  id="filter-date-end"
                  type="date"
                  value={filters.exitDateEnd}
                  min={filters.exitDateStart || minExitDate}
                  max={maxExitDate}
                  onChange={(e) => onChangeFilter('exitDateEnd', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 tabular-nums focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-700 tabular-nums">
                  Workforce population: {populationCount.toLocaleString('en-IN')} employees
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  Exits in scope: {scopedExitsCount.toLocaleString('en-IN')}
                </span>
                {hasExitScopeFilter && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-amber-700">
                      Rates reflect filtered exits divided by selected workforce population.
                    </span>
                  </>
                )}
              </div>
              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="text-xs font-semibold text-indigo-700 underline underline-offset-2 hover:text-teal-700"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
};
