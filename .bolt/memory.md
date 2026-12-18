# Project memory

## Product intent & audience

- ReqFlow – Requirement Tracker: internal tool for a staffing/recruiting team to manage job requirements received by email from vendor BHSG (sender: Katie Scheleski).
- Core workflows: Excel import of emailed requirements, tracking status/client/role, assigning requirements to team members, filtering/searching, and exporting back to Excel.
- Data migration path anticipated: persistence abstracted in `src/lib/store.ts` so localStorage can later be swapped for Supabase.

## Brand personality & voice

- Professional, operational, dashboard-like — tooling for daily recruiting work, not marketing.
- Clear, concise UI copy (e.g. "No requirements for this date", count lines like "Showing 12 of 70 requirements").

## Visual design & UX direction

- Clean professional dashboard: white cards on a light background, navy `#1F4E78` header, Inter font.
- Table-centric layout with sticky header, 25-row pagination, sortable column headers (date newest-first default).
- Status conveyed via colored badges: Req Status (amber = ON HOLD, red = CLOSED, green = open-type statuses, blue = Notes, gray = other); Assignment Status (gray = Unassigned, green = Assigned).
- Message previews truncated to 2 lines, expanded on hover/click.
- Responsive: must work well on desktop and mobile.
- Interactions: toasts for add/edit/delete/assign/import, 5-second Undo toast after deletes, confirmation dialogs for deletes, bulk action bar when rows selected, popover for assignment with searchable team list.
- Accessibility: keyboard accessible with clear focus states.

## Decisions, constraints & rationale

- Stack: React + TypeScript + Vite + Tailwind CSS; SheetJS `xlsx` for import/export; Recharts for the per-client bar chart.
- Excel import: reads sheet "Katie Scheleski Emails" (fallback: first sheet); ignores "Time (ET)" entirely; extracts HYPERLINK target from "Open in Gmail" cell (not cell text); dedupes on subject + date + to.
- App-only fields per row: `assignedTo`, `assignmentStatus`, `assignedDate`.
- Team list in localStorage, seeded with 8 named members (Michael Posta, James Noland, Josh Howell, Kayla Roche, Mckenzie Miller, David Warner, Charles Peiffer, John Stevenson); managed via a Manage Team modal.
- Sample row loads on first launch and is removed automatically after the first import, so the layout is visible pre-import.
- All data access funneled through `src/lib/store.ts` for future backend swap.
- Production build and typecheck pass.

## Open questions & assumptions

- Import expects header names to exactly match ("Date (ET)", "Status", etc.) — real vendor file headers may differ; mapping may need adjustment.
- Full status vocabulary beyond the known ones (ON HOLD, CLOSED, STILL OPEN, BACK OPEN, NEW, OPEN, Notes) is unconfirmed; unknown statuses render gray.
- Supabase switch is assumed as the likely future backend but not started.