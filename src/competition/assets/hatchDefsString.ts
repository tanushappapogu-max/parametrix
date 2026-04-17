// hatchDefsString.ts — plain SVG <defs> string for hatch patterns.
// Used by string-concatenated SVG generators (not React components).
// See hatchPatterns.tsx for the React <HatchDefs /> component version.

/** Returns a plain SVG <defs> string with all hatch patterns. */
export function hatchDefsString(): string {
  return `<defs>
  <!-- Concrete — 45 deg diagonal lines -->
  <pattern id="hatch-concrete" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
    <rect width="8" height="8" fill="#e8e6e0"/>
    <line x1="0" y1="0" x2="0" y2="8" stroke="#999" stroke-width="0.8"/>
  </pattern>
  <!-- Brick running bond -->
  <pattern id="hatch-brick" patternUnits="userSpaceOnUse" width="24" height="12">
    <rect width="24" height="12" fill="#e8d4c8"/>
    <rect x="0" y="0" width="22" height="5" fill="none" stroke="#b07060" stroke-width="0.7"/>
    <rect x="-11" y="6" width="22" height="5" fill="none" stroke="#b07060" stroke-width="0.7"/>
    <rect x="11" y="6" width="22" height="5" fill="none" stroke="#b07060" stroke-width="0.7"/>
    <line x1="0" y1="6" x2="24" y2="6" stroke="#b07060" stroke-width="0.5"/>
  </pattern>
  <!-- CMU block -->
  <pattern id="hatch-cmu" patternUnits="userSpaceOnUse" width="32" height="16">
    <rect width="32" height="16" fill="#d8d6d0"/>
    <rect x="0" y="0" width="30" height="14" fill="none" stroke="#888" stroke-width="0.8"/>
    <line x1="15" y1="0" x2="15" y2="16" stroke="#888" stroke-width="0.5"/>
  </pattern>
  <!-- Insulation zigzag (batt) -->
  <pattern id="hatch-insulation" patternUnits="userSpaceOnUse" width="20" height="8">
    <rect width="20" height="8" fill="#fff8e0"/>
    <polyline points="0,4 2,1 4,7 6,1 8,7 10,1 12,7 14,1 16,7 18,1 20,4" fill="none" stroke="#e8b800" stroke-width="1"/>
  </pattern>
  <!-- Earth/fill — diagonal lines + dots -->
  <pattern id="hatch-earth" patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(45)">
    <rect width="10" height="10" fill="#d4c8a8"/>
    <line x1="0" y1="0" x2="0" y2="10" stroke="#8b7355" stroke-width="1"/>
    <circle cx="5" cy="5" r="0.8" fill="#8b7355"/>
  </pattern>
  <!-- Wood grain — horizontal lines -->
  <pattern id="hatch-wood" patternUnits="userSpaceOnUse" width="30" height="6">
    <rect width="30" height="6" fill="#e8d4a8"/>
    <line x1="0" y1="2" x2="30" y2="2" stroke="#c4a060" stroke-width="0.5"/>
    <line x1="0" y1="4" x2="30" y2="4.5" stroke="#c4a060" stroke-width="0.4"/>
  </pattern>
</defs>`;
}
