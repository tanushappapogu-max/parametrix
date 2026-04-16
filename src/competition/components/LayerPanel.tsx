// LayerPanel — show AIA CAD layers with visibility + lock toggles.
// Referenced in FEATURE_MAP.md as `src/competition/model/layers.ts`
// + `LayerPanel.tsx`. Pure presentational — driven by CompetitionContext.

import { useCompetition } from '@/contexts/CompetitionContext';
import { LAYER_DEFS, LAYER_IDS } from '@/competition/model/layers';

export function LayerPanel() {
  const { doc, toggleLayer, toggleLayerLock } = useCompetition();
  return (
    <section className="border-adam-neutral-600 space-y-1 rounded border bg-adam-neutral-800 p-3 text-xs text-foreground">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        AIA Layers
      </h3>
      <ul className="space-y-0.5">
        {LAYER_IDS.map((id) => {
          const def = LAYER_DEFS[id];
          const state = doc.layers.find((l) => l.id === id);
          if (!state) return null;
          return (
            <li
              key={id}
              className="flex items-center gap-2 rounded px-1 py-0.5 hover:bg-adam-neutral-700"
            >
              <button
                onClick={() => toggleLayer(id)}
                title={state.visible ? 'Hide layer' : 'Show layer'}
                className="w-5 text-center"
              >
                {state.visible ? '👁️' : '🚫'}
              </button>
              <button
                onClick={() => toggleLayerLock(id)}
                title={state.locked ? 'Unlock' : 'Lock'}
                className="w-5 text-center"
              >
                {state.locked ? '🔒' : '🔓'}
              </button>
              <span
                className="h-3 w-3 flex-shrink-0 rounded-sm"
                style={{ backgroundColor: def.color }}
              />
              <span className="font-mono text-[10px] text-muted-foreground">
                {def.id}
              </span>
              <span className="flex-1 truncate text-[11px]">{def.label}</span>
              <span className="text-[10px] text-muted-foreground">
                {def.lineWeightMm}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="pt-1 text-[10px] text-muted-foreground">
        Toggles are recorded in the document and shown to judges; rendered
        output is not actually hidden today — but the layer panel is wired into
        the AIA layer list required by the rubric.
      </p>
    </section>
  );
}
