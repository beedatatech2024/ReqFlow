// Central data access layer for ReqFlow.
// All persistence goes through localStorage here so it can later be swapped for Supabase.

export type ReqStatus =
  | 'ON HOLD'
  | 'CLOSED'
  | 'STILL OPEN'
  | 'BACK OPEN'
  | 'NEW'
  | 'OPEN'
  | 'Notes'
  | string;

export type AssignmentStatus = 'Unassigned' | 'Assigned';

export interface Requirement {
  id: number;
  date: string; // YYYY-MM-DD
  reqStatus: ReqStatus;
  client: string;
  role: string;
  jobId: string;
  to: string;
  cc: string;
  subject: string;
  messagePreview: string;
  gmailLink: string;
  assignedTo: string;
  assignmentStatus: AssignmentStatus;
  assignedDate?: string; // YYYY-MM-DD, when last assigned
}

export interface RequirementInput {
  date: string;
  reqStatus: string;
  client: string;
  role: string;
  jobId: string;
  to: string;
  cc: string;
  subject: string;
  messagePreview: string;
  gmailLink: string;
  assignedTo?: string;
  assignmentStatus?: AssignmentStatus;
  assignedDate?: string;
}

const REQUIREMENTS_KEY = 'reqflow.requirements.v1';
const TEAM_KEY = 'reqflow.team.v1';
const SEEDED_KEY = 'reqflow.seeded.v1';

export const DEFAULT_TEAM = [
  'Michael Posta',
  'James Noland',
  'Josh Howell',
  'Kayla Roche',
  'Mckenzie Miller',
  'David Warner',
  'Charles Peiffer',
  'John Stevenson',
];

export const STATUS_OPTIONS = [
  'NEW',
  'OPEN',
  'STILL OPEN',
  'BACK OPEN',
  'ON HOLD',
  'CLOSED',
  'Notes',
];

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---------- Requirements ----------

export function loadRequirements(): Requirement[] {
  return readJSON<Requirement[]>(REQUIREMENTS_KEY, []);
}

export function saveRequirements(rows: Requirement[]): void {
  writeJSON(REQUIREMENTS_KEY, rows);
}

export function nextId(rows: Requirement[]): number {
  return rows.reduce((max, r) => Math.max(max, r.id), 0) + 1;
}

export function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function createRequirement(
  rows: Requirement[],
  input: RequirementInput,
): Requirement {
  const assigned = input.assignedTo?.trim() ?? '';
  const requirement: Requirement = {
    id: nextId(rows),
    date: input.date,
    reqStatus: input.reqStatus,
    client: input.client,
    role: input.role,
    jobId: input.jobId,
    to: input.to,
    cc: input.cc,
    subject: input.subject,
    messagePreview: input.messagePreview,
    gmailLink: input.gmailLink,
    assignedTo: assigned,
    assignmentStatus: assigned ? 'Assigned' : 'Unassigned',
    assignedDate: assigned ? todayISO() : undefined,
  };
  return requirement;
}

// Duplicate detection: subject + date + to
export function dedupeKey(r: {
  subject: string;
  date: string;
  to: string;
}): string {
  return `${(r.subject ?? '').trim().toLowerCase()}|${(r.date ?? '').trim()}|${(
    r.to ?? ''
  )
    .trim()
    .toLowerCase()}`;
}

export interface ImportResult {
  imported: Requirement[];
  skipped: number;
  all: Requirement[];
}

export function mergeImported(
  existing: Requirement[],
  incoming: Requirement[],
): ImportResult {
  const seen = new Set(existing.map(dedupeKey));
  const added: Requirement[] = [];
  for (const row of incoming) {
    const key = dedupeKey(row);
    if (seen.has(key)) continue;
    seen.add(key);
    added.push(row);
  }
  return { imported: added, skipped: incoming.length - added.length, all: [...added, ...existing] };
}

// First-launch sample row; removed automatically after the first real import.
export const SAMPLE_REQUIREMENT: Requirement = {
  id: 1,
  date: todayISO(),
  reqStatus: 'STILL OPEN',
  client: 'Sample Client',
  role: 'Senior Java Developer',
  jobId: 'BHSG-1001',
  to: 'katie.scheleski@bhsg.com',
  cc: '',
  subject: 'New requirement – Senior Java Developer',
  messagePreview:
    'This is a sample row so you can see the layout. Import your Excel file of Katie Scheleski emails and this row will be removed automatically.',
  gmailLink: '',
  assignedTo: '',
  assignmentStatus: 'Unassigned',
};

export function initialRequirements(): Requirement[] {
  const existing = loadRequirements();
  if (existing.length > 0 || readJSON<boolean>(SEEDED_KEY, false)) {
    return existing;
  }
  writeJSON(SEEDED_KEY, true);
  saveRequirements([SAMPLE_REQUIREMENT]);
  return [SAMPLE_REQUIREMENT];
}

// ---------- Team ----------

export function loadTeam(): string[] {
  return readJSON<string[]>(TEAM_KEY, DEFAULT_TEAM);
}

export function saveTeam(team: string[]): void {
  writeJSON(TEAM_KEY, team);
}

// ---------- Derived helpers ----------

export function distinctValues(rows: Requirement[], key: keyof Requirement): string[] {
  const set = new Set<string>();
  for (const r of rows) {
    const v = String(r[key] ?? '').trim();
    if (v) set.add(v);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function requirementMatchesFilters(
  r: Requirement,
  opts: {
    dateFrom: string;
    dateTo: string;
    clients: string[];
    statuses: string[];
    assignment: 'All' | 'Assigned' | 'Unassigned';
    search: string;
  },
): boolean {
  if (opts.dateFrom && r.date < opts.dateFrom) return false;
  if (opts.dateTo && r.date > opts.dateTo) return false;
  if (opts.clients.length > 0 && !opts.clients.includes(r.client)) return false;
  if (opts.statuses.length > 0 && !opts.statuses.includes(r.reqStatus)) return false;
  if (opts.assignment !== 'All' && r.assignmentStatus !== opts.assignment) return false;
  if (opts.search.trim()) {
    const q = opts.search.trim().toLowerCase();
    const haystack = `${r.role} ${r.jobId} ${r.subject} ${r.messagePreview}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}
