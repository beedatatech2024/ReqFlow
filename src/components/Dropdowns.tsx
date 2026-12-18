import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export function MultiSelect({
  label,
  options,
  selected,
  onChange,
  allLabel,
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
  allLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const display =
    selected.length === 0 ? allLabel : selected.length === 1 ? selected[0] : `${selected.length} selected`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex w-full min-w-[9rem] items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-700 hover:border-slate-400"
      >
        <span className="truncate">
          <span className="mr-1 text-xs font-medium uppercase tracking-wide text-slate-400">{label}</span>
          {display}
        </span>
        <ChevronDown size={14} className="shrink-0 text-slate-400" />
      </button>
      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-40 mt-1 max-h-72 w-64 min-w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-xl"
        >
          <button
            type="button"
            role="option"
            aria-selected={selected.length === 0}
            onClick={() => onChange([])}
            className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"
          >
            {allLabel}
            {selected.length === 0 && <Check size={14} className="text-navy-700" />}
          </button>
          {options.map((opt) => {
            const isSelected = selected.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() =>
                  onChange(isSelected ? selected.filter((s) => s !== opt) : [...selected, opt])
                }
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
              >
                <span className="truncate">{opt}</span>
                {isSelected && <Check size={14} className="shrink-0 text-navy-700" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SearchablePicker({
  options,
  onSelect,
  onAddNew,
  onUnassign,
  placeholder,
  addNewLabel,
  unassignLabel,
}: {
  options: string[];
  onSelect: (value: string) => void;
  onAddNew?: () => void;
  onUnassign?: () => void;
  placeholder: string;
  addNewLabel: string;
  unassignLabel: string;
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filtered = options.filter((o) => o.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="w-64 rounded-lg border border-slate-200 bg-white p-2 shadow-xl">
      <div className="relative">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && filtered.length > 0) {
              e.preventDefault();
              onSelect(filtered[0]);
            }
          }}
          placeholder={placeholder}
          className="w-full rounded-md border border-slate-300 py-1.5 pl-8 pr-2 text-sm focus:border-navy-500 focus:outline-none"
        />
      </div>
      <div className="mt-1 max-h-56 overflow-auto">
        {filtered.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onSelect(opt)}
            className="block w-full truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-navy-50"
          >
            {opt}
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="px-2 py-1.5 text-sm text-slate-400">No matches</p>
        )}
      </div>
      {onAddNew && (
        <button
          type="button"
          onClick={onAddNew}
          className="mt-1 block w-full rounded-md px-2 py-1.5 text-left text-sm font-medium text-navy-700 hover:bg-navy-50"
        >
          + {addNewLabel}
        </button>
      )}
      {onUnassign && (
        <button
          type="button"
          onClick={onUnassign}
          className="mt-1 flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <X size={13} /> {unassignLabel}
        </button>
      )}
    </div>
  );
}
