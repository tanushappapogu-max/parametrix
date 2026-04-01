import { useMode, AGENT_MODES, AgentMode } from '../contexts/ModeContext';

export function AgentModePicker() {
  const { agentMode, setAgentMode } = useMode();

  return (
    <div className="flex flex-col gap-1 p-2">
      <p className="mb-1 px-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Mode
      </p>
      <div className="grid grid-cols-2 gap-1">
        {(
          Object.entries(AGENT_MODES) as [
            AgentMode,
            (typeof AGENT_MODES)[AgentMode],
          ][]
        ).map(([key, config]) => (
          <button
            key={key}
            onClick={() => setAgentMode(key)}
            className={`flex flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 text-left transition-all ${
              agentMode === key
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted/50 text-foreground hover:bg-muted'
            } `}
          >
            <span className="text-base leading-none">{config.icon}</span>
            <span className="text-xs font-medium leading-tight">
              {config.label}
            </span>
          </button>
        ))}
      </div>
      {agentMode !== 'standard' && (
        <p className="mt-1 px-1 text-xs leading-snug text-muted-foreground">
          {AGENT_MODES[agentMode].description}
        </p>
      )}
    </div>
  );
}
