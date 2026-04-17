// mepSymbols.tsx — SVG symbol React components for Competition Mode MEP layer.
//
// Each symbol is an SVG <g> fragment centered at (cx, cy).
// Usage inside an <svg>:
//   <OutletSymbol cx={120} cy={80} />
//   <CeilingLightSymbol cx={200} cy={160} label="CL-1" />

interface SymbolProps {
  cx: number;
  cy: number;
  rotation?: number;
  label?: string;
}

function Wrapper({
  cx,
  cy,
  rotation = 0,
  label,
  children,
}: SymbolProps & { children: React.ReactNode }) {
  return (
    <g transform={`translate(${cx},${cy}) rotate(${rotation})`}>
      {children}
      {label && (
        <text
          x={0}
          y={22}
          textAnchor="middle"
          fontFamily="Arial"
          fontSize={7}
          fill="#333"
        >
          {label}
        </text>
      )}
    </g>
  );
}

/** Standard duplex outlet */
export function OutletSymbol({ cx, cy, rotation, label }: SymbolProps) {
  return (
    <Wrapper cx={cx} cy={cy} rotation={rotation} label={label}>
      <circle r={7} fill="white" stroke="#111" strokeWidth={1} />
      <circle r={1.5} cx={-2.5} cy={0} fill="#111" />
      <circle r={1.5} cx={2.5} cy={0} fill="#111" />
    </Wrapper>
  );
}

/** GFCI outlet */
export function GFCISymbol({ cx, cy, rotation, label }: SymbolProps) {
  return (
    <Wrapper cx={cx} cy={cy} rotation={rotation} label={label}>
      <circle r={7} fill="white" stroke="#111" strokeWidth={1} />
      <circle r={1.3} cx={-2.5} cy={0} fill="#111" />
      <circle r={1.3} cx={2.5} cy={0} fill="#111" />
      <text
        x={0}
        y={-3}
        textAnchor="middle"
        fontFamily="Arial"
        fontSize={5}
        fontWeight="bold"
        fill="#d40"
      >
        GFCI
      </text>
    </Wrapper>
  );
}

/** Single-pole switch */
export function SwitchSymbol({ cx, cy, rotation, label }: SymbolProps) {
  return (
    <Wrapper cx={cx} cy={cy} rotation={rotation} label={label}>
      <circle r={6} fill="white" stroke="#111" strokeWidth={1} />
      <text
        x={0}
        y={3}
        textAnchor="middle"
        fontFamily="Arial"
        fontSize={9}
        fontWeight="bold"
        fill="#111"
      >
        S
      </text>
    </Wrapper>
  );
}

/** Ceiling light (X inside circle) */
export function CeilingLightSymbol({ cx, cy, rotation, label }: SymbolProps) {
  return (
    <Wrapper cx={cx} cy={cy} rotation={rotation} label={label}>
      <circle r={9} fill="white" stroke="#111" strokeWidth={1.2} />
      <line x1={-6} y1={-6} x2={6} y2={6} stroke="#111" strokeWidth={1} />
      <line x1={6} y1={-6} x2={-6} y2={6} stroke="#111" strokeWidth={1} />
    </Wrapper>
  );
}

/** Recessed can light (filled circle) */
export function RecessedCanSymbol({ cx, cy, rotation, label }: SymbolProps) {
  return (
    <Wrapper cx={cx} cy={cy} rotation={rotation} label={label}>
      <circle r={8} fill="white" stroke="#111" strokeWidth={1} />
      <circle r={3} fill="#111" />
    </Wrapper>
  );
}

/** Smoke detector */
export function SmokeDetectorSymbol({ cx, cy, rotation, label }: SymbolProps) {
  return (
    <Wrapper cx={cx} cy={cy} rotation={rotation} label={label}>
      <circle r={8} fill="white" stroke="#d40" strokeWidth={1.5} />
      <text
        x={0}
        y={3}
        textAnchor="middle"
        fontFamily="Arial"
        fontSize={7}
        fontWeight="bold"
        fill="#d40"
      >
        SD
      </text>
    </Wrapper>
  );
}

/** Thermostat */
export function ThermostatSymbol({ cx, cy, rotation, label }: SymbolProps) {
  return (
    <Wrapper cx={cx} cy={cy} rotation={rotation} label={label}>
      <rect
        x={-6}
        y={-6}
        width={12}
        height={12}
        fill="white"
        stroke="#111"
        strokeWidth={1}
      />
      <text
        x={0}
        y={3}
        textAnchor="middle"
        fontFamily="Arial"
        fontSize={7}
        fontWeight="bold"
        fill="#111"
      >
        T
      </text>
    </Wrapper>
  );
}

/** HVAC supply register */
export function SupplyRegisterSymbol({ cx, cy, rotation, label }: SymbolProps) {
  return (
    <Wrapper cx={cx} cy={cy} rotation={rotation} label={label}>
      <rect
        x={-10}
        y={-5}
        width={20}
        height={10}
        fill="white"
        stroke="#111"
        strokeWidth={1}
      />
      <line x1={-10} y1={-1} x2={10} y2={-1} stroke="#111" strokeWidth={0.6} />
      <line x1={-10} y1={1} x2={10} y2={1} stroke="#111" strokeWidth={0.6} />
      <text
        x={0}
        y={14}
        textAnchor="middle"
        fontFamily="Arial"
        fontSize={6}
        fill="#111"
      >
        SA
      </text>
    </Wrapper>
  );
}

/** HVAC return grille */
export function ReturnGrilleSymbol({ cx, cy, rotation, label }: SymbolProps) {
  return (
    <Wrapper cx={cx} cy={cy} rotation={rotation} label={label}>
      <rect
        x={-10}
        y={-5}
        width={20}
        height={10}
        fill="white"
        stroke="#111"
        strokeWidth={1}
        strokeDasharray="3,2"
      />
      <text
        x={0}
        y={14}
        textAnchor="middle"
        fontFamily="Arial"
        fontSize={6}
        fill="#111"
      >
        RA
      </text>
    </Wrapper>
  );
}

/** Floor drain */
export function FloorDrainSymbol({ cx, cy, rotation, label }: SymbolProps) {
  return (
    <Wrapper cx={cx} cy={cy} rotation={rotation} label={label}>
      <circle r={8} fill="white" stroke="#111" strokeWidth={1} />
      <line x1={-8} y1={0} x2={8} y2={0} stroke="#111" strokeWidth={0.6} />
      <line x1={0} y1={-8} x2={0} y2={8} stroke="#111" strokeWidth={0.6} />
      <circle r={2} fill="#111" />
    </Wrapper>
  );
}
