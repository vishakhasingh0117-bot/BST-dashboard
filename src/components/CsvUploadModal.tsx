import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import { REQUIRED_COLUMNS } from '../utils/csvParser';

interface CsvUploadModalProps {
  open: boolean;
  onClose: () => void;
  onImportCsvText: (text: string, fileName: string) => {
    ok: boolean;
    error?: string;
    recordCount?: number;
    warnings?: string[];
  };
  onResetToDefault: () => void;
  isDefaultDataset: boolean;
  currentFileName: string;
}

export const CsvUploadModal: React.FC<CsvUploadModalProps> = ({
  open,
  onClose,
  onImportCsvText,
  onResetToDefault,
  isDefaultDataset,
  currentFileName,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  if (!open) return null;

  const processFile = (file: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setWarnings([]);

    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setErrorMsg('Please upload a valid .csv file.');
      return;
    }

    setLoading(true);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportCsvText(content, file.name);
      setLoading(false);

      if (!result.ok) {
        setErrorMsg(result.error ?? 'Unable to parse CSV file.');
      } else {
        setSuccessMsg(
          `Successfully imported ${(result.recordCount ?? 0).toLocaleString('en-IN')} employee records from ${file.name}.`
        );
        setWarnings(result.warnings ?? []);
      }
    };
    reader.onerror = () => {
      setLoading(false);
      setErrorMsg('Failed to read the selected file. Please check file permissions and try again.');
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="csv-modal-title" className="font-display text-base font-semibold text-slate-900">
              Import HR Attrition Dataset
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Currently active: {currentFileName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) processFile(file);
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              dragging
                ? 'border-[#0B1F3A] bg-slate-50'
                : 'border-slate-300 bg-slate-50/50 hover:border-slate-400'
            }`}
          >
            <FileSpreadsheet className="h-8 w-8 text-[#0B1F3A]" />
            <p className="mt-3 text-sm font-medium text-slate-900">
              {loading ? 'Validating and parsing CSV records...' : 'Drop a CSV file here, or browse'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              All calculations run locally in your browser. No data leaves your device.
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => inputRef.current?.click()}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white hover:bg-[#13325C] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Select CSV File</span>
            </button>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <div className="font-semibold">Import Validation Error</div>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 p-3.5 text-xs text-teal-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <div>
                <div className="font-semibold">Dataset Updated</div>
                <p className="mt-0.5">{successMsg}</p>
                {warnings.length > 0 && (
                  <ul className="mt-1 list-disc pl-4 text-teal-800">
                    {warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Required Schema Reference */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-xs font-semibold text-slate-800">
              Required CSV Columns ({REQUIRED_COLUMNS.length})
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              {REQUIRED_COLUMNS.join(', ')}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Blank Exit_Date, Exit_Type, and Exit_Reason fields are supported for active employees (Attrition = No).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-3.5">
          <button
            type="button"
            disabled={isDefaultDataset}
            onClick={() => {
              onResetToDefault();
              setErrorMsg(null);
              setWarnings([]);
              setSuccessMsg('Restored default bundled dataset (1,200 employee records).');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${
              isDefaultDataset
                ? 'cursor-not-allowed border-slate-200 text-slate-400'
                : 'border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to Default Dataset</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
