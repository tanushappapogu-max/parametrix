import { ReactNode } from 'react';

// The app is architecture-only. This stub remains so existing imports continue
// to resolve; it always reports `mode: 'architecture'` and has no setters.
export type Mode = 'architecture';

export function ModeProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useMode(): { mode: Mode } {
  return { mode: 'architecture' };
}
