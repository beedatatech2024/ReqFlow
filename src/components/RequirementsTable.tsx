import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  ExternalLink,
  Pencil,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { Requirement } from '@/lib/store';
import { AssignmentBadge, StatusBadge } from './Badges';
import { SearchablePicker } from './Dropdowns';

export type SortKey =
  | 'id'
  | 'date'
  | 'reqStatus'
  | 'client'
  | 'role'
  | 'jobId'
  | 'to'
  | 'subject'
  | 'assignedTo'
  | 'assignmentStatus';

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${m}/${d}/${y}`;
}

function SortableHeader({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: {
  label: string;
  sortKey: SortKey;
  sort: { key: SortKey; dir: 'asc' | 'desc' };
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const active = sort.key === sortKey;
  const Icon = active ? (sort.dir === 'asc' ? ChevronUp : ChevronDown) : ChevronsUpDown;
  return (
    <th scope="col" className={`whitespace-nowrap px-3 py-2.5 text-left ${className ?? ''}`}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide ${
          active ? 'text-navy-700' : 'text-slate-500 hover:text-slate-700'
        }`}
        aria-label={`Sort by ${label}`}
      >
        {label}
        <Icon size={13} />
      </button>
    </th>
  );
}

function AssignPopover({
  requirement,
  team,
  onAssign,
  onUnassign,
  onAddNew,
  onClose,
}: {
  requirement: Requirement;
  team: string[];
  onAssign: (name: string) => void;
  onUnassign: () => void;
  onAddNew: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute right-0 top-full z-30 mt-1"
      role="dialog"
      aria-label={`Assign requirement ${requirement.id}`}
    >
      <SearchablePicker
        options={team}
        onSelect={(name) => {
          onAssign(name);
          onClose();
        }}
        onAddNew={onAddNew}
        onUnassign={
          requirement.assignmentStatus === 'Assigned'
            ? () => {
                onUnassign();
                onClose();
              }
            : undefined
        }
        placeholder="Search team members"
        addNewLabel="Add new person"
        unassignLabel="Unassign"
      />
    </div>
  );
}

function ActionsCell({
  requirement,
  team,
  onAssign,
  onUnassign,
  onAddNew,
  onEdit,
  onDelete,
}: {
  requirement: Requirement;
  team: string[];
  onAssign: (id: number, name: string) => void;
  onUnassign: (id: number) => void;
  onAddNew: () => void;
  onEdit: (r: Requirement) => void;
  onDelete: (r: Requirement) => void;
}) {
  const [assignOpen, setAssignOpen] = useState(false);

  const iconBtn =
    'rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-700 focus-visible:bg-slate-100';

  return (
    <div className="relative flex items-center gap-0.5">
      <div className="relative">
        <button
          type="button"
          className={iconBtn}
          aria-label={`Assign requirement ${requirement.id}`}
          aria-expanded={assignOpen}
          onClick={() => setAssignOpen((o) => !o)}
        >
          <UserPlus size={15} />
        </button>
        {assignOpen && (
          <AssignPopover
            requirement={requirement}
            team={team}
            onAssign={(name) => onAssign(requirement.id, name)}
            onUnassign={() => onUnassign(requirement.id)}
            onAddNew={onAddNew}
            onClose={() => setAssignOpen(false)}
          />
        )}
      </div>
      <button type="button" className={iconBtn} aria-label={`Edit requirement ${requirement.id}`} onClick={() => onEdit(requirement)}>
        <Pencil size={15} />
      </button>
      <button type="button" className={`${iconBtn} hover:text-red-600`} aria-label={`Delete requirement ${requirement.id}`} onClick={() => onDelete(requirement)}>
        <Trash2 size={15} />
      </button>
    </div>
  );
}

export function RequirementsTable({
  rows,
  sort,
  onSort,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  team,
  onAssign,
  onUnassign,
  onAddNewPerson,
  onEdit,
  onDelete,
}: {
  rows: Requirement[];
  sort: { key: SortKey; dir: 'asc' | 'desc' };
  onSort: (key: SortKey) => void;
  selectedIds: Set<number>;
  onToggleSelect: (id: number) => void;
  onToggleSelectAll: (checked: boolean) => void;
  team: string[];
  onAssign: (id: number, name: string) => void;
  onUnassign: (id: number) => void;
  onAddNewPerson: () => void;
  onEdit: (r: Requirement) => void;
  onDelete: (r: Requirement) => void;
}) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = useMemo(
    () => rows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [rows, safePage],
  );

  useEffect(() => {
    setPage(1);
  }, [rows]);

  const allOnPageSelected =
    pageRows.length > 0 && pageRows.every((r) => selectedIds.has(r.id));
  const someOnPageSelected = pageRows.some((r) => selectedIds.has(r.id));

  if (rows.length === 0) {
    return (
      <div className="rounded-xl bg-white p-12 text-center shadow-sm">
        <p className="text-base font-medium text-slate-600">No requirements found</p>
        <p className="mt-1 text-sm text-slate-400">
          Try adjusting your filters, import an Excel file, or add a requirement manually.
        </p>
      </div>
    );
  }

  const cell = 'px-3 py-2.5 align-top text-sm text-slate-700';
  const iconBtn =
    'rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-700 focus-visible:bg-slate-100';

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1200px] border-collapse">
          <thead className="sticky top-0 z-10 bg-navy-700 text-white shadow-sm">
            <tr>
              <th scope="col" className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  aria-label="Select all on this page"
                  checked={allOnPageSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = !allOnPageSelected && someOnPageSelected;
                  }}
                  onChange={(e) => onToggleSelectAll(e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded border-slate-300"
                />
              </th>
              <SortableHeader label="#" sortKey="id" sort={sort} onSort={onSort} />
              <SortableHeader label="Date" sortKey="date" sort={sort} onSort={onSort} />
              <SortableHeader label="Req Status" sortKey="reqStatus" sort={sort} onSort={onSort} />
              <SortableHeader label="Client" sortKey="client" sort={sort} onSort={onSort} />
              <SortableHeader label="Role" sortKey="role" sort={sort} onSort={onSort} />
              <SortableHeader label="Job ID" sortKey="jobId" sort={sort} onSort={onSort} />
              <SortableHeader label="To" sortKey="to" sort={sort} onSort={onSort} />
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-200">
                CC
              </th>
              <SortableHeader label="Subject" sortKey="subject" sort={sort} onSort={onSort} />
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-200">
                Message Preview
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-200">
                Gmail
              </th>
              <SortableHeader label="Assigned To" sortKey="assignedTo" sort={sort} onSort={onSort} />
              <SortableHeader label="Assignment" sortKey="assignmentStatus" sort={sort} onSort={onSort} />
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-200">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((r) => {
              const selected = selectedIds.has(r.id);
              return (
                <tr
                  key={r.id}
                  className={selected ? 'bg-navy-50' : 'bg-white hover:bg-slate-50'}
                >
                  <td className={cell}>
                    <input
                      type="checkbox"
                      aria-label={`Select requirement ${r.id}`}
                      checked={selected}
                      onChange={() => onToggleSelect(r.id)}
                      className="h-4 w-4 cursor-pointer rounded border-slate-300"
                    />
                  </td>
                  <td className={`${cell} font-medium text-slate-500`}>{r.id}</td>
                  <td className={`${cell} whitespace-nowrap`}>{formatDate(r.date)}</td>
                  <td className={cell}>
                    <StatusBadge status={r.reqStatus} />
                  </td>
                  <td className={`${cell} whitespace-nowrap font-medium`}>{r.client || '—'}</td>
                  <td className={`${cell} min-w-[12rem]`}>{r.role || '—'}</td>
                  <td className={`${cell} whitespace-nowrap`}>{r.jobId || '—'}</td>
                  <td className={`${cell} max-w-[10rem] truncate`}>{r.to || '—'}</td>
                  <td className={`${cell} max-w-[8rem] truncate text-slate-500`}>{r.cc || '—'}</td>
                  <td className={`${cell} min-w-[12rem] max-w-[16rem]`}>
                    <span className="line-clamp-2">{r.subject || '—'}</span>
                  </td>
                  <td className={`${cell} min-w-[14rem] max-w-[20rem]`}>
                    <span
                      className={expandedId === r.id ? 'whitespace-pre-wrap' : 'line-clamp-2 cursor-pointer'}
                      title={r.messagePreview}
                      onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
                      role={r.messagePreview ? 'button' : undefined}
                      tabIndex={r.messagePreview ? 0 : undefined}
                      onKeyDown={(e) => {
                        if (r.messagePreview && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          setExpandedId(expandedId === r.id ? null : r.id);
                        }
                      }}
                    >
                      {r.messagePreview || '—'}
                    </span>
                  </td>
                  <td className={cell}>
                    {r.gmailLink ? (
                      <a
                        href={r.gmailLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-navy-50 px-2 py-1 text-xs font-semibold text-navy-700 hover:bg-navy-100"
                      >
                        Open <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className={`${cell} whitespace-nowrap`}>{r.assignedTo || '—'}</td>
                  <td className={cell}>
                    <AssignmentBadge requirement={r} />
                  </td>
                  <td className={cell}>
                    <ActionsCell
                      requirement={r}
                      team={team}
                      onAssign={onAssign}
                      onUnassign={onUnassign}
                      onAddNew={onAddNewPerson}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
        <p className="text-sm text-slate-500">
          Page {safePage} of {pageCount}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={iconBtn}
            disabled={safePage <= 1}
            onClick={() => setPage(safePage - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className={iconBtn}
            disabled={safePage >= pageCount}
            onClick={() => setPage(safePage + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
