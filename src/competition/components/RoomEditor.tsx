// RoomEditor — edits the floor-plan sheet's room list. Each row is a
// rectangular room with x,y,width,depth (feet). Dimensions auto-update
// on every render — symbolic, not coordinate-based from the user's POV.

import { useCompetition } from '@/contexts/CompetitionContext';
import type { FloorPlanSheet } from '@/competition/model/document';
import type { RoomDef } from '@/competition/generators/floorPlanGenerator';

export function RoomEditor() {
  const { doc, updateDoc } = useCompetition();
  const planIdx = doc.sheets.findIndex((s) => s.kind === 'plan');
  const plan = planIdx >= 0 ? (doc.sheets[planIdx] as FloorPlanSheet) : null;

  if (!plan) return null;

  const patchPlan = (patch: Partial<FloorPlanSheet>) =>
    updateDoc((d) => ({
      ...d,
      sheets: d.sheets.map((s, i) =>
        i === planIdx
          ? ({ ...(s as FloorPlanSheet), ...patch } as FloorPlanSheet)
          : s,
      ),
    }));

  const updateRoom = (idx: number, patch: Partial<RoomDef>) =>
    patchPlan({
      rooms: plan.rooms.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    });

  const addRoom = () => {
    const maxX = Math.max(0, ...plan.rooms.map((r) => r.x + r.width));
    patchPlan({
      rooms: [
        ...plan.rooms,
        {
          name: `Room ${plan.rooms.length + 1}`,
          x: maxX,
          y: 0,
          width: 10,
          depth: 10,
        },
      ],
    });
  };

  const removeRoom = (idx: number) =>
    patchPlan({ rooms: plan.rooms.filter((_, i) => i !== idx) });

  return (
    <section className="border-adam-neutral-600 space-y-2 rounded border bg-adam-neutral-800 p-3 text-xs text-foreground">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Floor Plan — Rooms
        </h3>
        <button
          onClick={addRoom}
          className="rounded bg-primary px-2 py-1 text-[11px] font-semibold text-primary-foreground hover:opacity-90"
        >
          + Add Room
        </button>
      </div>
      <div className="space-y-2">
        {plan.rooms.map((r, i) => (
          <div
            key={i}
            className="space-y-1 rounded border border-adam-neutral-700 bg-adam-neutral-900 p-2"
          >
            <div className="flex items-center gap-2">
              <input
                value={r.name}
                onChange={(e) => updateRoom(i, { name: e.target.value })}
                className="flex-1 rounded bg-adam-neutral-700 px-2 py-1"
              />
              <button
                onClick={() => removeRoom(i)}
                className="rounded px-2 py-1 text-[11px] text-red-400 hover:bg-red-900/30"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              <Num label="X" v={r.x} onChange={(x) => updateRoom(i, { x })} />
              <Num label="Y" v={r.y} onChange={(y) => updateRoom(i, { y })} />
              <Num
                label="W"
                v={r.width}
                onChange={(width) => updateRoom(i, { width })}
              />
              <Num
                label="D"
                v={r.depth}
                onChange={(depth) => updateRoom(i, { depth })}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-adam-neutral-700 pt-2">
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={plan.showSqFt}
            onChange={(e) => patchPlan({ showSqFt: e.target.checked })}
          />
          <span>Show sq ft</span>
        </label>
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={plan.showSymbolLegend}
            onChange={(e) => patchPlan({ showSymbolLegend: e.target.checked })}
          />
          <span>MEP legend</span>
        </label>
      </div>
    </section>
  );
}

function Num({
  label,
  v,
  onChange,
}: {
  label: string;
  v: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block">
      <span className="block text-[10px] text-muted-foreground">{label}</span>
      <input
        type="number"
        value={v}
        step={0.5}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full rounded bg-adam-neutral-700 px-1 py-0.5"
      />
    </label>
  );
}
