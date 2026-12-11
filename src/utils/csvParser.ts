import { AttritionStatus, DatasetMeta, EmployeeRecord, ExitType } from '../types/hr';

export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export interface CsvParseResult {
  ok: boolean;
  records: EmployeeRecord[];
  meta?: DatasetMeta;
  error?: string;
  warnings: string[];
}

/**
 * RFC-4180 compliant CSV parser supporting quoted fields, embedded commas,
 * escaped quotes (""), and CRLF / LF line endings.
 */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  // Strip UTF-8 BOM if present
  const cleanText = csvText.charCodeAt(0) === 0xfeff ? csvText.slice(1) : csvText;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.toLowerCase() === 'na' || trimmed.toLowerCase() === 'null') {
    return null;
  }
  const cleaned = trimmed.replace(/[₹,\s]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseExitDate(raw: string): { iso: string; dateObj: Date | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { iso: '', dateObj: null };
  }

  // Support YYYY-MM-DD directly
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    if (!Number.isNaN(dt.getTime())) {
      return { iso: trimmed, dateObj: dt };
    }
  }

  // Fallback for DD/MM/YYYY or MM/DD/YYYY or standard JS date string
  const slashMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slashMatch) {
    const [, first, second, year] = slashMatch;
    const dNum = Number(first);
    const mNum = Number(second);
    // Assume DD/MM/YYYY if first > 12, else try standard
    const month = dNum > 12 ? mNum : dNum;
    const day = dNum > 12 ? dNum : mNum;
    const dt = new Date(Number(year), month - 1, day);
    if (!Number.isNaN(dt.getTime())) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { iso, dateObj: dt };
    }
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return { iso: `${y}-${m}-${d}`, dateObj: new Date(y, parsed.getMonth(), parsed.getDate()) };
  }

  return { iso: '', dateObj: null };
}

function normalizeAttrition(raw: string): AttritionStatus | null {
  const val = raw.trim().toLowerCase();
  if (val === 'yes' || val === 'y' || val === 'true' || val === '1') return 'Yes';
  if (val === 'no' || val === 'n' || val === 'false' || val === '0') return 'No';
  return null;
}

function normalizeExitType(raw: string): ExitType {
  const val = raw.trim().toLowerCase();
  if (!val) return '';
  if (val === 'voluntary') return 'Voluntary';
  if (val === 'involuntary') return 'Involuntary';
  return raw.trim() as ExitType;
}

export function parseHrCsv(
  csvText: string,
  fileName: string,
  isDefault = false
): CsvParseResult {
  if (!csvText || !csvText.trim()) {
    return {
      ok: false,
      records: [],
      warnings: [],
      error: 'The uploaded file is empty. Please select a valid CSV file with employee records.',
    };
  }

  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return {
      ok: false,
      records: [],
      warnings: [],
      error: 'The CSV file must contain a header row and at least one employee data row.',
    };
  }

  const rawHeaders = rows[0].map((h) => h.trim());
  const headerIndexMap = new Map<string, number>();
  rawHeaders.forEach((header, idx) => {
    headerIndexMap.set(header.toLowerCase(), idx);
  });

  const missingColumns: string[] = [];
  const colIndices = {} as Record<(typeof REQUIRED_COLUMNS)[number], number>;

  for (const requiredCol of REQUIRED_COLUMNS) {
    const foundIdx = headerIndexMap.get(requiredCol.toLowerCase());
    if (foundIdx === undefined) {
      missingColumns.push(requiredCol);
    } else {
      colIndices[requiredCol] = foundIdx;
    }
  }

  if (missingColumns.length > 0) {
    return {
      ok: false,
      records: [],
      warnings: [],
      error: `Invalid CSV schema. Missing required column${missingColumns.length > 1 ? 's' : ''}: ${missingColumns.join(', ')}.`,
    };
  }

  const records: EmployeeRecord[] = [];
  const warnings: string[] = [];
  let invalidAttritionRows = 0;
  let invalidExitDateRows = 0;

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const getCell = (col: (typeof REQUIRED_COLUMNS)[number]) => row[colIndices[col]] ?? '';

    const employeeId = getCell('Employee_ID');
    if (!employeeId) {
      continue;
    }

    const attrition = normalizeAttrition(getCell('Attrition'));
    if (!attrition) {
      invalidAttritionRows++;
      continue;
    }

    const rawExitDate = getCell('Exit_Date');
    const parsedExitDate = parseExitDate(rawExitDate);
    if (rawExitDate.trim() !== '' && !parsedExitDate.dateObj) {
      invalidExitDateRows++;
    }

    const exitType = attrition === 'Yes' ? normalizeExitType(getCell('Exit_Type')) : '';
    const exitReason = attrition === 'Yes' ? getCell('Exit_Reason') : '';

    records.push({
      Employee_ID: employeeId,
      Department: getCell('Department') || 'Unassigned',
      Job_Level: getCell('Job_Level') || 'Unspecified',
      Location: getCell('Location') || 'Unspecified',
      Gender: getCell('Gender') || 'Unspecified',
      Age: parseOptionalNumber(getCell('Age')),
      Tenure_Years: parseOptionalNumber(getCell('Tenure_Years')),
      Annual_CTC_Lakh: parseOptionalNumber(getCell('Annual_CTC_Lakh')),
      Work_Mode: getCell('Work_Mode') || 'Unspecified',
      Commute_Minutes: parseOptionalNumber(getCell('Commute_Minutes')),
      Overtime: getCell('Overtime') || 'No',
      Job_Satisfaction: parseOptionalNumber(getCell('Job_Satisfaction')),
      Work_Life_Balance: parseOptionalNumber(getCell('Work_Life_Balance')),
      Manager_Rating: parseOptionalNumber(getCell('Manager_Rating')),
      Performance_Rating: parseOptionalNumber(getCell('Performance_Rating')),
      Years_Since_Promotion: parseOptionalNumber(getCell('Years_Since_Promotion')),
      Training_Hours: parseOptionalNumber(getCell('Training_Hours')),
      Attrition: attrition,
      Exit_Date: attrition === 'Yes' ? parsedExitDate.iso : '',
      Exit_Date_Obj: attrition === 'Yes' ? parsedExitDate.dateObj : null,
      Exit_Type: exitType,
      Exit_Reason: exitReason,
    });
  }

  if (records.length === 0) {
    return {
      ok: false,
      records: [],
      warnings: [],
      error: 'No valid employee records were found in the uploaded CSV. Verify that Attrition contains "Yes" or "No".',
    };
  }

  if (invalidAttritionRows > 0) {
    warnings.push(`${invalidAttritionRows} row(s) skipped due to invalid Attrition values.`);
  }
  if (invalidExitDateRows > 0) {
    warnings.push(`${invalidExitDateRows} row(s) had unrecognised Exit_Date formatting.`);
  }

  const exitDates = records
    .filter((rec) => rec.Attrition === 'Yes' && rec.Exit_Date !== '')
    .map((rec) => rec.Exit_Date)
    .sort();

  const minExitDate = exitDates[0] ?? '2025-04-01';
  const maxExitDate = exitDates[exitDates.length - 1] ?? '2026-03-31';

  const reportingPeriodLabel =
    isDefault || (minExitDate >= '2025-04-01' && maxExitDate <= '2026-03-31')
      ? '1 April 2025 – 31 March 2026'
      : `${minExitDate} – ${maxExitDate}`;

  return {
    ok: true,
    records,
    warnings,
    meta: {
      fileName,
      isDefault,
      recordCount: records.length,
      refreshedAt: new Date().toISOString(),
      reportingPeriodLabel,
      minExitDate,
      maxExitDate,
    },
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeRecordsToCsv(records: EmployeeRecord[]): string {
  const header = REQUIRED_COLUMNS.join(',');
  const lines = records.map((rec) =>
    REQUIRED_COLUMNS.map((col) => escapeCsvCell(rec[col] as string | number | null)).join(',')
  );
  return [header, ...lines].join('\n');
}
