import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Menu,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DatasetMeta } from '../types/hr';
import { formatRefreshTime } from '../utils/formatters';

interface HeaderProps {
  meta: DatasetMeta;
  activeModuleLabel: string;
  activeFilterCount: number;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  onOpenMobileNav: () => void;
  onOpenUploadModal: () => void;
  onOpenSummaryGenerator: () => void;
  onResetFilters: () => void;
  onExportFilteredCsv: () => void;
  onExportStoryBrief: () => void;
  onPrintReport: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  meta,
  activeModuleLabel,
  activeFilterCount,
  filtersOpen,
  onToggleFilters,
  onOpenMobileNav,
  onOpenUploadModal,
  onOpenSummaryGenerator,
  onResetFilters,
  onExportFilteredCsv,
  onExportStoryBrief,
  onPrintReport,
}) => {
  const [exportOpen, setExportOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="no-print sticky top-0 z-30 border-b-2 border-[#1E1B4B] bg-[#FFFDF7]/95 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="sticker-btn-3d inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1E1B4B] bg-white text-[#1E1B4B] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="font-display text-base font-extrabold tracking-tight text-[#1E1B4B] whitespace-nowrap shrink-0 sm:text-lg">
                {activeModuleLabel}
              </span>
              <span className="hidden rounded-lg border border-[#1E1B4B] bg-[#FEF08A] px-2 py-0.5 text-[11px] font-bold text-[#1E1B4B] sm:inline">
                {meta.reportingPeriodLabel}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-600">
              <span>Refreshed {formatRefreshTime(meta.refreshedAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-bold text-violet-700">
                {meta.recordCount.toLocaleString('en-IN')} records
              </span>
              {activeFilterCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''} active
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleFilters}
            className={`sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 ${
              filtersOpen || activeFilterCount > 0
                ? 'bg-[#DDD6FE] text-[#1E1B4B]'
                : 'bg-white text-[#1E1B4B]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={onResetFilters}
            disabled={activeFilterCount === 0}
            className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
              activeFilterCount > 0
                ? 'sticker-btn-3d border-[#1E1B4B] bg-[#FED7AA] text-[#1E1B4B]'
                : 'cursor-not-allowed border-slate-300 bg-slate-100 text-slate-400'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onOpenSummaryGenerator}
            className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-[#FDE047] px-3 py-2 text-xs font-extrabold text-[#1E1B4B] whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Summary</span>
          </button>

          <button
            type="button"
            onClick={onOpenUploadModal}
            className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-[#A7F3D0] px-3 py-2 text-xs font-bold text-[#1E1B4B] whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload CSV</span>
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setExportOpen((prev) => !prev)}
              aria-expanded={exportOpen}
              className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {exportOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl border-2 border-[#1E1B4B] bg-white py-1.5 shadow-[5px_5px_0px_#1E1B4B] z-40">
                <button
                  type="button"
                  onClick={() => {
                    onExportFilteredCsv();
                    setExportOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-amber-50"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="font-bold text-[#1E1B4B]">Download Filtered CSV</div>
                    <div className="text-[11px] text-slate-500">Current workforce slice</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onExportStoryBrief();
                    setExportOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-amber-50"
                >
                  <FileText className="h-4 w-4 text-violet-600 shrink-0" />
                  <div>
                    <div className="font-bold text-[#1E1B4B]">Export Story Briefing</div>
                    <div className="text-[11px] text-slate-500">Context–Insight–Action notes</div>
                  </div>
                </button>
                <div className="my-1 border-t border-slate-200" />
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    setTimeout(() => onPrintReport(), 60);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-amber-50"
                >
                  <Printer className="h-4 w-4 text-rose-600 shrink-0" />
                  <div>
                    <div className="font-bold text-[#1E1B4B]">Print / Save Executive PDF</div>
                    <div className="text-[11px] text-slate-500">Boardroom summary layout</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
