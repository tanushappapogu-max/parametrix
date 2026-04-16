// CompetitionView — offline TSA CAD Architecture entry point.
// Renders the 9-sheet drawing set in an interactive viewer with
// left-rail editing forms, top toolbar for checkpoints, and live
// SVG preview. Designed to run WITHOUT network, WITHOUT LLM, and
// WITHOUT any personally identifying info (TSA Rule E).

import { useEffect, useState } from 'react';
import {
  CompetitionProvider,
  useCompetition,
} from '@/contexts/CompetitionContext';
import { SheetSwitcher } from '@/competition/components/SheetSwitcher';
import { TitleBlockForm } from '@/competition/components/TitleBlockForm';
import { RoomEditor } from '@/competition/components/RoomEditor';
import { CheckpointBar } from '@/competition/components/CheckpointBar';
import { LayerPanel } from '@/competition/components/LayerPanel';

function CompetitionShell() {
  const { rendered } = useCompetition();
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!active && rendered.length) setActive(rendered[0].sheet);
  }, [rendered, active]);

  const currentSheet = rendered.find((r) => r.sheet === active) ?? rendered[0];

  return (
    <div className="flex h-screen w-screen flex-col bg-adam-neutral-900 text-foreground">
      <header className="flex-shrink-0 border-b border-adam-neutral-700 bg-adam-neutral-800 px-4 py-2">
        <div className="flex items-center gap-3">
          <span className="text-lg font-bold tracking-wide">CADAM</span>
          <span className="rounded bg-red-700 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
            Competition Mode
          </span>
          <span className="text-[11px] text-muted-foreground">
            Offline · No GenAI · No Network
          </span>
        </div>
      </header>

      <CheckpointBar />
      <SheetSwitcher activeSheetId={active} onSelect={setActive} />

      <div className="flex min-h-0 flex-1">
        {/* Left editor rail */}
        <aside className="w-72 flex-shrink-0 space-y-3 overflow-y-auto border-r border-adam-neutral-700 bg-adam-neutral-900 p-3">
          <TitleBlockForm />
          <RoomEditor />
          <LayerPanel />
        </aside>

        {/* Preview */}
        <main className="flex min-h-0 flex-1 items-center justify-center bg-adam-neutral-700 p-4">
          {currentSheet ? (
            <div
              className="border-adam-neutral-600 h-full max-h-full w-full max-w-full overflow-auto rounded border bg-white shadow-lg"
              // Injected SVG is generated locally from the user's own
              // data — no network, no untrusted sources.
              dangerouslySetInnerHTML={{ __html: currentSheet.svg }}
            />
          ) : (
            <div className="text-muted-foreground">No sheet selected.</div>
          )}
        </main>
      </div>

      <footer className="flex-shrink-0 border-t border-adam-neutral-700 bg-adam-neutral-800 px-4 py-1 text-[10px] text-muted-foreground">
        {currentSheet && (
          <span>
            Sheet <span className="font-mono">{currentSheet.sheet}</span> ·{' '}
            {currentSheet.title} · {currentSheet.kind}
          </span>
        )}
      </footer>
    </div>
  );
}

export default function CompetitionView() {
  return (
    <CompetitionProvider>
      <CompetitionShell />
    </CompetitionProvider>
  );
}
