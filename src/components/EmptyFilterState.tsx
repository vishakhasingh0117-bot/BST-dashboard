import React from 'react';
import { FilterX } from 'lucide-react';

interface EmptyFilterStateProps {
  title?: string;
  description?: string;
  onResetFilters: () => void;
}

export const EmptyFilterState: React.FC<EmptyFilterStateProps> = ({
  title = 'No employee records match your active filters',
  description = 'Try clearing one or more filter selections to restore workforce comparisons and charts.',
  onResetFilters,
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
        <FilterX className="h-5 w-5" />
      </div>
      <h3 className="mt-4 font-display text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
      <button
        type="button"
        onClick={onResetFilters}
        className="mt-5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white hover:bg-[#13325C]"
      >
        Reset All Filters
      </button>
    </div>
  );
};
