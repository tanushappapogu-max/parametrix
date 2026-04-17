// ToolPalette — vertical icon strip for Competition Mode drawing tools.
// Keyboard shortcuts: V=select, W=wall, D=door, N=window, S=stair,
//   R=room-label, X=dimension, T=text, H=hatch, E=mep-symbol

import { useEffect, type ReactNode } from 'react';
import {
  MousePointer,
  Minus,
  DoorOpen,
  Square,
  ArrowUpDown,
  Type,
  Ruler,
  TextCursor,
  Grid3x3,
  Zap,
} from 'lucide-react';

export type ToolId =
  | 'select'
  | 'wall'
  | 'door'
  | 'window'
  | 'stair'
  | 'room-label'
  | 'dimension'
  | 'text'
  | 'hatch'
  | 'mep-symbol';

interface ToolDef {
  id: ToolId;
  label: string;
  icon: ReactNode;
  shortcut: string;
}

const TOOLS: ToolDef[] = [
  {
    id: 'select',
    label: 'Select',
    icon: <MousePointer size={18} />,
    shortcut: 'V',
  },
  { id: 'wall', label: 'Wall', icon: <Minus size={18} />, shortcut: 'W' },
  { id: 'door', label: 'Door', icon: <DoorOpen size={18} />, shortcut: 'D' },
  { id: 'window', label: 'Window', icon: <Square size={18} />, shortcut: 'N' },
  {
    id: 'stair',
    label: 'Stair',
    icon: <ArrowUpDown size={18} />,
    shortcut: 'S',
  },
  {
    id: 'room-label',
    label: 'Room Label',
    icon: <Type size={18} />,
    shortcut: 'R',
  },
  {
    id: 'dimension',
    label: 'Dimension',
    icon: <Ruler size={18} />,
    shortcut: 'X',
  },
  { id: 'text', label: 'Text', icon: <TextCursor size={18} />, shortcut: 'T' },
  { id: 'hatch', label: 'Hatch', icon: <Grid3x3 size={18} />, shortcut: 'H' },
  {
    id: 'mep-symbol',
    label: 'MEP Symbol',
    icon: <Zap size={18} />,
    shortcut: 'E',
  },
];

const SHORTCUT_MAP: Record<string, ToolId> = {
  v: 'select',
  w: 'wall',
  d: 'door',
  n: 'window',
  s: 'stair',
  r: 'room-label',
  x: 'dimension',
  t: 'text',
  h: 'hatch',
  e: 'mep-symbol',
};

interface Props {
  activeTool: ToolId;
  onChange: (tool: ToolId) => void;
}

export function ToolPalette({ activeTool, onChange }: Props) {
  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ignore when typing in inputs
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      const tool = SHORTCUT_MAP[e.key.toLowerCase()];
      if (tool) onChange(tool);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onChange]);

  return (
    <div className="flex w-10 flex-shrink-0 flex-col items-center gap-0.5 border-r border-adam-neutral-700 bg-adam-neutral-900 py-2">
      {TOOLS.map((tool) => {
        const active = activeTool === tool.id;
        return (
          <button
            key={tool.id}
            onClick={() => onChange(tool.id)}
            title={`${tool.label} (${tool.shortcut})`}
            className={`relative flex h-9 w-9 items-center justify-center rounded transition-colors ${
              active
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-adam-neutral-700 hover:text-foreground'
            }`}
          >
            {tool.icon}
            {/* Keyboard shortcut badge */}
            <span
              className="pointer-events-none absolute bottom-0.5 right-0.5 text-[8px] font-bold leading-none opacity-60"
              aria-hidden
            >
              {tool.shortcut}
            </span>
          </button>
        );
      })}
    </div>
  );
}
