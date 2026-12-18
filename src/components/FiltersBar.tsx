import { RotateCcw, Search } from 'lucide-react';
import { MultiSelect } from './Dropdowns';

export interface Filters {
  dateFrom: string;
  dateTo: string;
  clients: string[];
  statuses: string[];
  assignment: 'All' | 'Assigned' | 'Unassigned';
  search: string;
}

export const EMPTY_FILTERS: Filters = {
  dateFrom: '',
  dateTo: '',
  clients: [],
  statuses: [],
  assignment: 'All',
  search: '',
};

export function FiltersBar({
  filters,
  onChange,
  clientOptions,
  statusOptions,
}: {
  filters: Filters;
  onChange: (f: Filters) => void;
  clientOptions: string[];
  statusOptions: string[];
}) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  const hasActive =
    filters.dateFrom || filters.dateTo || filters.clients.length > 0 ||
    filters.statuses.length > 0 || filters.assignment !== 'All' || filters.search;

  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div>
          <label htmlFor="date-from" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Date from
          </label>
          <input
            id="date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(e) => set({ dateFrom: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="date-to" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Date to
          </label>
          <input
            id="date-to"
            type="date"
            value={filters.dateTo}
            onChange={(e) => set({ dateTo: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <MultiSelect
          label="Client"
          options={clientOptions}
          selected={filters.clients}
          onChange={(clients) => set({ clients })}
          allLabel="All clients"
        />
        <MultiSelect
          label="Status"
          options={statusOptions}
          selected={filters.statuses}
          onChange={(statuses) => set({ statuses })}
          allLabel="All statuses"
        />
        <div>
          <label htmlFor="assignment-filter" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Assignment
          </label>
          <select
            id="assignment-filter"
            value={filters.assignment}
            onChange={(e) => set({ assignment: e.target.value as Filters['assignment'] })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="All">All</option>
            <option value="Assigned">Assigned</option>
            <option value="Unassigned">Unassigned</option>
          </select>
        </div>
        <div>
          <label htmlFor="search-filter" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Search
          </label>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="search-filter"
              type="search"
              value={filters.search}
              onChange={(e) => set({ search: e.target.value })}
              placeholder="Role, job ID, subject, message"
              className="w-full rounded-lg border border-slate-300 py-2 pl-8 pr-3 text-sm"
            />
          </div>
        </div>
      </div>
      {hasActive ? (
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTERS)}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:underline"
        >
          <RotateCcw size={13} /> Reset filters
        </button>
      ) : null}
    </div>
  );
}
