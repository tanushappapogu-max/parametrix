import { createContext, useContext, useState, ReactNode } from 'react';
import * as THREE from 'three';

interface ScanGeometryContextType {
  scanGeometry: THREE.BufferGeometry | null;
  setScanGeometry: (geo: THREE.BufferGeometry | null) => void;
}

export const ScanGeometryContext = createContext<ScanGeometryContextType>({
  scanGeometry: null,
  setScanGeometry: () => {},
});

export function ScanGeometryProvider({ children }: { children: ReactNode }) {
  const [scanGeometry, setScanGeometry] = useState<THREE.BufferGeometry | null>(
    null,
  );
  return (
    <ScanGeometryContext.Provider value={{ scanGeometry, setScanGeometry }}>
      {children}
    </ScanGeometryContext.Provider>
  );
}

export function useScanGeometry() {
  return useContext(ScanGeometryContext);
}
