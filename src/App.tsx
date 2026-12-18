import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Plus,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  createRequirement,
  distinctValues,
  initialRequirements,
  loadTeam,
  mergeImported,
  requirementMatchesFilters,
  saveRequirements,
  saveTeam,
  todayISO,
  type Requirement,
  type RequirementInput,
} from '@/lib/store';
import { exportToExcel, parseWorkbook } from '@/lib/excel';
import { EMPTY_FILTERS, FiltersBar, type Filters } from '@/components/FiltersBar';
import { SummaryCards } from '@/components/SummaryCards';
import {
  formatDate,
  RequirementsTable,
  type SortKey,
} from '@/components/RequirementsTable';
import { RequirementFormModal } from '@/components/RequirementFormModal';
import { TeamModal } from '@/components/TeamModal';
import { ConfirmDialog } from '@/components/Modal';
import { ToastStack, useToasts } from '@/components/Toast';

export default function App() {
  const [requirements, setRequirements] = useState<Requirement[]>(initialRequirements);
  const [team, setTeam] = useState<string[]>(loadTeam);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({
    key: 'date',
    dir: 'desc',
  });
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Requirement | null>(null);
  const [teamOpen, setTeamOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Requirement | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [pendingBulkAssign, setPendingBulkAssign] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { toasts, push, dismiss } = useToasts();

  const persist = useCallback((rows: Requirement[]) => {
    setRequirements(rows);
    saveRequirements(rows);
  }, []);

  // Keep the sample row only until the first real import.
  const importedOnce = useRef(false);

  const handleTeamSave = (next: string[]) => {
    setTeam(next);
    saveTeam(next);
    setTeamOpen(false);
    push('success', 'Team updated.');
  };

  const handleAddNewPerson = () => {
    setTeamOpen(true);
    push('info', 'Add the new person to the team, then assign them.');
  };

  const handleImport = async (file: File) => {
    setImporting(true);
    try {
      const { requirements: incoming, errors } = await parseWorkbook(file);
      if (incoming.length === 0) {
        push('error', errors[0] ?? 'No rows found in the file.');
        return;
      }
      const base = importedOnce.current ? requirements : [];
      const { imported, skipped, all } = mergeImported(base, incoming);
      importedOnce.current = true;
      persist(all);
      push('success', `${imported.length} imported, ${skipped} skipped as duplicates.`);
      if (errors.length > 0) push('error', errors[0]);
    } catch {
      push('error', 'Could not read that file. Make sure it is a valid .xlsx workbook.');
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSaveForm = (input: RequirementInput, id?: number) => {
    if (id != null) {
      const existing = requirements.find((r) => r.id === id);
      const assignedTo = input.assignedTo?.trim() ?? '';
      const updated: Requirement = {
        ...(existing as Requirement),
        ...input,
        id,
        assignedTo,
        assignmentStatus: assignedTo ? 'Assigned' : 'Unassigned',
        assignedDate: assignedTo ? existing?.assignedDate ?? todayISO() : undefined,
      };
      persist(requirements.map((r) => (r.id === id ? updated : r)));
      push('success', `Requirement #${id} updated.`);
    } else {
      const created = createRequirement(requirements, input);
      persist([created, ...requirements]);
      push('success', `Requirement #${created.id} added.`);
    }
    setFormOpen(false);
    setEditing(null);
  };

  const assignTo = (id: number, name: string) => {
    persist(
      requirements.map((r) =>
        r.id === id
          ? { ...r, assignedTo: name, assignmentStatus: 'Assigned', assignedDate: todayISO() }
          : r,
      ),
    );
    push('success', `Assigned to ${name}.`);
  };

  const unassign = (id: number) => {
    persist(
      requirements.map((r) =>
        r.id === id ? { ...r, assignedTo: '', assignmentStatus: 'Unassigned', assignedDate: undefined } : r,
      ),
    );
    push('info', 'Requirement unassigned.');
  };

  const bulkAssign = (name: string) => {
    persist(
      requirements.map((r) =>
        selectedIds.has(r.id)
          ? { ...r, assignedTo: name, assignmentStatus: 'Assigned', assignedDate: todayISO() }
          : r,
      ),
    );
    push('success', `${selectedIds.size} requirements assigned to ${name}.`);
    setSelectedIds(new Set());
    setPendingBulkAssign(false);
  };

  const handleDelete = (r: Requirement) => setDeleteTarget(r);

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const snapshot = requirements;
    persist(snapshot.filter((x) => x.id !== deleteTarget.id));
    setSelectedIds((s) => {
      const next = new Set(s);
      next.delete(deleteTarget.id);
      return next;
    });
    push('error', `Requirement #${deleteTarget.id} deleted.`, {
      duration: 5000,
      action: {
        label: 'Undo',
        onClick: () => persist(snapshot),
      },
    });
    setDeleteTarget(null);
  };

  const confirmBulkDelete = () => {
    const ids = selectedIds;
    const snapshot = requirements;
    persist(snapshot.filter((r) => !ids.has(r.id)));
    setSelectedIds(new Set());
    setBulkDeleteOpen(false);
    push('error', `${ids.size} requirements deleted.`, {
      duration: 5000,
      action: {
        label: 'Undo',
        onClick: () => persist(snapshot),
      },
    });
  };

  // Derived data
  const clientOptions = useMemo(() => distinctValues(requirements, 'client'), [requirements]);
  const statusOptions = useMemo(() => distinctValues(requirements, 'reqStatus'), [requirements]);

  const filtered = useMemo(
    () =>
      requirements.filter((r) =>
        requirementMatchesFilters(r, {
          dateFrom: filters.dateFrom,
          dateTo: filters.dateTo,
          clients: filters.clients,
          statuses: filters.statuses,
          assignment: filters.assignment,
          search: filters.search,
        }),
      ),
    [requirements, filters],
  );

  const sorted = useMemo(() => {
    const rows = [...filtered];
    rows.sort((a, b) => {
      const { key, dir } = sort;
      let cmp = 0;
      if (key === 'id') cmp = a.id - b.id;
      else if (key === 'date') cmp = (a.date ?? '').localeCompare(b.date ?? '');
      else {
        const av = String(a[key] ?? '').toLowerCase();
        const bv = String(b[key] ?? '').toLowerCase();
        cmp = av.localeCompare(bv);
      }
      if (cmp === 0 && key !== 'date') cmp = (b.date ?? '').localeCompare(a.date ?? '');
      return dir === 'asc' ? cmp : -cmp;
    });
    return rows;
  }, [filtered, sort]);

  const onSort = (key: SortKey) => {
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    );
  };

  const pageIds = useMemo(() => new Set(sorted.map((r) => r.id)), [sorted]);
  const toggleSelect = (id: number) => {
    setSelectedIds((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const toggleSelectAll = (checked: boolean) => {
    setSelectedIds((s) => {
      const next = new Set(s);
      for (const id of pageIds) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen">
      <header className="bg-navy-700 text-white shadow-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 font-bold">
              RF
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold leading-tight">ReqFlow</h1>
              <p className="truncate text-xs text-navy-200">
                Requirement Tracker · Katie Scheleski emails (BHSG)
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              aria-hidden="true"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImport(f);
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={importing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/20 disabled:opacity-50"
            >
              <Upload size={15} />
              {importing ? 'Importing…' : 'Import Excel'}
            </button>
            <button
              type="button"
              onClick={() => exportToExcel(sorted)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/20"
            >
              <Download size={15} /> Export to Excel
            </button>
            <button
              type="button"
              onClick={() => setTeamOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/20"
            >
              <Users size={15} /> Manage Team
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-navy-900 hover:bg-amber-300"
            >
              <Plus size={15} /> Add Requirement
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-4 px-4 py-6 sm:px-6">
        <SummaryCards rows={filtered} />
        <FiltersBar
          filters={filters}
          onChange={setFilters}
          clientOptions={clientOptions}
          statusOptions={statusOptions}
        />

        {selectedIds.size > 0 && (
          <div className="sticky bottom-0 z-20 flex flex-wrap items-center gap-3 rounded-xl border border-navy-100 bg-navy-700 px-4 py-3 text-white shadow-lg">
            <span className="text-sm font-semibold">
              {selectedIds.size} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingBulkAssign(true);
                }}
                className="rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold hover:bg-white/20"
              >
                Assign selected
              </button>
              <button
                type="button"
                onClick={() => setBulkDeleteOpen(true)}
                className="rounded-lg bg-red-500 px-3 py-1.5 text-sm font-semibold hover:bg-red-600"
              >
                Delete selected
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium hover:bg-white/10"
              >
                <X size={13} /> Clear selection
              </button>
            </div>
          </div>
        )}

        <p className="text-sm text-slate-500">
          Showing {filtered.length} of {requirements.length} requirements
          {(filters.dateFrom || filters.dateTo) &&
            ` · ${filters.dateFrom ? formatDate(filters.dateFrom) : 'beginning'} to ${filters.dateTo ? formatDate(filters.dateTo) : 'today'}`}
        </p>

        <RequirementsTable
          rows={sorted}
          sort={sort}
          onSort={onSort}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          team={team}
          onAssign={assignTo}
          onUnassign={unassign}
          onAddNewPerson={handleAddNewPerson}
          onEdit={(r) => {
            setEditing(r);
            setFormOpen(true);
          }}
          onDelete={handleDelete}
        />
      </main>

      {formOpen && (
        <RequirementFormModal
          editing={editing}
          clientOptions={clientOptions}
          onSave={handleSaveForm}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onAddClient={() => undefined}
        />
      )}

      {teamOpen && <TeamModal team={team} onSave={handleTeamSave} onClose={() => setTeamOpen(false)} />}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete requirement"
          message="Delete this requirement? This cannot be undone."
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {bulkDeleteOpen && (
        <ConfirmDialog
          title={`Delete ${selectedIds.size} requirements`}
          message="Delete the selected requirements? This cannot be undone."
          confirmLabel="Delete all"
          onConfirm={confirmBulkDelete}
          onCancel={() => setBulkDeleteOpen(false)}
        />
      )}

      {pendingBulkAssign && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
          <div role="dialog" aria-modal="true" aria-label="Assign selected requirements" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h2 className="text-base font-semibold text-navy-700">Assign {selectedIds.size} requirements to</h2>
            <div className="mt-3 max-h-64 overflow-auto">
              {team.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => bulkAssign(m)}
                  className="block w-full truncate rounded-md px-2 py-2 text-left text-sm hover:bg-navy-50"
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setPendingBulkAssign(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}
