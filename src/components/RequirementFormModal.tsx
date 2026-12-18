import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from './Modal';
import { STATUS_OPTIONS, todayISO, type Requirement, type RequirementInput } from '@/lib/store';

const EMPTY: RequirementInput = {
  date: todayISO(),
  reqStatus: 'NEW',
  client: '',
  role: '',
  jobId: '',
  to: '',
  cc: '',
  subject: '',
  messagePreview: '',
  gmailLink: '',
};

const label = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500';
const input =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-500 focus:outline-none';

export function RequirementFormModal({
  editing,
  clientOptions,
  onSave,
  onClose,
  onAddClient,
}: {
  editing: Requirement | null;
  clientOptions: string[];
  onSave: (input: RequirementInput, id?: number) => void;
  onClose: () => void;
  onAddClient: (name: string) => void;
}) {
  const [form, setForm] = useState<RequirementInput>(EMPTY);
  const [statusCustom, setStatusCustom] = useState(false);
  const [newClient, setNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (editing) {
      setForm({
        date: editing.date,
        reqStatus: editing.reqStatus,
        client: editing.client,
        role: editing.role,
        jobId: editing.jobId,
        to: editing.to,
        cc: editing.cc,
        subject: editing.subject,
        messagePreview: editing.messagePreview,
        gmailLink: editing.gmailLink,
        assignedTo: editing.assignedTo,
        assignmentStatus: editing.assignmentStatus,
      });
      setStatusCustom(!STATUS_OPTIONS.includes(editing.reqStatus));
      setNewClient(!clientOptions.includes(editing.client) && editing.client !== '');
    } else {
      setForm(EMPTY);
      setStatusCustom(false);
      setNewClient(false);
    }
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const set = (patch: Partial<RequirementInput>) => setForm((f) => ({ ...f, ...patch }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!form.date) next.date = 'Date is required.';
    if (!form.client.trim()) next.client = 'Client is required.';
    if (!form.role.trim()) next.role = 'Role is required.';
    if (form.gmailLink && !/^https?:\/\//i.test(form.gmailLink.trim()))
      next.gmailLink = 'Link must start with http:// or https://';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const input: RequirementInput = {
      ...form,
      client: form.client.trim(),
      role: form.role.trim(),
      gmailLink: form.gmailLink.trim(),
    };
    onSave(input, editing?.id);
  };

  return (
    <Modal title={editing ? `Edit requirement #${editing.id}` : 'Add requirement'} onClose={onClose} wide>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="f-date" className={label}>Date *</label>
          <input id="f-date" type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} className={input} aria-invalid={!!errors.date} />
          {errors.date && <p className="mt-1 text-xs text-red-600">{errors.date}</p>}
        </div>
        <div>
          <label htmlFor="f-status" className={label}>Req status</label>
          {statusCustom ? (
            <div className="flex gap-2">
              <input
                id="f-status"
                type="text"
                value={form.reqStatus}
                onChange={(e) => set({ reqStatus: e.target.value })}
                className={input}
                placeholder="e.g. Interviewing"
              />
              <button type="button" onClick={() => { setStatusCustom(false); set({ reqStatus: 'NEW' }); }} className="shrink-0 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50">
                List
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <select id="f-status" value={form.reqStatus} onChange={(e) => set({ reqStatus: e.target.value })} className={input}>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button type="button" onClick={() => setStatusCustom(true)} className="shrink-0 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50">
                Custom
              </button>
            </div>
          )}
        </div>
        <div>
          <label htmlFor="f-client" className={label}>Client *</label>
          {newClient ? (
            <div className="flex gap-2">
              <input
                id="f-client"
                type="text"
                value={form.client}
                onChange={(e) => { set({ client: e.target.value }); setNewClientName(e.target.value); }}
                className={input}
                placeholder="New client name"
                aria-invalid={!!errors.client}
              />
              <button type="button" onClick={() => { setNewClient(false); set({ client: '' }); setNewClientName(''); }} className="shrink-0 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50">
                List
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <select
                id="f-client"
                value={form.client}
                onChange={(e) => {
                  if (e.target.value === '__new__') {
                    setNewClient(true);
                    set({ client: '' });
                  } else {
                    setNewClientName('');
                    set({ client: e.target.value });
                  }
                }}
                className={input}
                aria-invalid={!!errors.client}
              >
                <option value="">Select a client…</option>
                {clientOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
                <option value="__new__">+ Add new client…</option>
              </select>
            </div>
          )}
          {errors.client && <p className="mt-1 text-xs text-red-600">{errors.client}</p>}
        </div>
        <div>
          <label htmlFor="f-role" className={label}>Role *</label>
          <input id="f-role" type="text" value={form.role} onChange={(e) => set({ role: e.target.value })} className={input} aria-invalid={!!errors.role} />
          {errors.role && <p className="mt-1 text-xs text-red-600">{errors.role}</p>}
        </div>
        <div>
          <label htmlFor="f-jobid" className={label}>Job ID</label>
          <input id="f-jobid" type="text" value={form.jobId} onChange={(e) => set({ jobId: e.target.value })} className={input} />
        </div>
        <div>
          <label htmlFor="f-to" className={label}>To</label>
          <input id="f-to" type="text" value={form.to} onChange={(e) => set({ to: e.target.value })} className={input} />
        </div>
        <div>
          <label htmlFor="f-cc" className={label}>CC</label>
          <input id="f-cc" type="text" value={form.cc} onChange={(e) => set({ cc: e.target.value })} className={input} />
        </div>
        <div>
          <label htmlFor="f-subject" className={label}>Subject</label>
          <input id="f-subject" type="text" value={form.subject} onChange={(e) => set({ subject: e.target.value })} className={input} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="f-preview" className={label}>Message preview</label>
          <textarea id="f-preview" rows={3} value={form.messagePreview} onChange={(e) => set({ messagePreview: e.target.value })} className={input} />
        </div>
        <div>
          <label htmlFor="f-gmail" className={label}>Gmail link</label>
          <input id="f-gmail" type="url" value={form.gmailLink} onChange={(e) => set({ gmailLink: e.target.value })} className={input} placeholder="https://mail.google.com/…" aria-invalid={!!errors.gmailLink} />
          {errors.gmailLink && <p className="mt-1 text-xs text-red-600">{errors.gmailLink}</p>}
        </div>
        <div>
          <label htmlFor="f-assign" className={label}>Assign to</label>
          <input id="f-assign" type="text" value={form.assignedTo ?? ''} onChange={(e) => set({ assignedTo: e.target.value })} className={input} placeholder="Leave blank to leave unassigned" />
        </div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Cancel
          </button>
          <button type="submit" className="rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800">
            {editing ? 'Save changes' : 'Add requirement'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
