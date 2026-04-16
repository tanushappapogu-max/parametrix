// Foundation plan SVG generator.
//
// Top-down view of the building's foundation: footings (dashed hidden
// lines), foundation walls (solid poché), slab extents, piers, optional
// crawl-space vents, and structural column grid. TSA rubric: Views +
// Detailing + Standards. Pure function.
//
// Consumed by the `create_foundation_plan` tool in ./index.ts.

export interface FoundationWallDef {
  // A foundation wall segment, top-down. Drawn as a thick poché band.
  x: number; // ft, start (southwest)
  y: number;
  length: number;
  orientation: 'horizontal' | 'vertical';
  thickness?: number; // ft, default 1
  footingWidth?: number; // ft, default 2 (symmetric outboard)
}

export interface FoundationPierDef {
  x: number;
  y: number;
  size?: number; // ft, default 2
  label?: string; // e.g. "P-1"
}

export interface FoundationPlanParams {
  title: string;
  totalWidth: number; // building width in ft
  totalDepth: number; // building depth in ft
  foundationType: 'slab' | 'crawl' | 'basement';
  walls: FoundationWallDef[];
  piers?: FoundationPierDef[];
  // Rectangular grid lines for column grid (A,B,C... / 1,2,3...)
  grid?: {
    xLines: number[]; // ft
    yLines: number[]; // ft
    xLabels?: string[];
    yLabels?: string[];
  };
  projectName?: string;
  studentId?: string;
  sheet?: string; // default A-102
  scale?: string; // default 1/4" = 1'-0"
  date?: string;
  drawnBy?: string;
}

const SCALE = 30;
const MARGIN = 80;
const TITLE_BLOCK_H = 130;

function formatFeet(ft: number): string {
  const whole = Math.floor(ft);
  const inches = Math.round((ft - whole) * 12);
  if (inches === 0) return `${whole}'-0"`;
  return `${whole}'-${inches}"`;
}

export function generateFoundationPlanSVG(
  params: FoundationPlanParams,
): string {
  const bw = params.totalWidth * SCALE;
  const bd = params.totalDepth * SCALE;
  const svgW = bw + MARGIN * 2;
  const svgH = bd + MARGIN * 2 + TITLE_BLOCK_H;

  const toX = (ft: number) => MARGIN + ft * SCALE;
  const toY = (ft: number) => MARGIN + (params.totalDepth - ft) * SCALE;

  const bg = `<rect width="${svgW}" height="${svgH}" fill="#fafaf8"/>`;

  // Slab / crawl / basement base layer
  let slabLayer = '';
  if (params.foundationType === 'slab') {
    slabLayer = `<rect x="${toX(0)}" y="${toY(params.totalDepth)}" width="${bw}" height="${bd}" fill="url(#hatch-slab)" stroke="#555" stroke-width="0.8"/>`;
  } else if (params.foundationType === 'crawl') {
    slabLayer = `<rect x="${toX(0)}" y="${toY(params.totalDepth)}" width="${bw}" height="${bd}" fill="url(#hatch-earth)" stroke="#555" stroke-width="0.8"/>`;
  } else {
    slabLayer = `<rect x="${toX(0)}" y="${toY(params.totalDepth)}" width="${bw}" height="${bd}" fill="#f5efe0" stroke="#555" stroke-width="0.8"/>
      <text x="${toX(params.totalWidth / 2)}" y="${toY(params.totalDepth / 2)}" text-anchor="middle" font-family="Arial" font-size="11" font-weight="700" fill="#666">BASEMENT</text>`;
  }

  // Foundation walls with footings (footings = dashed hidden lines outside wall)
  let walls = '';
  for (const w of params.walls) {
    const t = w.thickness ?? 1;
    const fw = w.footingWidth ?? 2;
    const tPx = t * SCALE;
    const fwPx = fw * SCALE;
    if (w.orientation === 'horizontal') {
      const x0 = toX(w.x);
      const yTop = toY(w.y + t / 2);
      walls += `<rect x="${x0}" y="${yTop}" width="${w.length * SCALE}" height="${tPx}" fill="url(#hatch-concrete)" stroke="#111" stroke-width="1.5"/>`;
      // Footing lines
      const fTop = toY(w.y + fw / 2);
      const fBot = toY(w.y - fw / 2);
      walls += `<rect x="${x0 - fwPx * 0.3}" y="${fTop}" width="${w.length * SCALE + fwPx * 0.6}" height="${fBot - fTop}" fill="none" stroke="#777" stroke-width="0.8" stroke-dasharray="5,3"/>`;
    } else {
      const y0 = toY(w.y + w.length);
      const xLeft = toX(w.x - t / 2);
      walls += `<rect x="${xLeft}" y="${y0}" width="${tPx}" height="${w.length * SCALE}" fill="url(#hatch-concrete)" stroke="#111" stroke-width="1.5"/>`;
      const fLeft = toX(w.x - fw / 2);
      const fRight = toX(w.x + fw / 2);
      walls += `<rect x="${fLeft}" y="${y0 - fwPx * 0.3}" width="${fRight - fLeft}" height="${w.length * SCALE + fwPx * 0.6}" fill="none" stroke="#777" stroke-width="0.8" stroke-dasharray="5,3"/>`;
    }
  }

  // Piers
  let piers = '';
  for (const p of params.piers ?? []) {
    const s = (p.size ?? 2) * SCALE;
    const px = toX(p.x - (p.size ?? 2) / 2);
    const py = toY(p.y + (p.size ?? 2) / 2);
    piers += `<rect x="${px}" y="${py}" width="${s}" height="${s}" fill="url(#hatch-concrete)" stroke="#111" stroke-width="1.2"/>`;
    // Footing around pier (dashed)
    piers += `<rect x="${px - 6}" y="${py - 6}" width="${s + 12}" height="${s + 12}" fill="none" stroke="#777" stroke-width="0.8" stroke-dasharray="4,3"/>`;
    if (p.label) {
      piers += `<text x="${px + s / 2}" y="${py + s / 2 + 3}" text-anchor="middle" font-family="Arial" font-size="8" font-weight="700" fill="#111">${p.label}</text>`;
    }
  }

  // Column grid
  let grid = '';
  if (params.grid) {
    const g = params.grid;
    g.xLines.forEach((xft, i) => {
      const x = toX(xft);
      grid += `<line x1="${x}" y1="${toY(params.totalDepth) - 30}" x2="${x}" y2="${toY(0) + 30}" stroke="#6080b8" stroke-width="0.6" stroke-dasharray="2,3,8,3"/>`;
      const label = g.xLabels?.[i] ?? String(i + 1);
      grid += `<circle cx="${x}" cy="${toY(params.totalDepth) - 30}" r="11" fill="white" stroke="#6080b8" stroke-width="1"/>`;
      grid += `<text x="${x}" y="${toY(params.totalDepth) - 27}" text-anchor="middle" font-family="Arial" font-size="10" font-weight="700" fill="#2c4a80">${label}</text>`;
    });
    g.yLines.forEach((yft, i) => {
      const y = toY(yft);
      grid += `<line x1="${toX(0) - 30}" y1="${y}" x2="${toX(params.totalWidth) + 30}" y2="${y}" stroke="#6080b8" stroke-width="0.6" stroke-dasharray="2,3,8,3"/>`;
      const label = g.yLabels?.[i] ?? String.fromCharCode(65 + i);
      grid += `<circle cx="${toX(0) - 30}" cy="${y}" r="11" fill="white" stroke="#6080b8" stroke-width="1"/>`;
      grid += `<text x="${toX(0) - 30}" y="${y + 3}" text-anchor="middle" font-family="Arial" font-size="10" font-weight="700" fill="#2c4a80">${label}</text>`;
    });
  }

  // Building boundary dimensions
  const dims = `<text x="${toX(params.totalWidth / 2)}" y="${toY(0) + 60}" text-anchor="middle" font-family="Arial" font-size="11" fill="#333">${formatFeet(params.totalWidth)}</text>
    <text x="${toX(params.totalWidth) + 60}" y="${toY(params.totalDepth / 2)}" text-anchor="middle" font-family="Arial" font-size="11" fill="#333" transform="rotate(90,${toX(params.totalWidth) + 60},${toY(params.totalDepth / 2)})">${formatFeet(params.totalDepth)}</text>`;

  // Legend
  const legendY = toY(params.totalDepth) - 55;
  const legend = `<g transform="translate(${MARGIN},${legendY})">
    <rect x="0" y="0" width="8" height="8" fill="url(#hatch-concrete)" stroke="#111" stroke-width="0.8"/>
    <text x="14" y="8" font-family="Arial" font-size="9" fill="#333">FOUNDATION WALL (poured concrete)</text>
    <line x1="0" y1="22" x2="22" y2="22" stroke="#777" stroke-width="0.8" stroke-dasharray="5,3"/>
    <text x="28" y="26" font-family="Arial" font-size="9" fill="#333">FOOTING (hidden, below)</text>
    <text x="180" y="8" font-family="Arial" font-size="9" fill="#333">${params.foundationType.toUpperCase()} FOUNDATION</text>
  </g>`;

  // North arrow
  const nx = svgW - 50;
  const ny = 50;
  const northArrow = `<g transform="translate(${nx},${ny})">
    <circle cx="0" cy="0" r="20" fill="white" stroke="#111" stroke-width="1"/>
    <polygon points="0,-16 6,5 0,0 -6,5" fill="#111"/>
    <text x="0" y="-20" text-anchor="middle" font-family="Arial" font-size="9" fill="#111" font-weight="700">N</text>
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
  const sheet = params.sheet ?? 'A-102';
  const scale = params.scale ?? '1/4″ = 1′-0″';
  const date = params.date ?? new Date().toISOString().slice(0, 10);
  const studentId = params.studentId ?? '—';
  const titleBlock = `
    <rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="white" stroke="#111" stroke-width="1.5"/>
    <line x1="${colX}" y1="${tbY}" x2="${colX}" y2="${tbY + tbH}" stroke="#111" stroke-width="1"/>
    <text x="${tbX + 10}" y="${r1y - 8}" font-family="Arial" font-size="7" fill="#888">PROJECT</text>
    <text x="${tbX + 10}" y="${r1y + 6}" font-family="Arial" font-size="13" font-weight="700" fill="#111">${params.projectName ?? params.title}</text>
    <text x="${tbX + 10}" y="${r2y - 2}" font-family="Arial" font-size="7" fill="#888">DRAWING</text>
    <text x="${tbX + 10}" y="${r2y + 12}" font-family="Arial" font-size="11" font-weight="600" fill="#111">${params.title}</text>
    <text x="${tbX + 10}" y="${r3y}" font-family="Arial" font-size="7" fill="#888">DRAWN BY</text>
    <text x="${tbX + 10}" y="${r3y + 14}" font-family="Arial" font-size="10" fill="#111">${params.drawnBy ?? studentId}</text>
    <text x="${tbX + tbW * 0.3}" y="${r3y}" font-family="Arial" font-size="7" fill="#888">STUDENT ID</text>
    <text x="${tbX + tbW * 0.3}" y="${r3y + 14}" font-family="Arial" font-size="10" fill="#111">${studentId}</text>
    <text x="${colX + 10}" y="${r1y - 8}" font-family="Arial" font-size="7" fill="#888">SCALE</text>
    <text x="${colX + 10}" y="${r1y + 6}" font-family="Arial" font-size="13" font-weight="700" fill="#111">${scale}</text>
    <text x="${colX + 10}" y="${r2y - 2}" font-family="Arial" font-size="7" fill="#888">DATE</text>
    <text x="${colX + 10}" y="${r2y + 12}" font-family="Arial" font-size="11" fill="#111">${date}</text>
    <text x="${colX + 10}" y="${r3y}" font-family="Arial" font-size="7" fill="#888">SHEET</text>
    <text x="${colX + 10}" y="${r3y + 18}" font-family="Arial" font-size="18" font-weight="700" fill="#111">${sheet}</text>
  `;

  const title = `<text x="${svgW / 2}" y="28" text-anchor="middle" font-family="Arial" font-size="14" font-weight="700" fill="#111" letter-spacing="1">${params.title.toUpperCase()}</text>`;

  const defs = `<defs>
    <pattern id="hatch-concrete" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)">
      <rect width="7" height="7" fill="#9a9995"/>
      <line x1="0" y1="0" x2="0" y2="7" stroke="#3a3a36" stroke-width="1"/>
    </pattern>
    <pattern id="hatch-slab" patternUnits="userSpaceOnUse" width="14" height="14">
      <rect width="14" height="14" fill="#e6e4df"/>
      <circle cx="3" cy="3" r="0.8" fill="#999"/>
      <circle cx="10" cy="9" r="0.8" fill="#999"/>
      <circle cx="7" cy="5" r="0.6" fill="#999"/>
    </pattern>
    <pattern id="hatch-earth" patternUnits="userSpaceOnUse" width="10" height="10">
      <rect width="10" height="10" fill="#e8e0d0"/>
      <path d="M0,10 L10,0" stroke="#a08860" stroke-width="0.5"/>
      <path d="M0,5 L5,0 M5,10 L10,5" stroke="#a08860" stroke-width="0.5"/>
    </pattern>
  </defs>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
  ${defs}
  ${bg}
  ${slabLayer}
  ${grid}
  ${walls}
  ${piers}
  ${dims}
  ${legend}
  ${title}
  ${northArrow}
  ${titleBlock}
</svg>`;
}
