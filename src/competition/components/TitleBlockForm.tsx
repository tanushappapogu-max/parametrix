// TitleBlockForm — edits the document-level meta (project name, student
// ID, date, drawn-by). These values flow into every sheet's title block.
// TSA Rule E reminder: use Student ID, NEVER a personal name.

import { useCompetition } from '@/contexts/CompetitionContext';
import { SHEET_SIZES, SheetSizeId } from '@/competition/model/sheetSizes';

export function TitleBlockForm() {
  const { doc, updateDoc } = useCompetition();

  const update = (patch: Partial<typeof doc.meta>) =>
    updateDoc((d) => ({ ...d, meta: { ...d.meta, ...patch } }));

  return (
    <section className="border-adam-neutral-600 space-y-2 rounded border bg-adam-neutral-800 p-3 text-xs text-foreground">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Title Block (appears on every sheet)
      </h3>
      <Field label="Project Name">
        <input
          value={doc.meta.projectName}
          onChange={(e) => update({ projectName: e.target.value })}
          className="w-full rounded bg-adam-neutral-700 px-2 py-1"
        />
      </Field>
      <Field label="Student ID (TSA Rule E — no names)">
        <input
          value={doc.meta.studentId}
          onChange={(e) => update({ studentId: e.target.value })}
          placeholder="e.g. #12345"
          className="w-full rounded bg-adam-neutral-700 px-2 py-1"
        />
      </Field>
      <Field label="Drawn By">
        <input
          value={doc.meta.drawnBy}
          onChange={(e) => update({ drawnBy: e.target.value })}
          placeholder="Student ID"
          className="w-full rounded bg-adam-neutral-700 px-2 py-1"
        />
      </Field>
      <Field label="Date">
        <input
          type="date"
          value={doc.meta.date}
          onChange={(e) => update({ date: e.target.value })}
          className="w-full rounded bg-adam-neutral-700 px-2 py-1"
        />
      </Field>
      <Field label="Sheet Size">
        <select
          value={doc.meta.sheetSize}
          onChange={(e) => update({ sheetSize: e.target.value as SheetSizeId })}
          className="w-full rounded bg-adam-neutral-700 px-2 py-1"
        >
          {Object.values(SHEET_SIZES).map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
