// Architectural detail / wall section callout SVG generator.
//
// A zoomed-in "detail view" of a construction condition — typically a
// wall section (from footing through roof) with every material layer
// hatched and labeled with a leader line. This is the rubric's
// "Detailing" criterion at its strongest: judges want to see that you
// understand assemblies, not just elevations.
//
// Consumed by the `create_detail` tool in ./index.ts.

export type DetailKind =
  | 'wall-section'
  | 'eave'
  | 'footing'
  | 'window-head'
  | 'door-threshold'
  | 'custom';

export type LayerPattern =
  | 'concrete'
  | 'cmu'
  | 'brick'
  | 'wood-stud'
  | 'insulation-batt'
  | 'rigid-insulation'
  | 'gypsum'
  | 'sheathing'
  | 'air-barrier'
  | 'earth'
  | 'gravel'
  | 'metal'
  | 'asphalt-shingles';

export interface DetailLayer {
  // A horizontal strip in the detail.
  label: string; // e.g. "2x6 wood stud w/ R-21 batt"
  thickness: number; // inches (yes, inches — details are fine-grained)
  pattern: LayerPattern;
}

export interface DetailParams {
  title: string; // e.g. "Typical Wall Section"
  kind: DetailKind;
  // Top-to-bottom order of assembly strata (outside-in for walls,
  // bottom-up for footing details — generator handles both).
  layers: DetailLayer[];
  widthInches?: number; // horizontal extent of detail, default 18
  scaleNotation?: string; // default 1-1/2" = 1'-0"
  sheet?: string; // default A-401
  projectName?: string;
  studentId?: string;
  date?: string;
  drawnBy?: string;
  calloutLabel?: string; // e.g. "1 / A-401"
}

const PPI = 6; // pixels per inch — details are blown up
const MARGIN_L = 50;
const MARGIN_R = 260; // leader labels live here
const MARGIN_T = 50;
const MARGIN_B = 140;

function layerFill(p: LayerPattern): string {
  switch (p) {
    case 'concrete':
      return 'url(#p-concrete)';
    case 'cmu':
      return 'url(#p-cmu)';
    case 'brick':
      return 'url(#p-brick)';
    case 'wood-stud':
      return 'url(#p-wood-stud)';
    case 'insulation-batt':
      return 'url(#p-batt)';
    case 'rigid-insulation':
      return 'url(#p-rigid)';
    case 'gypsum':
      return 'url(#p-gypsum)';
    case 'sheathing':
      return 'url(#p-sheathing)';
    case 'air-barrier':
      return 'url(#p-air)';
    case 'earth':
      return 'url(#p-earth)';
    case 'gravel':
      return 'url(#p-gravel)';
    case 'metal':
      return 'url(#p-metal)';
    case 'asphalt-shingles':
      return 'url(#p-shingles)';
  }
}

export function generateDetailSVG(params: DetailParams): string {
  const widthIn = params.widthInches ?? 18;
  const totalIn = params.layers.reduce((s, l) => s + l.thickness, 0);

  const drawW = widthIn * PPI;
  const drawH = totalIn * PPI;
  const svgW = drawW + MARGIN_L + MARGIN_R;
  const svgH = drawH + MARGIN_T + MARGIN_B;

  const bg = `<rect width="${svgW}" height="${svgH}" fill="#fafaf8"/>`;

  // Build layers top-to-bottom
  let body = '';
  let leaders = '';
  let y = MARGIN_T;
  for (const layer of params.layers) {
    const h = layer.thickness * PPI;
    body += `<rect x="${MARGIN_L}" y="${y}" width="${drawW}" height="${h}" fill="${layerFill(layer.pattern)}" stroke="#1a1a1a" stroke-width="1"/>`;

    // Leader line to right-side label
    const midY = y + h / 2;
    const leaderStartX = MARGIN_L + drawW;
    const leaderBendX = leaderStartX + 30;
    const leaderLabelX = leaderStartX + 44;
    leaders += `<line x1="${leaderStartX}" y1="${midY}" x2="${leaderBendX}" y2="${midY}" stroke="#111" stroke-width="1"/>`;
    leaders += `<circle cx="${leaderStartX}" cy="${midY}" r="2" fill="#111"/>`;
    leaders += `<text x="${leaderLabelX}" y="${midY + 4}" font-family="Arial" font-size="10" fill="#111">${escapeXml(layer.label)}</text>`;
    leaders += `<text x="${leaderLabelX}" y="${midY + 16}" font-family="Arial" font-size="8" fill="#777">${fmtInches(layer.thickness)}</text>`;

    y += h;
  }

  // Overall dimension on left
  const dim = `<line x1="${MARGIN_L - 26}" y1="${MARGIN_T}" x2="${MARGIN_L - 26}" y2="${MARGIN_T + drawH}" stroke="#333" stroke-width="1" marker-start="url(#arrow-d)" marker-end="url(#arrow-d)"/>
    <text x="${MARGIN_L - 32}" y="${MARGIN_T + drawH / 2}" font-family="Arial" font-size="10" fill="#333" text-anchor="end" transform="rotate(-90,${MARGIN_L - 32},${MARGIN_T + drawH / 2})">TOTAL: ${fmtInches(totalIn)}</text>`;

  // Title
  const title = `<text x="${svgW / 2}" y="30" text-anchor="middle" font-family="Arial" font-size="14" font-weight="700" fill="#111" letter-spacing="1">${params.title.toUpperCase()}</text>`;

  // Callout marker (if provided)
  const callout = params.calloutLabel
    ? `<g transform="translate(${svgW - 260},${svgH - MARGIN_B + 40})">
        <circle cx="0" cy="0" r="16" fill="white" stroke="#111" stroke-width="1.5"/>
        <line x1="-16" y1="0" x2="16" y2="0" stroke="#111" stroke-width="1"/>
        <text x="0" y="-4" text-anchor="middle" font-family="Arial" font-size="10" font-weight="700" fill="#111">${params.calloutLabel.split('/')[0].trim()}</text>
        <text x="0" y="11" text-anchor="middle" font-family="Arial" font-size="9" fill="#111">${params.calloutLabel.split('/')[1]?.trim() ?? ''}</text>
      </g>`
    : '';

  // Title block (compact)
  const tbY = svgH - MARGIN_B + 20;
  const tbH = MARGIN_B - 40;
  const tbX = 30;
  const tbW = svgW - 60;
  const titleBlock = `
    <rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="white" stroke="#111" stroke-width="1.5"/>
    <text x="${tbX + 10}" y="${tbY + 15}" font-family="Arial" font-size="7" fill="#888">PROJECT</text>
    <text x="${tbX + 10}" y="${tbY + 30}" font-family="Arial" font-size="12" font-weight="700" fill="#111">${params.projectName ?? params.title}</text>
    <text x="${tbX + 10}" y="${tbY + 48}" font-family="Arial" font-size="7" fill="#888">DRAWN BY</text>
    <text x="${tbX + 10}" y="${tbY + 62}" font-family="Arial" font-size="10" fill="#111">${params.drawnBy ?? params.studentId ?? '—'}</text>
    <text x="${tbX + tbW * 0.45}" y="${tbY + 15}" font-family="Arial" font-size="7" fill="#888">SCALE</text>
    <text x="${tbX + tbW * 0.45}" y="${tbY + 30}" font-family="Arial" font-size="12" font-weight="700" fill="#111">${params.scaleNotation ?? '1 1/2″ = 1′-0″'}</text>
    <text x="${tbX + tbW * 0.45}" y="${tbY + 48}" font-family="Arial" font-size="7" fill="#888">DATE</text>
    <text x="${tbX + tbW * 0.45}" y="${tbY + 62}" font-family="Arial" font-size="10" fill="#111">${params.date ?? new Date().toISOString().slice(0, 10)}</text>
    <text x="${tbX + tbW * 0.8}" y="${tbY + 15}" font-family="Arial" font-size="7" fill="#888">SHEET</text>
    <text x="${tbX + tbW * 0.8}" y="${tbY + 38}" font-family="Arial" font-size="18" font-weight="700" fill="#111">${params.sheet ?? 'A-401'}</text>
  `;

  const defs = `<defs>
    <marker id="arrow-d" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#333"/>
    </marker>
    <pattern id="p-concrete" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="#a09f9c"/>
      <line x1="0" y1="0" x2="0" y2="8" stroke="#333" stroke-width="1"/>
    </pattern>
    <pattern id="p-cmu" patternUnits="userSpaceOnUse" width="24" height="16">
      <rect width="24" height="16" fill="#bdbcb8"/>
      <rect x="1" y="1" width="22" height="6" fill="none" stroke="#333" stroke-width="0.6"/>
      <rect x="1" y="9" width="22" height="6" fill="none" stroke="#333" stroke-width="0.6"/>
    </pattern>
    <pattern id="p-brick" patternUnits="userSpaceOnUse" width="24" height="8">
      <rect width="24" height="8" fill="#c07a5a"/>
      <line x1="0" y1="0" x2="24" y2="0" stroke="#5d3522" stroke-width="0.6"/>
      <line x1="12" y1="0" x2="12" y2="8" stroke="#5d3522" stroke-width="0.6"/>
    </pattern>
    <pattern id="p-wood-stud" patternUnits="userSpaceOnUse" width="28" height="14">
      <rect width="28" height="14" fill="#f0e6c8"/>
      <rect x="1" y="1" width="6" height="12" fill="#c9a06a" stroke="#6d4a1e" stroke-width="0.5"/>
      <rect x="20" y="1" width="6" height="12" fill="#c9a06a" stroke="#6d4a1e" stroke-width="0.5"/>
    </pattern>
    <pattern id="p-batt" patternUnits="userSpaceOnUse" width="16" height="10">
      <rect width="16" height="10" fill="#fff4c8"/>
      <path d="M0,5 C4,0 8,10 12,5 C14,2 16,8 16,5" stroke="#d4b86a" stroke-width="0.6" fill="none"/>
    </pattern>
    <pattern id="p-rigid" patternUnits="userSpaceOnUse" width="10" height="10">
      <rect width="10" height="10" fill="#e8c8e8"/>
      <line x1="0" y1="5" x2="10" y2="5" stroke="#8a5a8a" stroke-width="0.4"/>
    </pattern>
    <pattern id="p-gypsum" patternUnits="userSpaceOnUse" width="10" height="10">
      <rect width="10" height="10" fill="#f4f2ec"/>
      <circle cx="3" cy="3" r="0.4" fill="#aaa"/>
      <circle cx="7" cy="6" r="0.4" fill="#aaa"/>
    </pattern>
    <pattern id="p-sheathing" patternUnits="userSpaceOnUse" width="14" height="10">
      <rect width="14" height="10" fill="#d8c8a8"/>
      <line x1="0" y1="5" x2="14" y2="5" stroke="#7a603a" stroke-width="0.4"/>
    </pattern>
    <pattern id="p-air" patternUnits="userSpaceOnUse" width="8" height="8">
      <rect width="8" height="8" fill="#d0e0f0"/>
      <path d="M0,4 L2,2 L4,4 L6,2 L8,4" stroke="#4070a0" stroke-width="0.5" fill="none"/>
    </pattern>
    <pattern id="p-earth" patternUnits="userSpaceOnUse" width="10" height="10">
      <rect width="10" height="10" fill="#c8b088"/>
      <path d="M0,10 L10,0" stroke="#805020" stroke-width="0.6"/>
      <path d="M0,5 L5,0 M5,10 L10,5" stroke="#805020" stroke-width="0.6"/>
    </pattern>
    <pattern id="p-gravel" patternUnits="userSpaceOnUse" width="12" height="12">
      <rect width="12" height="12" fill="#c6c0b2"/>
      <circle cx="3" cy="4" r="1.5" fill="#888" stroke="#555" stroke-width="0.3"/>
      <circle cx="9" cy="8" r="1.2" fill="#888" stroke="#555" stroke-width="0.3"/>
      <circle cx="6" cy="2" r="1" fill="#888" stroke="#555" stroke-width="0.3"/>
    </pattern>
    <pattern id="p-metal" patternUnits="userSpaceOnUse" width="6" height="6">
      <rect width="6" height="6" fill="#b8bcc0"/>
      <line x1="0" y1="0" x2="6" y2="6" stroke="#60686f" stroke-width="0.4"/>
    </pattern>
    <pattern id="p-shingles" patternUnits="userSpaceOnUse" width="18" height="6">
      <rect width="18" height="6" fill="#555"/>
      <line x1="0" y1="5.5" x2="18" y2="5.5" stroke="#222" stroke-width="0.8"/>
      <line x1="9" y1="0" x2="9" y2="5.5" stroke="#222" stroke-width="0.5"/>
    </pattern>
  </defs>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
  ${defs}
  ${bg}
  ${body}
  ${dim}
  ${leaders}
  ${title}
  ${callout}
  ${titleBlock}
</svg>`;
}

function fmtInches(inches: number): string {
  const whole = Math.floor(inches);
  const frac = inches - whole;
  let fracStr = '';
  if (Math.abs(frac - 0.25) < 0.01) fracStr = ' 1/4';
  else if (Math.abs(frac - 0.5) < 0.01) fracStr = ' 1/2';
  else if (Math.abs(frac - 0.75) < 0.01) fracStr = ' 3/4';
  else if (frac > 0.01) fracStr = ` ${frac.toFixed(2)}`;
  return `${whole}${fracStr}″`;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
