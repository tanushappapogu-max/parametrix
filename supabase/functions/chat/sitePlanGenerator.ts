// Site plan SVG generator.
//
// Shows the building footprint placed on a property lot with setbacks,
// property lines, dimensioned setback distances, north arrow, driveway,
// lot landscaping hints, and an ANSI title block. Feeds the TSA CAD
// Architecture rubric's "Views" + "Architectural Design" + "Appropriate
// Standards" criteria. Pure function — safe to reuse from offline mode.
//
// Consumed by the `create_site_plan` tool in ./index.ts.

export interface SitePlanParams {
  title: string;
  lotWidth: number; // feet, east-west
  lotDepth: number; // feet, north-south
  buildingWidth: number;
  buildingDepth: number;
  // Building placement from lot southwest corner
  buildingOffsetX: number;
  buildingOffsetY: number;
  // Setbacks (ft)
  frontSetback?: number; // distance from front (south) property line to building
  rearSetback?: number;
  sideSetbackLeft?: number;
  sideSetbackRight?: number;
  // Optional driveway from street to garage
  driveway?: {
    width: number; // ft
    startX: number; // x on front property line
    endX: number; // x at building edge
  };
  // North arrow orientation; default up
  north?: 'up' | 'down' | 'left' | 'right';
  projectName?: string;
  studentId?: string;
  sheet?: string; // default A-101
  scale?: string; // default 1/16" = 1'-0"
  date?: string;
  drawnBy?: string;
}

const SCALE = 8; // pixels per foot (smaller — site plans are zoomed out)
const MARGIN = 80;
const TITLE_BLOCK_H = 130;

function formatFeet(ft: number): string {
  const whole = Math.floor(ft);
  const inches = Math.round((ft - whole) * 12);
  if (inches === 0) return `${whole}'-0"`;
  return `${whole}'-${inches}"`;
}

export function generateSitePlanSVG(params: SitePlanParams): string {
  const lotW = params.lotWidth * SCALE;
  const lotD = params.lotDepth * SCALE;
  const svgW = lotW + MARGIN * 2;
  const svgH = lotD + MARGIN * 2 + TITLE_BLOCK_H;

  const toX = (ft: number) => MARGIN + ft * SCALE;
  const toY = (ft: number) => MARGIN + (params.lotDepth - ft) * SCALE;

  const bg = `<rect width="${svgW}" height="${svgH}" fill="#fafaf8"/>`;

  // Lot — property line (thick dashed)
  const lot = `<rect x="${toX(0)}" y="${toY(params.lotDepth)}" width="${lotW}" height="${lotD}" fill="url(#lot-grass)" stroke="#1a1a1a" stroke-width="2" stroke-dasharray="14,4,2,4"/>`;

  // Setback lines (light dashed, interior)
  const fs = params.frontSetback ?? 25;
  const rs = params.rearSetback ?? 20;
  const ssl = params.sideSetbackLeft ?? 10;
  const ssr = params.sideSetbackRight ?? 10;
  const setbacks = `
    <rect x="${toX(ssl)}" y="${toY(params.lotDepth - rs)}" width="${(params.lotWidth - ssl - ssr) * SCALE}" height="${(params.lotDepth - fs - rs) * SCALE}" fill="none" stroke="#888" stroke-width="1" stroke-dasharray="4,3"/>
  `;

  // Building footprint
  const bx = toX(params.buildingOffsetX);
  const by = toY(params.buildingOffsetY + params.buildingDepth);
  const bw = params.buildingWidth * SCALE;
  const bd = params.buildingDepth * SCALE;
  const building = `<rect x="${bx}" y="${by}" width="${bw}" height="${bd}" fill="#d6d3c8" stroke="#1a1a1a" stroke-width="2"/>
    <line x1="${bx}" y1="${by}" x2="${bx + bw}" y2="${by + bd}" stroke="#1a1a1a" stroke-width="0.5"/>
    <line x1="${bx + bw}" y1="${by}" x2="${bx}" y2="${by + bd}" stroke="#1a1a1a" stroke-width="0.5"/>
    <text x="${bx + bw / 2}" y="${by + bd / 2 + 4}" text-anchor="middle" font-family="Arial" font-size="11" font-weight="700" fill="#111">HOUSE</text>
    <text x="${bx + bw / 2}" y="${by + bd / 2 + 18}" text-anchor="middle" font-family="Arial" font-size="9" fill="#333">${formatFeet(params.buildingWidth)} × ${formatFeet(params.buildingDepth)}</text>`;

  // Driveway
  let driveway = '';
  if (params.driveway) {
    const d = params.driveway;
    const dx1 = toX(d.startX);
    const dx2 = toX(d.endX);
    const dw = d.width * SCALE;
    const dy1 = toY(0);
    const dy2 = by + bd;
    driveway = `<polygon points="${dx1},${dy1} ${dx1 + dw},${dy1} ${dx2 + dw},${dy2} ${dx2},${dy2}" fill="url(#pavement)" stroke="#555" stroke-width="0.8"/>`;
  }

  // Setback dimensions
  const dims =
    `<line x1="${toX(0)}" y1="${toY(params.lotDepth - rs) + 8}" x2="${toX(0)} " y2="${toY(params.lotDepth)}" stroke="#444" stroke-width="0.8"/>` +
    // Front setback annotation
    `<text x="${bx + bw / 2}" y="${toY(0) - 8}" text-anchor="middle" font-family="Arial" font-size="10" fill="#333">FRONT SETBACK: ${formatFeet(fs)}</text>` +
    `<line x1="${bx + bw / 2}" y1="${toY(0)}" x2="${bx + bw / 2}" y2="${by + bd}" stroke="#444" stroke-width="0.8" stroke-dasharray="2,2" marker-start="url(#arrow-s)" marker-end="url(#arrow-s)"/>` +
    // Side setback (left)
    `<text x="${toX(0) + 4}" y="${by + bd / 2}" font-family="Arial" font-size="9" fill="#333">${formatFeet(ssl)}</text>` +
    `<line x1="${toX(0)}" y1="${by + bd / 2}" x2="${bx}" y2="${by + bd / 2}" stroke="#444" stroke-width="0.8" stroke-dasharray="2,2" marker-start="url(#arrow-s)" marker-end="url(#arrow-s)"/>`;

  // Property-line dimensions (outside)
  const propDims =
    `<text x="${toX(params.lotWidth / 2)}" y="${toY(params.lotDepth) - 12}" text-anchor="middle" font-family="Arial" font-size="11" fill="#111" font-weight="600">PROPERTY: ${formatFeet(params.lotWidth)} × ${formatFeet(params.lotDepth)}</text>` +
    `<text x="${toX(params.lotWidth / 2)}" y="${toY(0) + 22}" text-anchor="middle" font-family="Arial" font-size="9" fill="#666">STREET FRONTAGE (front property line)</text>`;

  // North arrow
  const nx = svgW - 50;
  const ny = 50;
  const northArrow = `<g transform="translate(${nx},${ny})">
    <circle cx="0" cy="0" r="22" fill="white" stroke="#111" stroke-width="1"/>
    <polygon points="0,-18 7,6 0,0 -7,6" fill="#111"/>
    <text x="0" y="-22" text-anchor="middle" font-family="Arial" font-size="9" fill="#111" font-weight="700">N</text>
  </g>`;

  // Title block
  const tbY = svgH - TITLE_BLOCK_H + 10;
  const tbX = MARGIN;
  const tbW = svgW - MARGIN * 2;
  const tbH = TITLE_BLOCK_H - 20;
  const colX = tbX + tbW * 0.62;
  const r1y = tbY + 22;
  const r2y = tbY + 50;
  const r3y = tbY + 78;
  const sheet = params.sheet ?? 'A-101';
  const scale = params.scale ?? '1/16″ = 1′-0″';
  const date = params.date ?? new Date().toISOString().slice(0, 10);
  const projectName = params.projectName ?? params.title;
  const studentId = params.studentId ?? '—';
  const drawnBy = params.drawnBy ?? studentId;
  const titleBlock = `
    <rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="white" stroke="#111" stroke-width="1.5"/>
    <line x1="${colX}" y1="${tbY}" x2="${colX}" y2="${tbY + tbH}" stroke="#111" stroke-width="1"/>
    <text x="${tbX + 10}" y="${r1y - 8}" font-family="Arial" font-size="7" fill="#888" letter-spacing="0.5">PROJECT</text>
    <text x="${tbX + 10}" y="${r1y + 6}" font-family="Arial" font-size="13" font-weight="700" fill="#111">${projectName}</text>
    <line x1="${tbX}" y1="${r1y + 14}" x2="${colX}" y2="${r1y + 14}" stroke="#888" stroke-width="0.5"/>
    <text x="${tbX + 10}" y="${r2y - 2}" font-family="Arial" font-size="7" fill="#888" letter-spacing="0.5">DRAWING</text>
    <text x="${tbX + 10}" y="${r2y + 12}" font-family="Arial" font-size="11" font-weight="600" fill="#111">${params.title}</text>
    <line x1="${tbX}" y1="${r2y + 18}" x2="${colX}" y2="${r2y + 18}" stroke="#888" stroke-width="0.5"/>
    <text x="${tbX + 10}" y="${r3y}" font-family="Arial" font-size="7" fill="#888" letter-spacing="0.5">DRAWN BY</text>
    <text x="${tbX + 10}" y="${r3y + 14}" font-family="Arial" font-size="10" fill="#111">${drawnBy}</text>
    <text x="${tbX + tbW * 0.3}" y="${r3y}" font-family="Arial" font-size="7" fill="#888" letter-spacing="0.5">STUDENT ID</text>
    <text x="${tbX + tbW * 0.3}" y="${r3y + 14}" font-family="Arial" font-size="10" fill="#111">${studentId}</text>
    <text x="${colX + 10}" y="${r1y - 8}" font-family="Arial" font-size="7" fill="#888" letter-spacing="0.5">SCALE</text>
    <text x="${colX + 10}" y="${r1y + 6}" font-family="Arial" font-size="13" font-weight="700" fill="#111">${scale}</text>
    <line x1="${colX}" y1="${r1y + 14}" x2="${tbX + tbW}" y2="${r1y + 14}" stroke="#888" stroke-width="0.5"/>
    <text x="${colX + 10}" y="${r2y - 2}" font-family="Arial" font-size="7" fill="#888" letter-spacing="0.5">DATE</text>
    <text x="${colX + 10}" y="${r2y + 12}" font-family="Arial" font-size="11" fill="#111">${date}</text>
    <line x1="${colX}" y1="${r2y + 18}" x2="${tbX + tbW}" y2="${r2y + 18}" stroke="#888" stroke-width="0.5"/>
    <text x="${colX + 10}" y="${r3y}" font-family="Arial" font-size="7" fill="#888" letter-spacing="0.5">SHEET</text>
    <text x="${colX + 10}" y="${r3y + 18}" font-family="Arial" font-size="18" font-weight="700" fill="#111" letter-spacing="1">${sheet}</text>
  `;

  const title = `<text x="${svgW / 2}" y="28" text-anchor="middle" font-family="Arial" font-size="14" font-weight="700" fill="#111" letter-spacing="1">${params.title.toUpperCase()}</text>`;

  // Scale bar
  const sb = `<g transform="translate(${MARGIN},${svgH - TITLE_BLOCK_H - 30})">
    <rect x="0" y="0" width="${20 * SCALE}" height="6" fill="#111"/>
    <rect x="${10 * SCALE}" y="0" width="${10 * SCALE}" height="6" fill="white" stroke="#111" stroke-width="0.8"/>
    <text x="0" y="-4" font-family="Arial" font-size="9" fill="#333">0</text>
    <text x="${10 * SCALE}" y="-4" font-family="Arial" font-size="9" fill="#333">10′</text>
    <text x="${20 * SCALE}" y="-4" font-family="Arial" font-size="9" fill="#333">20′</text>
  </g>`;

  const defs = `<defs>
    <marker id="arrow-s" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#444"/>
    </marker>
    <pattern id="lot-grass" patternUnits="userSpaceOnUse" width="8" height="8">
      <rect width="8" height="8" fill="#e8efe0"/>
      <path d="M2,6 l1,-2 M5,6 l1,-2" stroke="#9ab07a" stroke-width="0.7"/>
    </pattern>
    <pattern id="pavement" patternUnits="userSpaceOnUse" width="6" height="6">
      <rect width="6" height="6" fill="#c6c4c0"/>
      <circle cx="2" cy="2" r="0.4" fill="#888"/>
      <circle cx="5" cy="4" r="0.4" fill="#888"/>
    </pattern>
  </defs>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
  ${defs}
  ${bg}
  ${lot}
  ${driveway}
  ${setbacks}
  ${building}
  ${dims}
  ${propDims}
  ${title}
  ${sb}
  ${northArrow}
  ${titleBlock}
</svg>`;
}
