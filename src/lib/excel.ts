import * as XLSX from 'xlsx';
import type { Requirement } from './store';
import { todayISO } from './store';

const SHEET_NAME = 'Katie Scheleski Emails';

export interface ParseResult {
  requirements: Requirement[];
  errors: string[];
}

/** Convert Excel serial dates / strings to YYYY-MM-DD. */
function parseDate(value: unknown): string {
  if (value == null || value === '') return '';
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const raw = String(value).trim();
  // Excel serial number
  if (/^\d{5}(\.\d+)?$/.test(raw)) {
    const serial = Math.round(parseFloat(raw));
    const ms = (serial - 25569) * 86400 * 1000;
    const d = new Date(ms);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  // ISO already
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  // MM/DD/YYYY
  const mdy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (mdy) {
    let year = parseInt(mdy[3], 10);
    if (year < 100) year += 2000;
    return `${year}-${mdy[1].padStart(2, '0')}-${mdy[2].padStart(2, '0')}`;
  }
  // Fallback: parseable date
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '';
}

function pick(row: Record<string, unknown>, candidates: string[]): unknown {
  for (const c of candidates) {
    const key = Object.keys(row).find((k) => k.trim().toLowerCase() === c);
    if (key != null) {
      const v = row[key];
      if (v != null && String(v).trim() !== '') return v;
    }
  }
  return undefined;
}

function str(value: unknown): string {
  return value == null ? '' : String(value).trim();
}

/**
 * Reads an xlsx workbook and returns mapped Requirement rows.
 * Prefers the sheet "Katie Scheleski Emails", falls back to the first sheet.
 * Hyperlink targets for "Open in Gmail" are extracted from cell-level links.
 * Ignores the "Time (ET)" column entirely.
 */
export async function parseWorkbook(file: File): Promise<ParseResult> {
  const errors: string[] = [];
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { cellDates: true, cellStyles: false });

  const sheetName =
    workbook.SheetNames.find((n) => n.trim() === SHEET_NAME) ?? workbook.SheetNames[0];
  if (!sheetName) return { requirements: [], errors: ['The file has no sheets.'] };

  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return { requirements: [], errors: ['Could not read the selected sheet.'] };

  const rowsAsArray = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: true,
  });
  if (rowsAsArray.length === 0) return { requirements: [], errors };

  const headerRow = (rowsAsArray[0] ?? []).map((h) => str(h));
  const colIndex = (name: string): number =>
    headerRow.findIndex((h) => h.toLowerCase() === name.toLowerCase());

  const idx = {
    id: colIndex('#'),
    date: colIndex('Date (ET)'),
    status: colIndex('Status'),
    client: colIndex('Client'),
    role: colIndex('Role'),
    jobId: colIndex('Job ID'),
    to: colIndex('To'),
    cc: colIndex('CC'),
    subject: colIndex('Subject'),
    preview: colIndex('Message preview'),
    gmail: colIndex('Open in Gmail'),
  };
  if (idx.date === -1) {
    errors.push('Could not find a "Date (ET)" column in the sheet.');
    return { requirements: [], errors };
  }

  // Hyperlink map for the "Open in Gmail" column, read from the cell's link target.
  const linkByRow = new Map<number, string>();
  const range = sheet['!ref'];
  if (range) {
    const parsed = XLSX.utils.decode_range(range);
    const gmailCol =
      idx.gmail !== -1 ? idx.gmail : parsed.e.c; // last column fallback
    for (let r = parsed.s.r; r <= parsed.e.r; r++) {
      const cell = sheet[XLSX.utils.encode_cell({ r, c: gmailCol })];
      const link =
        (cell?.l as { Target?: string } | undefined)?.Target ??
        (cell as { hyperlink?: string } | undefined)?.hyperlink;
      if (link && typeof link === 'string' && link.startsWith('http')) {
        linkByRow.set(r, link);
      }
    }
  }

  const requirements: Requirement[] = [];
  for (let i = 1; i < rowsAsArray.length; i++) {
    const rowArr = rowsAsArray[i] ?? [];
    const row: Record<string, unknown> = {};
    headerRow.forEach((h, c) => {
      row[h || `__col${c}`] = rowArr[c] ?? '';
    });

    const date = parseDate(row['Date (ET)']);
    const role = str(row['Role']);
    const client = str(row['Client']);
    if (!date && !role && !client) continue; // empty row

    const gmailFromLink = linkByRow.get(i) ?? '';
    const gmailFromCell = (() => {
      const v = row['Open in Gmail'];
      const s = str(v);
      return s.startsWith('http') ? s : '';
    })();

    const idValue = row['#'];
    const idNum = parseInt(str(idValue).replace(/[^0-9]/g, ''), 10);

    requirements.push({
      id: Number.isFinite(idNum) ? idNum : i,
      date,
      reqStatus: str(row['Status']) || 'NEW',
      client,
      role,
      jobId: str(row['Job ID']),
      to: str(row['To']),
      cc: str(row['CC']),
      subject: str(row['Subject']),
      messagePreview: str(row['Message preview']),
      gmailLink: gmailFromLink || gmailFromCell,
      assignedTo: '',
      assignmentStatus: 'Unassigned',
      });
  }

  // Renumber ids sequentially to be safe
  const withIds = requirements.map((r, i) => ({ ...r, id: i + 1 }));
  return { requirements: withIds, errors };
}

const EXPORT_COLUMNS = [
  'id',
  'date',
  'reqStatus',
  'client',
  'role',
  'jobId',
  'to',
  'cc',
  'subject',
  'messagePreview',
  'gmailLink',
  'assignedTo',
  'assignmentStatus',
] as const;

const EXPORT_HEADERS: Record<(typeof EXPORT_COLUMNS)[number], string> = {
  id: '#',
  date: 'Date (ET)',
  reqStatus: 'Status',
  client: 'Client',
  role: 'Role',
  jobId: 'Job ID',
  to: 'To',
  cc: 'CC',
  subject: 'Subject',
  messagePreview: 'Message preview',
  gmailLink: 'Open in Gmail',
  assignedTo: 'Assigned To',
  assignmentStatus: 'Assignment Status',
};

export function exportToExcel(rows: Requirement[]): void {
  const data = rows.map((r) => {
    const out: Record<string, string | number> = {};
    for (const col of EXPORT_COLUMNS) {
      out[EXPORT_HEADERS[col]] = col === 'date' ? formatDateForExport(r.date) : r[col];
    }
    return out;
  });
  const sheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Katie Scheleski Emails');
  XLSX.writeFile(workbook, `reqflow-export-${todayISO()}.xlsx`);
}

function formatDateForExport(date: string): string {
  if (!date) return '';
  const [y, m, d] = date.split('-');
  if (!y || !m || !d) return date;
  return `${m}/${d}/${y}`;
}
