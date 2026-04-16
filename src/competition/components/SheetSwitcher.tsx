// SheetSwitcher — tabbed picker for the 9-sheet drawing set in
// Competition Mode. Displays sheet number + icon + title.

import { useCompetition } from '@/contexts/CompetitionContext';
import { useEffect, useState } from 'react';

const ICONS: Record<string, string> = {
  site: '🌳',
  foundation: '🧱',
  plan: '🏠',
  elevation: '🏛️',
  section: '📐',
  detail: '🔍',
};

interface Props {
  activeSheetId: string | null;
  onSelect: (sheet: string) => void;
}

export function SheetSwitcher({ activeSheetId, onSelect }: Props) {
  const { rendered } = useCompetition();
  const [internalActive, setInternalActive] = useState<string | null>(
    activeSheetId ?? rendered[0]?.sheet ?? null,
  );

  useEffect(() => {
    if (activeSheetId) setInternalActive(activeSheetId);
    else if (rendered.length && !internalActive)
      setInternalActive(rendered[0].sheet);
  }, [activeSheetId, rendered, internalActive]);

  return (
    <div className="flex flex-shrink-0 flex-wrap gap-1 bg-adam-neutral-800 px-2 py-1.5">
      {rendered.map((r) => (
        <button
          key={r.sheet}
          onClick={() => {
            setInternalActive(r.sheet);
            onSelect(r.sheet);
          }}
          className={`flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition-colors ${
            internalActive === r.sheet
              ? 'bg-primary text-primary-foreground shadow'
              : 'text-muted-foreground hover:bg-adam-neutral-700 hover:text-foreground'
          }`}
          title={r.title}
        >
          <span>{ICONS[r.kind] ?? '📄'}</span>
          <span className="font-mono">{r.sheet}</span>
        </button>
      ))}
    </div>
  );
}
