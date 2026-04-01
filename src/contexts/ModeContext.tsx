import { createContext, useContext, useState, ReactNode } from 'react';

export type BaseMode = 'engineering' | 'architecture';
export type AgentMode =
  | 'standard'
  | 'plan'
  | 'agent'
  | 'precision'
  | 'floor-plan'
  | 'isometric';

export interface ModeConfig {
  label: string;
  description: string;
  icon: string; // emoji
  baseMode: BaseMode;
  color: string; // tailwind color class
}

export const AGENT_MODES: Record<AgentMode, ModeConfig> = {
  standard: {
    label: 'Standard',
    description: 'One-shot model generation',
    icon: '⚡',
    baseMode: 'engineering',
    color: 'blue',
  },
  plan: {
    label: 'Plan',
    description:
      'Plan before building — Claude shows you the design plan first',
    icon: '📋',
    baseMode: 'engineering',
    color: 'amber',
  },
  agent: {
    label: 'Agent',
    description:
      'Autonomous multi-step building — Claude iterates until perfect',
    icon: '🤖',
    baseMode: 'engineering',
    color: 'purple',
  },
  precision: {
    label: 'Precision',
    description: 'Exact real-world replicas with accurate dimensions',
    icon: '🎯',
    baseMode: 'engineering',
    color: 'green',
  },
  'floor-plan': {
    label: 'Floor Plan',
    description: '2D architectural floor plans',
    icon: '🏠',
    baseMode: 'architecture',
    color: 'orange',
  },
  isometric: {
    label: 'Isometric',
    description: 'Technical isometric sketches',
    icon: '📐',
    baseMode: 'engineering',
    color: 'cyan',
  },
};

interface ModeContextType {
  baseMode: BaseMode;
  setBaseMode: (mode: BaseMode) => void;
  agentMode: AgentMode;
  setAgentMode: (mode: AgentMode) => void;
  // Legacy compat
  mode: BaseMode;
  setMode: (mode: BaseMode) => void;
  toggleMode: () => void;
  currentModeConfig: ModeConfig;
}

const ModeContext = createContext<ModeContextType | undefined>(undefined);

export function ModeProvider({ children }: { children: ReactNode }) {
  const [baseMode, setBaseMode] = useState<BaseMode>('engineering');
  const [agentMode, setAgentMode] = useState<AgentMode>('standard');

  const toggleMode = () => {
    setBaseMode((prev) =>
      prev === 'engineering' ? 'architecture' : 'engineering',
    );
  };

  const currentModeConfig = AGENT_MODES[agentMode];

  return (
    <ModeContext.Provider
      value={{
        baseMode,
        setBaseMode,
        agentMode,
        setAgentMode,
        mode: baseMode,
        setMode: setBaseMode,
        toggleMode,
        currentModeConfig,
      }}
    >
      {children}
    </ModeContext.Provider>
  );
}

export function useMode() {
  const context = useContext(ModeContext);
  if (context === undefined) {
    throw new Error('useMode must be used within a ModeProvider');
  }
  return context;
}
