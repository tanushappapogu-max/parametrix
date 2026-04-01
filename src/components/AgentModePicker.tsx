import { useState } from 'react';
import {
  ChevronDown,
  Zap,
  Layers,
  Bot,
  Crosshair,
  LayoutGrid,
  Boxes,
  Check,
  type LucideIcon,
} from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useMode, AGENT_MODES, type AgentMode } from '@/contexts/ModeContext';

const MODE_ICONS: Record<AgentMode, LucideIcon> = {
  standard: Zap,
  plan: Layers,
  agent: Bot,
  precision: Crosshair,
  'floor-plan': LayoutGrid,
  isometric: Boxes,
};

const MODE_COLORS: Record<AgentMode, string> = {
  standard: '#00A6FF',
  plan: '#F59E0B',
  agent: '#A855F7',
  precision: '#10B981',
  'floor-plan': '#F97316',
  isometric: '#06B6D4',
};

export function AgentModePicker() {
  const { agentMode, setAgentMode } = useMode();
  const [open, setOpen] = useState(false);

  const config = AGENT_MODES[agentMode];
  const Icon = MODE_ICONS[agentMode];
  const color = MODE_COLORS[agentMode];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="flex items-center gap-1.5 rounded-lg border border-adam-neutral-700 bg-adam-neutral-950 px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-adam-neutral-500 hover:bg-adam-neutral-900"
          onClick={(e) => e.stopPropagation()}
        >
          <Icon className="h-3.5 w-3.5" style={{ color }} />
          <span className="text-adam-neutral-200">{config.label}</span>
          <ChevronDown
            className={`h-3 w-3 text-adam-neutral-500 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-72 border-adam-neutral-700 bg-adam-neutral-900 p-1.5 shadow-xl"
        align="start"
        side="top"
        sideOffset={8}
      >
        <p className="mb-1 px-2.5 pt-1.5 text-[10px] font-semibold uppercase tracking-widest text-adam-neutral-500">
          Generation Mode
        </p>
        <div className="space-y-0.5">
          {(
            Object.entries(AGENT_MODES) as [
              AgentMode,
              (typeof AGENT_MODES)[AgentMode],
            ][]
          ).map(([key, cfg]) => {
            const ModeIcon = MODE_ICONS[key];
            const modeColor = MODE_COLORS[key];
            const isActive = agentMode === key;

            return (
              <button
                key={key}
                onClick={() => {
                  setAgentMode(key);
                  setOpen(false);
                }}
                className={`group flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-all ${
                  isActive
                    ? 'bg-adam-neutral-800'
                    : 'hover:bg-adam-neutral-800/70'
                }`}
              >
                <div
                  className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: modeColor + (isActive ? '28' : '15'),
                    color: modeColor,
                  }}
                >
                  <ModeIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <span
                    className={`text-sm font-medium ${isActive ? 'text-adam-text-primary' : 'text-adam-neutral-300 group-hover:text-adam-text-primary'}`}
                  >
                    {cfg.label}
                  </span>
                  <p className="mt-0.5 text-[11px] leading-tight text-adam-neutral-500">
                    {cfg.description}
                  </p>
                </div>
                {isActive && (
                  <Check
                    className="h-3.5 w-3.5 flex-shrink-0"
                    style={{ color: modeColor }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
