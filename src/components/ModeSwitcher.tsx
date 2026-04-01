import { useMode } from '@/contexts/ModeContext';
import { Wrench, Landmark } from 'lucide-react';

export function ModeSwitcher() {
  const { mode, setMode } = useMode();

  return (
    <div className="flex items-center gap-0.5 rounded-xl bg-adam-neutral-900/80 p-1">
      <button
        onClick={() => setMode('engineering')}
        className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200 ${
          mode === 'engineering'
            ? 'bg-adam-blue text-white shadow-md shadow-adam-blue/25'
            : 'text-adam-neutral-400 hover:bg-adam-neutral-800 hover:text-adam-neutral-100'
        }`}
      >
        <Wrench className="h-3.5 w-3.5" />
        <span>Engineering</span>
      </button>
      <button
        onClick={() => setMode('architecture')}
        className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200 ${
          mode === 'architecture'
            ? 'text-white'
            : 'text-adam-neutral-400 hover:bg-adam-neutral-800 hover:text-adam-neutral-100'
        }`}
        style={
          mode === 'architecture'
            ? {
                backgroundColor: '#C77DFF',
                boxShadow: '0 4px 6px -1px rgba(199,125,255,0.25)',
              }
            : undefined
        }
      >
        <Landmark className="h-3.5 w-3.5" />
        <span>Architecture</span>
      </button>
    </div>
  );
}
