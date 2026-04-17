// Client-side mirror of supabase/functions/chat/index.ts's floor plan generator.
// Pure function — no Deno APIs, no network. Safe to bundle for offline mode.
// Keep in sync with the edge-function version.

export interface RoomDef {
  name: string;
  x: number;
  y: number;
  width: number;
  depth: number;
  doors?: Array<{
    wall: string;
    position: number;
    width?: number;
    swingIn?: boolean;
  }>;
  windows?: Array<{ wall: string; position: number; width?: number }>;
}

export interface SectionCutDef {
  label: string;
  axis: 'horizontal' | 'vertical';
  position: number;
  direction?: 'positive' | 'negative';
}

export interface TitleBlockDef {
  projectName?: string;
  studentId?: string;
  sheet?: string;
  scale?: string;
  date?: string;
  drawnBy?: string;
}

export type MEPSymbolType =
  | 'outlet'
  | 'gfci'
  | 'outlet-220'
  | 'switch'
  | 'switch-3way'
  | 'dimmer'
  | 'ceiling-light'
  | 'recessed-can'
  | 'sconce'
  | 'pendant'
  | 'ceiling-fan'
  | 'smoke-detector'
  | 'co-detector'
  | 'thermostat'
  | 'supply-register'
  | 'return-grille'
  | 'floor-drain'
  | 'hose-bib'
  | 'toilet'
  | 'sink'
  | 'bathtub'
  | 'shower'
  | 'water-heater'
  | 'furnace'
  | 'electrical-panel';

export interface MEPSymbolDef {
  type: MEPSymbolType;
  x: number;
  y: number;
  label?: string;
  rotation?: number;
}

export interface StairDef {
  x: number; // feet from SW corner
  y: number;
  width: number; // stair width in feet
  depth: number; // stair run in feet
  steps?: number; // number of treads (default 12)
  direction?: 'up' | 'down'; // direction arrow label
}

export interface FloorPlanParams {
  title: string;
  totalWidth: number;
  totalDepth: number;
  wallThickness?: number;
  rooms: RoomDef[];
  showDimensions?: boolean;
  showLabels?: boolean;
  showSqFt?: boolean;
  sectionCuts?: SectionCutDef[];
  titleBlock?: TitleBlockDef;
  mepSymbols?: MEPSymbolDef[];
  showSymbolLegend?: boolean;
  // Stair symbol
  hasStairs?: boolean;
  stairs?: StairDef[];
}

export function renderMEPSymbol(
  type: MEPSymbolType,
  cx: number,
  cy: number,
  rotation = 0,
  label?: string,
): string {
  const g = (inner: string) =>
    `<g transform="translate(${cx},${cy}) rotate(${rotation})">${inner}${label ? `<text x="0" y="24" text-anchor="middle" font-family="Arial" font-size="7" fill="#333">${label}</text>` : ''}</g>`;
  switch (type) {
    case 'outlet':
      return g(
        `<circle r="7" fill="white" stroke="#111" stroke-width="1"/><circle r="1.5" cx="-2.5" cy="0" fill="#111"/><circle r="1.5" cx="2.5" cy="0" fill="#111"/>`,
      );
    case 'gfci':
      return g(
        `<circle r="7" fill="white" stroke="#111" stroke-width="1"/><circle r="1.3" cx="-2.5" cy="0" fill="#111"/><circle r="1.3" cx="2.5" cy="0" fill="#111"/><text x="0" y="-3" text-anchor="middle" font-family="Arial" font-size="5" font-weight="700" fill="#d40">GFCI</text>`,
      );
    case 'outlet-220':
      return g(
        `<circle r="8" fill="white" stroke="#111" stroke-width="1.2"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="7" font-weight="700" fill="#111">220</text>`,
      );
    case 'switch':
      return g(
        `<circle r="6" fill="white" stroke="#111" stroke-width="1"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="9" font-weight="700" fill="#111">S</text>`,
      );
    case 'switch-3way':
      return g(
        `<circle r="6" fill="white" stroke="#111" stroke-width="1"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="8" font-weight="700" fill="#111">S₃</text>`,
      );
    case 'dimmer':
      return g(
        `<circle r="6" fill="white" stroke="#111" stroke-width="1"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="8" font-weight="700" fill="#111">Sd</text>`,
      );
    case 'ceiling-light':
      return g(
        `<circle r="9" fill="white" stroke="#111" stroke-width="1.2"/><line x1="-6" y1="-6" x2="6" y2="6" stroke="#111" stroke-width="1"/><line x1="6" y1="-6" x2="-6" y2="6" stroke="#111" stroke-width="1"/>`,
      );
    case 'recessed-can':
      return g(
        `<circle r="8" fill="white" stroke="#111" stroke-width="1"/><circle r="3" fill="#111"/>`,
      );
    case 'sconce':
      return g(
        `<path d="M-8,6 L8,6 L6,-4 L-6,-4 Z" fill="white" stroke="#111" stroke-width="1"/><line x1="-8" y1="6" x2="8" y2="6" stroke="#111" stroke-width="2"/>`,
      );
    case 'pendant':
      return g(
        `<line x1="0" y1="-12" x2="0" y2="-4" stroke="#111" stroke-width="0.8"/><circle cy="0" r="6" fill="white" stroke="#111" stroke-width="1.2"/>`,
      );
    case 'ceiling-fan':
      return g(
        `<circle r="12" fill="white" stroke="#111" stroke-width="1"/><ellipse cx="8" cy="0" rx="6" ry="1.5" fill="#ddd" stroke="#111" stroke-width="0.6"/><ellipse cx="-8" cy="0" rx="6" ry="1.5" fill="#ddd" stroke="#111" stroke-width="0.6"/><ellipse cx="0" cy="8" rx="1.5" ry="6" fill="#ddd" stroke="#111" stroke-width="0.6"/><ellipse cx="0" cy="-8" rx="1.5" ry="6" fill="#ddd" stroke="#111" stroke-width="0.6"/><circle r="3" fill="#111"/>`,
      );
    case 'smoke-detector':
      return g(
        `<circle r="8" fill="white" stroke="#d40" stroke-width="1.5"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="7" font-weight="700" fill="#d40">SD</text>`,
      );
    case 'co-detector':
      return g(
        `<circle r="8" fill="white" stroke="#d40" stroke-width="1.5"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="7" font-weight="700" fill="#d40">CO</text>`,
      );
    case 'thermostat':
      return g(
        `<rect x="-6" y="-6" width="12" height="12" fill="white" stroke="#111" stroke-width="1"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="7" font-weight="700" fill="#111">T</text>`,
      );
    case 'supply-register':
      return g(
        `<rect x="-10" y="-5" width="20" height="10" fill="white" stroke="#111" stroke-width="1"/><line x1="-10" y1="-1" x2="10" y2="-1" stroke="#111" stroke-width="0.6"/><line x1="-10" y1="1" x2="10" y2="1" stroke="#111" stroke-width="0.6"/><text x="0" y="14" text-anchor="middle" font-family="Arial" font-size="6" fill="#111">SA</text>`,
      );
    case 'return-grille':
      return g(
        `<rect x="-10" y="-5" width="20" height="10" fill="white" stroke="#111" stroke-width="1" stroke-dasharray="3,2"/><text x="0" y="14" text-anchor="middle" font-family="Arial" font-size="6" fill="#111">RA</text>`,
      );
    case 'floor-drain':
      return g(
        `<circle r="8" fill="white" stroke="#111" stroke-width="1"/><line x1="-8" y1="0" x2="8" y2="0" stroke="#111" stroke-width="0.6"/><line x1="0" y1="-8" x2="0" y2="8" stroke="#111" stroke-width="0.6"/><circle r="2" fill="#111"/>`,
      );
    case 'hose-bib':
      return g(
        `<circle r="6" fill="white" stroke="#111" stroke-width="1"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="7" font-weight="700" fill="#111">⌘</text>`,
      );
    case 'toilet':
      return g(
        `<ellipse rx="8" ry="6" cy="2" fill="white" stroke="#111" stroke-width="1"/><rect x="-6" y="-8" width="12" height="6" fill="white" stroke="#111" stroke-width="1"/>`,
      );
    case 'sink':
      return g(
        `<rect x="-10" y="-6" width="20" height="12" fill="white" stroke="#111" stroke-width="1"/><circle r="2" cx="0" cy="0" fill="#111"/>`,
      );
    case 'bathtub':
      return g(
        `<rect x="-20" y="-10" width="40" height="20" rx="3" fill="white" stroke="#111" stroke-width="1"/><rect x="-17" y="-7" width="34" height="14" rx="2" fill="none" stroke="#111" stroke-width="0.6"/><circle r="1.5" cx="-15" cy="0" fill="#111"/>`,
      );
    case 'shower':
      return g(
        `<rect x="-12" y="-12" width="24" height="24" fill="white" stroke="#111" stroke-width="1"/><line x1="-12" y1="-12" x2="12" y2="12" stroke="#111" stroke-width="0.6"/><line x1="12" y1="-12" x2="-12" y2="12" stroke="#111" stroke-width="0.6"/>`,
      );
    case 'water-heater':
      return g(
        `<circle r="12" fill="white" stroke="#111" stroke-width="1.2"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="8" font-weight="700" fill="#111">WH</text>`,
      );
    case 'furnace':
      return g(
        `<rect x="-14" y="-14" width="28" height="28" fill="white" stroke="#111" stroke-width="1.2"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="8" font-weight="700" fill="#111">FAU</text>`,
      );
    case 'electrical-panel':
      return g(
        `<rect x="-8" y="-12" width="16" height="24" fill="white" stroke="#111" stroke-width="1.2"/><text x="0" y="3" text-anchor="middle" font-family="Arial" font-size="7" font-weight="700" fill="#111">PNL</text>`,
      );
  }
}

export function generateFloorPlanSVG(params: FloorPlanParams): string {
  const SCALE = 40;
  const MARGIN = 60;
  const wt = (params.wallThickness ?? 0.5) * SCALE;
  const TITLE_BLOCK_H = params.titleBlock ? 130 : 0;
  const svgW = params.totalWidth * SCALE + MARGIN * 2;
  const svgH = params.totalDepth * SCALE + MARGIN * 2 + TITLE_BLOCK_H;

  const toX = (ft: number) => MARGIN + ft * SCALE;
  const toY = (ft: number) => MARGIN + (params.totalDepth - ft) * SCALE;

  let paths = '';
  let labels = '';
  let dims = '';
  let doors = '';
  let windows = '';
  let sectionMarkers = '';
  let stairs = '';

  const bg = `<rect width="${svgW}" height="${svgH}" fill="#fafaf8"/>`;
  paths += `<rect x="${toX(0)}" y="${toY(params.totalDepth)}" width="${params.totalWidth * SCALE}" height="${params.totalDepth * SCALE}" fill="url(#hatch-walls)" stroke="#1a1a1a" stroke-width="2.5"/>`;

  for (const room of params.rooms) {
    const rx = toX(room.x);
    const ry = toY(room.y + room.depth);
    const rw = room.width * SCALE;
    const rh = room.depth * SCALE;
    paths += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="white" stroke="#1a1a1a" stroke-width="1.8"/>`;
    if (params.showLabels !== false) {
      const cx = rx + rw / 2;
      const cy = ry + rh / 2;
      const name = room.name
        .replace(/([A-Z])/g, ' $1')
        .trim()
        .toUpperCase();
      const sqft = Math.round(room.width * room.depth);
      labels += `<text x="${cx}" y="${cy - 10}" text-anchor="middle" font-family="Arial" font-size="11" fill="#222" font-weight="700">${name}</text>`;
      labels += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="Arial" font-size="9" fill="#666">${room.width}′-0″ × ${room.depth}′-0″</text>`;
      if (params.showSqFt !== false) {
        labels += `<text x="${cx}" y="${cy + 17}" text-anchor="middle" font-family="Arial" font-size="9" fill="#444" font-weight="600">${sqft} SQ FT</text>`;
      }
    }
    for (const door of room.doors ?? []) {
      const dw = (door.width ?? 3) * SCALE;
      const dp = door.position * SCALE;
      const swingR = dw;
      if (door.wall === 'south') {
        const dx = rx + dp;
        const dy = ry + rh;
        doors += `<line x1="${dx}" y1="${dy}" x2="${dx + dw}" y2="${dy}" stroke="white" stroke-width="${wt + 1}"/>`;
        doors += `<path d="M${dx},${dy} L${dx},${dy - swingR}" stroke="#333" stroke-width="1" fill="none"/>`;
        doors += `<path d="M${dx},${dy} A${swingR},${swingR} 0 0,0 ${dx + dw},${dy}" stroke="#333" stroke-width="1" fill="rgba(200,230,255,0.3)"/>`;
      } else if (door.wall === 'north') {
        const dx = rx + dp;
        const dy = ry;
        doors += `<line x1="${dx}" y1="${dy}" x2="${dx + dw}" y2="${dy}" stroke="white" stroke-width="${wt + 1}"/>`;
        doors += `<path d="M${dx},${dy} L${dx},${dy + swingR}" stroke="#333" stroke-width="1" fill="none"/>`;
        doors += `<path d="M${dx},${dy} A${swingR},${swingR} 0 0,1 ${dx + dw},${dy}" stroke="#333" stroke-width="1" fill="rgba(200,230,255,0.3)"/>`;
      } else if (door.wall === 'east') {
        const dx = rx + rw;
        const dy = ry + rh - dp - dw;
        doors += `<line x1="${dx}" y1="${dy}" x2="${dx}" y2="${dy + dw}" stroke="white" stroke-width="${wt + 1}"/>`;
        doors += `<path d="M${dx},${dy} L${dx - swingR},${dy}" stroke="#333" stroke-width="1" fill="none"/>`;
        doors += `<path d="M${dx},${dy} A${swingR},${swingR} 0 0,0 ${dx},${dy + dw}" stroke="#333" stroke-width="1" fill="rgba(200,230,255,0.3)"/>`;
      } else if (door.wall === 'west') {
        const dx = rx;
        const dy = ry + rh - dp - dw;
        doors += `<line x1="${dx}" y1="${dy}" x2="${dx}" y2="${dy + dw}" stroke="white" stroke-width="${wt + 1}"/>`;
        doors += `<path d="M${dx},${dy} L${dx + swingR},${dy}" stroke="#333" stroke-width="1" fill="none"/>`;
        doors += `<path d="M${dx},${dy} A${swingR},${swingR} 0 0,1 ${dx},${dy + dw}" stroke="#333" stroke-width="1" fill="rgba(200,230,255,0.3)"/>`;
      }
    }
    for (const win of room.windows ?? []) {
      const ww = (win.width ?? 3) * SCALE;
      const wp = win.position * SCALE;
      const gap = 4;
      if (win.wall === 'south') {
        const wx = rx + wp;
        const wy = ry + rh;
        windows += `<line x1="${wx}" y1="${wy - gap}" x2="${wx + ww}" y2="${wy - gap}" stroke="#6bb5ff" stroke-width="2"/>`;
        windows += `<line x1="${wx}" y1="${wy + gap}" x2="${wx + ww}" y2="${wy + gap}" stroke="#6bb5ff" stroke-width="2"/>`;
      } else if (win.wall === 'north') {
        const wx = rx + wp;
        const wy = ry;
        windows += `<line x1="${wx}" y1="${wy - gap}" x2="${wx + ww}" y2="${wy - gap}" stroke="#6bb5ff" stroke-width="2"/>`;
        windows += `<line x1="${wx}" y1="${wy + gap}" x2="${wx + ww}" y2="${wy + gap}" stroke="#6bb5ff" stroke-width="2"/>`;
      } else if (win.wall === 'east') {
        const wx = rx + rw;
        const wy = ry + rh - wp - ww;
        windows += `<line x1="${wx - gap}" y1="${wy}" x2="${wx - gap}" y2="${wy + ww}" stroke="#6bb5ff" stroke-width="2"/>`;
        windows += `<line x1="${wx + gap}" y1="${wy}" x2="${wx + gap}" y2="${wy + ww}" stroke="#6bb5ff" stroke-width="2"/>`;
      } else if (win.wall === 'west') {
        const wx = rx;
        const wy = ry + rh - wp - ww;
        windows += `<line x1="${wx - gap}" y1="${wy}" x2="${wx - gap}" y2="${wy + ww}" stroke="#6bb5ff" stroke-width="2"/>`;
        windows += `<line x1="${wx + gap}" y1="${wy}" x2="${wx + gap}" y2="${wy + ww}" stroke="#6bb5ff" stroke-width="2"/>`;
      }
    }
  }

  // Stair symbols — layer A-STRS
  if (params.hasStairs && params.stairs?.length) {
    for (const s of params.stairs) {
      const sx = toX(s.x);
      const sy = toY(s.y + s.depth); // top-left in SVG coords
      const sw = s.width * SCALE;
      const sd = s.depth * SCALE;
      const numSteps = s.steps ?? 12;
      const stepH = sd / numSteps;
      const dir = s.direction ?? 'up';
      // Dashed step lines
      for (let i = 1; i < numSteps; i++) {
        const ly = sy + i * stepH;
        stairs += `<line x1="${sx}" y1="${ly}" x2="${sx + sw}" y2="${ly}" stroke="#555" stroke-width="0.8" stroke-dasharray="4,3"/>`;
      }
      // Boundary rectangle
      stairs += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sd}" fill="none" stroke="#555" stroke-width="1.2"/>`;
      // Direction arrow (vertical center)
      const arrowX = sx + sw / 2;
      const arrowY1 = sy + sd * 0.2;
      const arrowY2 = sy + sd * 0.8;
      const arrowHead = dir === 'up' ? arrowY1 : arrowY2;
      const arrowTail = dir === 'up' ? arrowY2 : arrowY1;
      stairs += `<line x1="${arrowX}" y1="${arrowTail}" x2="${arrowX}" y2="${arrowHead}" stroke="#555" stroke-width="1.5"/>`;
      if (dir === 'up') {
        stairs += `<polygon points="${arrowX},${arrowHead - 6} ${arrowX - 4},${arrowHead + 4} ${arrowX + 4},${arrowHead + 4}" fill="#555"/>`;
      } else {
        stairs += `<polygon points="${arrowX},${arrowHead + 6} ${arrowX - 4},${arrowHead - 4} ${arrowX + 4},${arrowHead - 4}" fill="#555"/>`;
      }
      // Label
      stairs += `<text x="${arrowX}" y="${sy + sd / 2 + 3}" text-anchor="middle" font-family="Arial" font-size="7" fill="#555">${dir.toUpperCase()}</text>`;
    }
  }

  if (params.showDimensions !== false) {
    const bx = toX(0);
    const by = toY(params.totalDepth);
    const bw = params.totalWidth * SCALE;
    const bh = params.totalDepth * SCALE;
    dims += `<line x1="${bx}" y1="${by + bh + 20}" x2="${bx + bw}" y2="${by + bh + 20}" stroke="#444" stroke-width="1" marker-start="url(#arrow)" marker-end="url(#arrow)"/>`;
    dims += `<text x="${bx + bw / 2}" y="${by + bh + 35}" text-anchor="middle" font-family="Arial" font-size="11" fill="#333">${params.totalWidth}′-0″</text>`;
    dims += `<line x1="${bx + bw + 20}" y1="${by}" x2="${bx + bw + 20}" y2="${by + bh}" stroke="#444" stroke-width="1" marker-start="url(#arrow)" marker-end="url(#arrow)"/>`;
    dims += `<text x="${bx + bw + 35}" y="${by + bh / 2}" text-anchor="middle" font-family="Arial" font-size="11" fill="#333" transform="rotate(90,${bx + bw + 35},${by + bh / 2})">${params.totalDepth}′-0″</text>`;
  }

  for (const cut of params.sectionCuts ?? []) {
    const isH = cut.axis === 'horizontal';
    const dir = cut.direction ?? 'positive';
    if (isH) {
      const y = toY(cut.position);
      const x1 = toX(0) - 18;
      const x2 = toX(params.totalWidth) + 18;
      sectionMarkers += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#b80000" stroke-width="1.5" stroke-dasharray="10,4,2,4"/>`;
      const ay = dir === 'positive' ? y - 9 : y + 9;
      sectionMarkers += `<circle cx="${x1}" cy="${y}" r="10" fill="white" stroke="#b80000" stroke-width="1.5"/>`;
      sectionMarkers += `<text x="${x1}" y="${y + 3}" text-anchor="middle" font-family="Arial" font-size="10" font-weight="700" fill="#b80000">${cut.label.split('-')[0]}</text>`;
      sectionMarkers += `<circle cx="${x2}" cy="${y}" r="10" fill="white" stroke="#b80000" stroke-width="1.5"/>`;
      sectionMarkers += `<text x="${x2}" y="${y + 3}" text-anchor="middle" font-family="Arial" font-size="10" font-weight="700" fill="#b80000">${cut.label.split('-')[1] ?? cut.label}</text>`;
      sectionMarkers += `<polygon points="${x1 + 14},${ay} ${x1 + 20},${ay} ${x1 + 17},${dir === 'positive' ? ay - 6 : ay + 6}" fill="#b80000"/>`;
      sectionMarkers += `<polygon points="${x2 - 20},${ay} ${x2 - 14},${ay} ${x2 - 17},${dir === 'positive' ? ay - 6 : ay + 6}" fill="#b80000"/>`;
    } else {
      const x = toX(cut.position);
      const y1 = toY(params.totalDepth) - 18;
      const y2 = toY(0) + 18;
      sectionMarkers += `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#b80000" stroke-width="1.5" stroke-dasharray="10,4,2,4"/>`;
      const ax = dir === 'positive' ? x + 9 : x - 9;
      sectionMarkers += `<circle cx="${x}" cy="${y1}" r="10" fill="white" stroke="#b80000" stroke-width="1.5"/>`;
      sectionMarkers += `<text x="${x}" y="${y1 + 3}" text-anchor="middle" font-family="Arial" font-size="10" font-weight="700" fill="#b80000">${cut.label.split('-')[0]}</text>`;
      sectionMarkers += `<circle cx="${x}" cy="${y2}" r="10" fill="white" stroke="#b80000" stroke-width="1.5"/>`;
      sectionMarkers += `<text x="${x}" y="${y2 + 3}" text-anchor="middle" font-family="Arial" font-size="10" font-weight="700" fill="#b80000">${cut.label.split('-')[1] ?? cut.label}</text>`;
      sectionMarkers += `<polygon points="${ax},${y1 + 14} ${ax},${y1 + 20} ${dir === 'positive' ? ax + 6 : ax - 6},${y1 + 17}" fill="#b80000"/>`;
      sectionMarkers += `<polygon points="${ax},${y2 - 20} ${ax},${y2 - 14} ${dir === 'positive' ? ax + 6 : ax - 6},${y2 - 17}" fill="#b80000"/>`;
    }
  }

  const title = `<text x="${svgW / 2}" y="22" text-anchor="middle" font-family="Arial" font-size="14" font-weight="700" fill="#111" letter-spacing="1">${params.title.toUpperCase()}</text>`;

  const nax = svgW - 40;
  const nay = 34;
  const northArrow = `<g transform="translate(${nax},${nay})">
    <circle cx="0" cy="0" r="18" fill="white" stroke="#333" stroke-width="1"/>
    <polygon points="0,-14 5,4 0,0 -5,4" fill="#111"/>
    <text x="0" y="-16" text-anchor="middle" font-family="Arial" font-size="8" fill="#111" font-weight="700">N</text>
  </g>`;

  let titleBlock = '';
  if (params.titleBlock) {
    const tb = params.titleBlock;
    const tbY = svgH - TITLE_BLOCK_H + 10;
    const tbX = MARGIN;
    const tbW = svgW - MARGIN * 2;
    const tbH = TITLE_BLOCK_H - 20;
    titleBlock += `<rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="white" stroke="#111" stroke-width="1.5"/>`;
    const colX = tbX + tbW * 0.62;
    titleBlock += `<line x1="${colX}" y1="${tbY}" x2="${colX}" y2="${tbY + tbH}" stroke="#111" stroke-width="1"/>`;
    const r1y = tbY + 22;
    const r2y = tbY + 50;
    const r3y = tbY + 78;
    titleBlock += `<text x="${tbX + 10}" y="${r1y - 8}" font-family="Arial" font-size="7" fill="#888">PROJECT</text>`;
    titleBlock += `<text x="${tbX + 10}" y="${r1y + 6}" font-family="Arial" font-size="13" font-weight="700" fill="#111">${tb.projectName ?? params.title}</text>`;
    titleBlock += `<text x="${tbX + 10}" y="${r2y - 2}" font-family="Arial" font-size="7" fill="#888">DRAWING</text>`;
    titleBlock += `<text x="${tbX + 10}" y="${r2y + 12}" font-family="Arial" font-size="11" font-weight="600" fill="#111">${params.title}</text>`;
    titleBlock += `<text x="${tbX + 10}" y="${r3y}" font-family="Arial" font-size="7" fill="#888">DRAWN BY</text>`;
    titleBlock += `<text x="${tbX + 10}" y="${r3y + 14}" font-family="Arial" font-size="10" fill="#111">${tb.drawnBy ?? tb.studentId ?? '—'}</text>`;
    titleBlock += `<text x="${tbX + tbW * 0.3}" y="${r3y}" font-family="Arial" font-size="7" fill="#888">STUDENT ID</text>`;
    titleBlock += `<text x="${tbX + tbW * 0.3}" y="${r3y + 14}" font-family="Arial" font-size="10" fill="#111">${tb.studentId ?? '—'}</text>`;
    const rcX = colX + 10;
    titleBlock += `<text x="${rcX}" y="${r1y - 8}" font-family="Arial" font-size="7" fill="#888">SCALE</text>`;
    titleBlock += `<text x="${rcX}" y="${r1y + 6}" font-family="Arial" font-size="13" font-weight="700" fill="#111">${tb.scale ?? '1/4″ = 1′-0″'}</text>`;
    titleBlock += `<text x="${rcX}" y="${r2y - 2}" font-family="Arial" font-size="7" fill="#888">DATE</text>`;
    titleBlock += `<text x="${rcX}" y="${r2y + 12}" font-family="Arial" font-size="11" fill="#111">${tb.date ?? new Date().toISOString().slice(0, 10)}</text>`;
    titleBlock += `<text x="${rcX}" y="${r3y}" font-family="Arial" font-size="7" fill="#888">SHEET</text>`;
    titleBlock += `<text x="${rcX}" y="${r3y + 18}" font-family="Arial" font-size="18" font-weight="700" fill="#111">${tb.sheet ?? 'A-103'}</text>`;
  }

  const defs = `<defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#444"/>
    </marker>
    <pattern id="hatch-walls" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)">
      <rect width="7" height="7" fill="#2e2e2c"/>
      <line x1="0" y1="0" x2="0" y2="7" stroke="#0a0a09" stroke-width="1.2"/>
    </pattern>
  </defs>`;

  let mep = '';
  for (const s of params.mepSymbols ?? []) {
    mep += renderMEPSymbol(
      s.type,
      toX(s.x),
      toY(s.y),
      s.rotation ?? 0,
      s.label,
    );
  }

  let symbolLegend = '';
  if (params.showSymbolLegend && (params.mepSymbols?.length ?? 0) > 0) {
    const presentTypes = Array.from(
      new Set((params.mepSymbols ?? []).map((s) => s.type)),
    );
    const rowH = 18;
    const legW = 170;
    const legH = presentTypes.length * rowH + 24;
    const legX = svgW - legW - 30;
    const legY = 70;
    const LEGEND_LABELS: Record<MEPSymbolType, string> = {
      outlet: 'Duplex Outlet',
      gfci: 'GFCI Outlet',
      'outlet-220': '220V Outlet',
      switch: 'Switch',
      'switch-3way': '3-Way Switch',
      dimmer: 'Dimmer',
      'ceiling-light': 'Ceiling Light',
      'recessed-can': 'Recessed Can',
      sconce: 'Wall Sconce',
      pendant: 'Pendant Light',
      'ceiling-fan': 'Ceiling Fan',
      'smoke-detector': 'Smoke Detector',
      'co-detector': 'CO Detector',
      thermostat: 'Thermostat',
      'supply-register': 'Supply Register',
      'return-grille': 'Return Grille',
      'floor-drain': 'Floor Drain',
      'hose-bib': 'Hose Bib',
      toilet: 'Water Closet',
      sink: 'Sink',
      bathtub: 'Bathtub',
      shower: 'Shower',
      'water-heater': 'Water Heater',
      furnace: 'Furnace',
      'electrical-panel': 'Electrical Panel',
    };
    symbolLegend += `<g>
      <rect x="${legX}" y="${legY}" width="${legW}" height="${legH}" fill="white" fill-opacity="0.95" stroke="#111" stroke-width="1"/>
      <text x="${legX + legW / 2}" y="${legY + 14}" text-anchor="middle" font-family="Arial" font-size="9" font-weight="700" fill="#111" letter-spacing="1">LEGEND</text>`;
    presentTypes.forEach((t, i) => {
      const ry = legY + 28 + i * rowH;
      symbolLegend += renderMEPSymbol(t, legX + 18, ry);
      symbolLegend += `<text x="${legX + 36}" y="${ry + 3}" font-family="Arial" font-size="9" fill="#333">${LEGEND_LABELS[t] ?? t}</text>`;
    });
    symbolLegend += `</g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
  ${defs}
  ${bg}
  <g id="A-WALL">${paths}</g>
  <g id="A-DOOR-SWNG">${doors}</g>
  <g id="A-GLAZ">${windows}</g>
  <g id="A-STRS">${stairs}</g>
  <g id="A-FLOR-MEP">${mep}</g>
  <g id="A-ANNO-TEXT">${labels}</g>
  <g id="A-ANNO-DIMS">${dims}</g>
  <g id="A-SECT">${sectionMarkers}</g>
  ${title}
  ${northArrow}
  ${symbolLegend}
  ${titleBlock}
</svg>`;
}
