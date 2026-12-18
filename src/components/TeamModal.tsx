import { useState } from 'react';
import { Modal } from './Modal';
import { UserPlus, X } from 'lucide-react';

export function TeamModal({
  team,
  onSave,
  onClose,
}: {
  team: string[];
  onSave: (team: string[]) => void;
  onClose: () => void;
}) {
  const [members, setMembers] = useState<string[]>(team);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const add = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (members.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
      setError('That person is already on the team.');
      return;
    }
    setError('');
    setMembers([...members, trimmed]);
    setName('');
  };

  return (
    <Modal title="Manage team" onClose={onClose}>
      <p className="mb-4 text-sm text-slate-500">
        Team members appear in the assign dropdown for each requirement.
      </p>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <UserPlus size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setError(''); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
            }}
            placeholder="New team member name"
            aria-label="New team member name"
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-navy-500 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={add}
          className="rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
        >
          Add
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
        {members.length === 0 && (
          <li className="px-3 py-3 text-sm text-slate-400">No team members yet.</li>
        )}
        {members.map((m) => (
          <li key={m} className="flex items-center justify-between px-3 py-2">
            <span className="text-sm text-slate-700">{m}</span>
            <button
              type="button"
              aria-label={`Remove ${m}`}
              onClick={() => setMembers(members.filter((x) => x !== m))}
              className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
            >
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onSave(members)}
          className="rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
        >
          Save team
        </button>
      </div>
    </Modal>
  );
}
