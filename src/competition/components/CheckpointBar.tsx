// CheckpointBar — manual save + list + restore + Last-Known-Good panic
// button. Sits at the top of the Competition view so the student can
// recover from any mistake mid-competition (TSA rubric "Safety net").

import { useCompetition } from '@/contexts/CompetitionContext';
import { useState } from 'react';
import {
  downloadDocumentJson,
  printAllSheets,
  downloadSvg,
} from '@/competition/export/pdfExporter';

export function CheckpointBar() {
  const {
    doc,
    rendered,
    checkpoints,
    createCheckpoint,
    restoreCheckpoint,
    removeCheckpoint,
    restoreLastKnownGood,
  } = useCompetition();
  const [name, setName] = useState('');
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-adam-neutral-700 bg-adam-neutral-900 px-3 py-2 text-xs text-foreground">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Checkpoint name"
        className="w-40 rounded bg-adam-neutral-700 px-2 py-1"
      />
      <button
        onClick={async () => {
          await createCheckpoint(name || 'Checkpoint');
          setName('');
        }}
        className="rounded bg-primary px-2 py-1 font-semibold text-primary-foreground hover:opacity-90"
      >
        💾 Save
      </button>
      <button
        onClick={() => setOpen((v) => !v)}
        className="hover:bg-adam-neutral-600 rounded bg-adam-neutral-700 px-2 py-1"
      >
        {open ? '▴' : '▾'} {checkpoints.length} saved
      </button>
      <span className="mx-1 h-5 border-l border-adam-neutral-700" />
      <button
        onClick={() => restoreLastKnownGood()}
        title="Restore last-known-good snapshot"
        className="rounded bg-red-900/50 px-2 py-1 font-semibold text-red-200 hover:bg-red-900/70"
      >
        🚨 Restore LKG
      </button>
      <span className="mx-1 h-5 border-l border-adam-neutral-700" />
      <button
        onClick={() => printAllSheets(doc, rendered)}
        title="Open print dialog — use Save as PDF"
        className="hover:bg-adam-neutral-600 rounded bg-adam-neutral-700 px-2 py-1"
      >
        🖨️ Print All → PDF
      </button>
      <button
        onClick={() => downloadDocumentJson(doc)}
        className="hover:bg-adam-neutral-600 rounded bg-adam-neutral-700 px-2 py-1"
      >
        ⬇️ Export .cadam.json
      </button>

      {open && (
        <div className="order-10 w-full">
          <ul className="mt-2 max-h-40 space-y-1 overflow-auto rounded border border-adam-neutral-700 bg-adam-neutral-900 p-2">
            {checkpoints.length === 0 && (
              <li className="text-muted-foreground">No checkpoints yet.</li>
            )}
            {checkpoints.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-2 border-b border-adam-neutral-800 pb-1 text-[11px] last:border-0"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-1 text-[10px] ${
                      c.kind === 'panic'
                        ? 'bg-red-900 text-red-200'
                        : c.kind === 'autosave'
                          ? 'bg-adam-neutral-700 text-muted-foreground'
                          : 'bg-blue-900 text-blue-200'
                    }`}
                  >
                    {c.kind}
                  </span>
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-muted-foreground">
                    {new Date(c.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => restoreCheckpoint(c.id)}
                    className="hover:bg-adam-neutral-600 rounded bg-adam-neutral-700 px-2 py-0.5"
                  >
                    restore
                  </button>
                  {c.kind !== 'panic' && (
                    <button
                      onClick={() => removeCheckpoint(c.id)}
                      className="rounded px-2 py-0.5 text-red-400 hover:bg-red-900/30"
                    >
                      delete
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {rendered.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1 text-[10px]">
              <span className="text-muted-foreground">Export single SVG:</span>
              {rendered.map((r) => (
                <button
                  key={r.sheet}
                  onClick={() => downloadSvg(r.svg, `${r.sheet}_${r.title}`)}
                  className="hover:bg-adam-neutral-600 rounded bg-adam-neutral-700 px-1.5 py-0.5"
                >
                  {r.sheet}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
