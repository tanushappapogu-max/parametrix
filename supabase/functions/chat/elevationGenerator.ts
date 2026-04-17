// Architectural elevation view SVG generator.
//
// Produces a 2D orthographic projection of a single building facade, with
// roof, openings, siding hatching, dimensions, grade/foundation, and a title
// block. Designed to feed the TSA CAD-Architecture rubric's "Views" +
// "Detailing" + "Dimensioning" + "Use of Symbols" + "Appropriate Standards"
// criteria.
//
// Consumed by the `create_elevation` tool in ./index.ts. Pure function, no
// side effects — easy to unit test and to reuse from an offline mode.

export type Facade = 'north' | 'south' | 'east' | 'west';
export type RoofType = 'gable' | 'hip' | 'flat' | 'shed' | 'mansard';
export type Siding =
  | 'brick'
  | 'wood-lap'
  | 'wood-shingle'
  | 'stucco'
  | 'vinyl-lap'
  | 'stone'
  | 'board-and-batten';
export type WindowStyle =
  | 'double-hung'
  | 'casement'
  | 'fixed'
  | 'bay'
  | 'picture'
  | 'sliding'
  | 'awning';

export interface ElevationOpening {
  type: 'window' | 'door' | 'garage-door';
  x: number; // horizontal position from left edge of facade, ft
  width: number; // ft
  height: number; // ft
  sill: number; // ft above current story floor
  storyIndex?: number; // which story (0-indexed); default 0
  style?: WindowStyle; // only used when type='window'
  label?: string; // optional — e.g. "W-1"
}

export interface ElevationStory {
  height: number; // floor-to-floor, ft
  label?: string; // e.g. "1st Floor", "2nd Floor"
}

export interface ElevationParams {
  title: string; // e.g. "North Elevation"
  facade: Facade;
  width: number; // facade width in ft
  stories: ElevationStory[]; // bottom to top
  openings?: ElevationOpening[];
  roof?: {
    type: RoofType;
    pitch?: number; // rise over 12 (e.g. 6 = 6:12)
    overhang?: number; // ft, default 1
    showGableEnd?: boolean; // true if viewing the gable end of a gable roof
    chimney?: { x: number; width: number; height: number };
  };
  foundationHeight?: number; // exposed foundation above grade in ft (default 1)
  gradeBelow?: number; // ft shown below grade line (default 1.5)
  siding?: Siding;
  scale?: string; // e.g. `1/4" = 1'-0"` — default
  showDimensions?: boolean;
  showLabels?: boolean;
  sheetNumber?: string; // optional — e.g. "A-201"
  projectName?: string;
  drawnBy?: string; // student ID
  date?: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const SCALE = 30; // pixels per foot — slightly smaller than floor plan for fit
const MARGIN_LEFT = 90;
const MARGIN_RIGHT = 90;
const MARGIN_TOP = 60;
const MARGIN_BOTTOM = 110;

function formatFeet(ft: number): string {
  const whole = Math.floor(ft);
  const inches = Math.round((ft - whole) * 12);
  if (inches === 0) return `${whole}'-0"`;
  return `${whole}'-${inches}"`;
}

function sidingPattern(siding: Siding, id: string): string {
  // SVG pattern fragments. Each returns a <pattern> element.
  switch (siding) {
    case 'brick':
      return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="24" height="10">
        <rect width="24" height="10" fill="#c07a5a"/>
        <line x1="0" y1="0" x2="24" y2="0" stroke="#5d3522" stroke-width="0.8"/>
        <line x1="0" y1="5" x2="24" y2="5" stroke="#5d3522" stroke-width="0.8"/>
        <line x1="12" y1="0" x2="12" y2="5" stroke="#5d3522" stroke-width="0.8"/>
        <line x1="0" y1="5" x2="0" y2="10" stroke="#5d3522" stroke-width="0.8"/>
        <line x1="24" y1="5" x2="24" y2="10" stroke="#5d3522" stroke-width="0.8"/>
      </pattern>`;
    case 'wood-lap':
      return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="40" height="8">
        <rect width="40" height="8" fill="#e8d9b6"/>
        <line x1="0" y1="7.5" x2="40" y2="7.5" stroke="#8a6a3a" stroke-width="0.6"/>
      </pattern>`;
    case 'wood-shingle':
      return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="16" height="10">
        <rect width="16" height="10" fill="#b89068"/>
        <path d="M0,10 L0,3 L4,0 L8,3 L12,0 L16,3 L16,10 Z" fill="none" stroke="#5d3522" stroke-width="0.6"/>
      </pattern>`;
    case 'stucco':
      return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="6" height="6">
        <rect width="6" height="6" fill="#ece4d2"/>
        <circle cx="1" cy="1" r="0.3" fill="#b5a88c"/>
        <circle cx="4" cy="3" r="0.3" fill="#b5a88c"/>
        <circle cx="2" cy="5" r="0.3" fill="#b5a88c"/>
      </pattern>`;
    case 'vinyl-lap':
      return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="40" height="6">
        <rect width="40" height="6" fill="#f0f0e8"/>
        <line x1="0" y1="5.5" x2="40" y2="5.5" stroke="#a8a89c" stroke-width="0.5"/>
      </pattern>`;
    case 'stone':
      return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="30" height="20">
        <rect width="30" height="20" fill="#9c8f7a"/>
        <path d="M0,6 Q7,4 14,7 T30,6 M0,14 Q8,12 16,15 T30,13" stroke="#4a3f30" stroke-width="0.8" fill="none"/>
        <path d="M10,0 L9,7 M20,7 L21,14 M5,14 L6,20 M18,14 L17,20" stroke="#4a3f30" stroke-width="0.8" fill="none"/>
      </pattern>`;
    case 'board-and-batten':
      return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="20" height="10">
        <rect width="20" height="10" fill="#d8c9a8"/>
        <rect x="9" width="2" height="10" fill="#8a6a3a"/>
      </pattern>`;
  }
}

function gradeHatch(): string {
  return `<pattern id="grade-hatch" patternUnits="userSpaceOnUse" width="10" height="10">
    <rect width="10" height="10" fill="#d8c896"/>
    <line x1="0" y1="10" x2="10" y2="0" stroke="#8a6a3a" stroke-width="0.6"/>
    <line x1="-2" y1="2" x2="2" y2="-2" stroke="#8a6a3a" stroke-width="0.6"/>
    <line x1="8" y1="12" x2="12" y2="8" stroke="#8a6a3a" stroke-width="0.6"/>
  </pattern>`;
}

function archTick(x: number, y: number, vertical = false): string {
  // 45-degree tick mark (architectural dimensioning standard)
  const len = 6;
  if (vertical) {
    return `<line x1="${x - len / 2}" y1="${y + len / 2}" x2="${x + len / 2}" y2="${y - len / 2}" stroke="#222" stroke-width="1"/>`;
  }
  return `<line x1="${x - len / 2}" y1="${y - len / 2}" x2="${x + len / 2}" y2="${y + len / 2}" stroke="#222" stroke-width="1"/>`;
}

// ── Main generator ──────────────────────────────────────────────────────────

export function generateElevationSVG(params: ElevationParams): string {
  const roof = params.roof ?? {
    type: 'gable' as RoofType,
    pitch: 6,
    overhang: 1,
    showGableEnd: true,
  };
  const pitch = roof.pitch ?? 6;
  const overhang = roof.overhang ?? 1;
  const foundationHeight = params.foundationHeight ?? 1;
  const gradeBelow = params.gradeBelow ?? 1.5;
  const siding = params.siding ?? 'wood-lap';
  const scale = params.scale ?? `1/4" = 1'-0"`;

  // Wall height total (all stories)
  const wallHeight = params.stories.reduce((s, st) => s + st.height, 0);

  // Roof apex height above top of wall
  let roofRise = 0;
  if (roof.type === 'gable' && roof.showGableEnd !== false) {
    roofRise = ((params.width / 2) * pitch) / 12;
  } else if (roof.type === 'hip') {
    roofRise = ((Math.min(params.width, params.width) / 2) * pitch) / 12;
  } else if (roof.type === 'shed') {
    roofRise = (params.width * pitch) / 12;
  } else if (roof.type === 'mansard') {
    roofRise = 4;
  }

  const totalBuildingHeight =
    foundationHeight + wallHeight + roofRise + gradeBelow;
  const svgW = params.width * SCALE + MARGIN_LEFT + MARGIN_RIGHT;
  const svgH = totalBuildingHeight * SCALE + MARGIN_TOP + MARGIN_BOTTOM;

  // Coordinate helpers — y=0 is grade line
  const gradeY =
    MARGIN_TOP + (roofRise + wallHeight + foundationHeight) * SCALE;
  const toX = (ft: number) => MARGIN_LEFT + ft * SCALE;
  const toYFromGrade = (ftAboveGrade: number) => gradeY - ftAboveGrade * SCALE;

  // Story floor elevations (ft above grade)
  const storyFloorElevations: number[] = [foundationHeight];
  for (let i = 0; i < params.stories.length - 1; i++) {
    storyFloorElevations.push(
      storyFloorElevations[i] + params.stories[i].height,
    );
  }
  const topOfWall = foundationHeight + wallHeight;

  const bg = `<rect width="${svgW}" height="${svgH}" fill="#fafaf8"/>`;

  // Sky
  const sky = `<rect x="0" y="0" width="${svgW}" height="${gradeY - foundationHeight * SCALE}" fill="#eef4f8"/>`;

  // Below-grade fill
  const belowGrade = `<rect x="0" y="${gradeY}" width="${svgW}" height="${svgH - gradeY}" fill="url(#grade-hatch)"/>`;

  // Facade wall body (rectangle from top-of-foundation to top-of-wall)
  const wallLeft = toX(0);
  const wallTop = toYFromGrade(topOfWall);
  const wallW = params.width * SCALE;
  const wallBodyH = wallHeight * SCALE;

  const wallBody = `<rect x="${wallLeft}" y="${wallTop}" width="${wallW}" height="${wallBodyH}" fill="url(#siding)" stroke="#1a1a1a" stroke-width="2"/>`;

  // Exposed foundation
  const foundationTop = toYFromGrade(foundationHeight);
  const foundation = `<rect x="${wallLeft - 2}" y="${foundationTop}" width="${wallW + 4}" height="${foundationHeight * SCALE}" fill="#b8b5a8" stroke="#1a1a1a" stroke-width="2"/>`;

  // Foundation footing (dashed, below grade)
  const footing = `<rect x="${wallLeft - 8}" y="${gradeY}" width="${wallW + 16}" height="${gradeBelow * SCALE - 4}" fill="none" stroke="#666" stroke-width="1" stroke-dasharray="4,3"/>`;

  // Grade line (heavy)
  const gradeLine = `<line x1="0" y1="${gradeY}" x2="${svgW}" y2="${gradeY}" stroke="#1a1a1a" stroke-width="2.5"/>`;

  // Floor lines (between stories, dashed centerlines for clarity)
  let floorLines = '';
  for (let i = 1; i < storyFloorElevations.length; i++) {
    const y = toYFromGrade(storyFloorElevations[i]);
    floorLines += `<line x1="${wallLeft - 10}" y1="${y}" x2="${wallLeft + wallW + 10}" y2="${y}" stroke="#888" stroke-width="0.8" stroke-dasharray="10,3,2,3"/>`;
  }

  // ── Roof ──
  let roofShapes = '';
  const ohX = overhang * SCALE;

  if (roof.type === 'gable' && roof.showGableEnd !== false) {
    // Triangle gable
    const apexX = wallLeft + wallW / 2;
    const apexY = toYFromGrade(topOfWall + roofRise);
    const leftEaveX = wallLeft - ohX;
    const rightEaveX = wallLeft + wallW + ohX;
    const eaveY = wallTop;
    roofShapes += `<polygon points="${leftEaveX},${eaveY} ${apexX},${apexY} ${rightEaveX},${eaveY}" fill="#6a5a4a" stroke="#1a1a1a" stroke-width="2"/>`;
    // Fascia band
    roofShapes += `<line x1="${leftEaveX}" y1="${eaveY}" x2="${rightEaveX}" y2="${eaveY}" stroke="#2a2018" stroke-width="2.5"/>`;
    // Pitch annotation: 6:12 triangle
    const pitchX = apexX + 30;
    const pitchY = apexY + 40;
    roofShapes += `<polyline points="${pitchX},${pitchY} ${pitchX + 30},${pitchY} ${pitchX + 30},${pitchY - (pitch / 12) * 30}" fill="none" stroke="#333" stroke-width="0.8"/>`;
    roofShapes += `<text x="${pitchX + 15}" y="${pitchY + 11}" text-anchor="middle" font-family="Arial" font-size="9" fill="#333">12</text>`;
    roofShapes += `<text x="${pitchX + 37}" y="${pitchY - (pitch / 12) * 15 + 3}" font-family="Arial" font-size="9" fill="#333">${pitch}</text>`;
  } else if (roof.type === 'gable' && roof.showGableEnd === false) {
    // Eave side — show ridge line
    const rectL = wallLeft - ohX;
    const rectW = wallW + ohX * 2;
    const ridgeY = toYFromGrade(topOfWall + roofRise * 0.4);
    roofShapes += `<rect x="${rectL}" y="${ridgeY}" width="${rectW}" height="${toYFromGrade(topOfWall) - ridgeY}" fill="#6a5a4a" stroke="#1a1a1a" stroke-width="2"/>`;
    roofShapes += `<line x1="${rectL + 10}" y1="${ridgeY + 4}" x2="${rectL + rectW - 10}" y2="${ridgeY + 4}" stroke="#2a2018" stroke-width="1.5"/>`;
  } else if (roof.type === 'hip') {
    // Trapezoid
    const apexY = toYFromGrade(topOfWall + roofRise);
    const insetX = wallW * 0.25;
    roofShapes += `<polygon points="${wallLeft - ohX},${wallTop} ${wallLeft + insetX},${apexY} ${wallLeft + wallW - insetX},${apexY} ${wallLeft + wallW + ohX},${wallTop}" fill="#6a5a4a" stroke="#1a1a1a" stroke-width="2"/>`;
  } else if (roof.type === 'flat') {
    // Parapet cap
    roofShapes += `<rect x="${wallLeft - 4}" y="${wallTop - 8}" width="${wallW + 8}" height="8" fill="#555" stroke="#1a1a1a" stroke-width="1.5"/>`;
  } else if (roof.type === 'shed') {
    // Slanted line low-left to high-right
    const lowY = wallTop;
    const highY = toYFromGrade(topOfWall + roofRise);
    roofShapes += `<polygon points="${wallLeft - ohX},${lowY} ${wallLeft + wallW + ohX},${highY} ${wallLeft + wallW + ohX},${highY - 6} ${wallLeft - ohX},${lowY - 6}" fill="#6a5a4a" stroke="#1a1a1a" stroke-width="2"/>`;
  } else if (roof.type === 'mansard') {
    // Two-slope mansard
    const steepTopY = toYFromGrade(topOfWall + roofRise * 0.8);
    const flatInset = wallW * 0.2;
    roofShapes += `<polygon points="${wallLeft - ohX},${wallTop} ${wallLeft + flatInset},${steepTopY} ${wallLeft + wallW - flatInset},${steepTopY} ${wallLeft + wallW + ohX},${wallTop}" fill="#4a3a2a" stroke="#1a1a1a" stroke-width="2"/>`;
    roofShapes += `<polygon points="${wallLeft + flatInset},${steepTopY} ${wallLeft + wallW - flatInset},${steepTopY} ${wallLeft + wallW * 0.6},${toYFromGrade(topOfWall + roofRise)} ${wallLeft + wallW * 0.4},${toYFromGrade(topOfWall + roofRise)}" fill="#6a5a4a" stroke="#1a1a1a" stroke-width="2"/>`;
  }

  // Chimney
  if (roof.chimney) {
    const cx = toX(roof.chimney.x);
    const cTop = toYFromGrade(topOfWall + roof.chimney.height);
    const cH =
      (topOfWall - foundationHeight) * 0 +
      roof.chimney.height * SCALE +
      roofRise * SCALE * 0.7;
    const cW = roof.chimney.width * SCALE;
    roofShapes += `<rect x="${cx}" y="${cTop}" width="${cW}" height="${cH}" fill="url(#siding)" stroke="#1a1a1a" stroke-width="1.5"/>`;
    roofShapes += `<rect x="${cx - 3}" y="${cTop - 6}" width="${cW + 6}" height="6" fill="#333"/>`;
  }

  // ── Openings (windows / doors) ──
  let openings = '';
  const openingDims: Array<{
    x: number;
    width: number;
    storyIndex: number;
    label: string;
  }> = [];

  for (const op of params.openings ?? []) {
    const si = op.storyIndex ?? 0;
    if (si >= storyFloorElevations.length) continue;
    const storyFloor = storyFloorElevations[si];
    const ox = toX(op.x);
    const oyBottom = toYFromGrade(storyFloor + op.sill);
    const oyTop = toYFromGrade(storyFloor + op.sill + op.height);
    const ow = op.width * SCALE;
    const oh = oyBottom - oyTop;

    if (op.type === 'door') {
      // Door: solid rectangle with panels
      openings += `<rect x="${ox}" y="${oyTop}" width="${ow}" height="${oh}" fill="#8a6a3a" stroke="#1a1a1a" stroke-width="1.5"/>`;
      // Panels
      const panelInset = 4;
      openings += `<rect x="${ox + panelInset}" y="${oyTop + panelInset}" width="${ow - panelInset * 2}" height="${oh / 2 - panelInset * 1.5}" fill="none" stroke="#3a2a18" stroke-width="0.8"/>`;
      openings += `<rect x="${ox + panelInset}" y="${oyTop + oh / 2 + panelInset / 2}" width="${ow - panelInset * 2}" height="${oh / 2 - panelInset * 1.5}" fill="none" stroke="#3a2a18" stroke-width="0.8"/>`;
      // Threshold
      openings += `<line x1="${ox - 2}" y1="${oyBottom}" x2="${ox + ow + 2}" y2="${oyBottom}" stroke="#1a1a1a" stroke-width="2"/>`;
      // Knob
      openings += `<circle cx="${ox + ow - 6}" cy="${oyTop + oh / 2}" r="1.5" fill="#c9a34a"/>`;
      if (op.label) {
        openings += `<text x="${ox + ow / 2}" y="${oyBottom + 12}" text-anchor="middle" font-family="Arial" font-size="8" fill="#333">${op.label}</text>`;
      }
      openingDims.push({
        x: op.x,
        width: op.width,
        storyIndex: si,
        label: op.label ?? 'Door',
      });
    } else if (op.type === 'garage-door') {
      openings += `<rect x="${ox}" y="${oyTop}" width="${ow}" height="${oh}" fill="#d8d5c8" stroke="#1a1a1a" stroke-width="1.5"/>`;
      // Horizontal panel lines
      const panels = 4;
      for (let i = 1; i < panels; i++) {
        const py = oyTop + (oh / panels) * i;
        openings += `<line x1="${ox}" y1="${py}" x2="${ox + ow}" y2="${py}" stroke="#8a8578" stroke-width="0.8"/>`;
      }
      openings += `<line x1="${ox - 2}" y1="${oyBottom}" x2="${ox + ow + 2}" y2="${oyBottom}" stroke="#1a1a1a" stroke-width="2"/>`;
      openingDims.push({
        x: op.x,
        width: op.width,
        storyIndex: si,
        label: op.label ?? 'Garage',
      });
    } else {
      // Window
      const style = op.style ?? 'double-hung';
      openings += `<rect x="${ox}" y="${oyTop}" width="${ow}" height="${oh}" fill="#c8e0ee" stroke="#1a1a1a" stroke-width="1.5"/>`;
      // Muntin patterns
      if (style === 'double-hung') {
        openings += `<line x1="${ox}" y1="${oyTop + oh / 2}" x2="${ox + ow}" y2="${oyTop + oh / 2}" stroke="#1a1a1a" stroke-width="1.2"/>`;
        openings += `<line x1="${ox + ow / 2}" y1="${oyTop}" x2="${ox + ow / 2}" y2="${oyTop + oh / 2}" stroke="#555" stroke-width="0.6"/>`;
        openings += `<line x1="${ox + ow / 2}" y1="${oyTop + oh / 2}" x2="${ox + ow / 2}" y2="${oyBottom}" stroke="#555" stroke-width="0.6"/>`;
      } else if (style === 'casement') {
        openings += `<line x1="${ox + ow / 2}" y1="${oyTop}" x2="${ox + ow / 2}" y2="${oyBottom}" stroke="#1a1a1a" stroke-width="1.2"/>`;
        // Hinge indicators (dashed diagonal to hinge side)
        openings += `<line x1="${ox + 2}" y1="${oyBottom - 2}" x2="${ox + ow / 2 - 2}" y2="${oyTop + 2}" stroke="#666" stroke-width="0.5" stroke-dasharray="2,2"/>`;
      } else if (style === 'fixed' || style === 'picture') {
        openings += `<line x1="${ox + ow / 2}" y1="${oyTop}" x2="${ox + ow / 2}" y2="${oyBottom}" stroke="#555" stroke-width="0.6"/>`;
        openings += `<line x1="${ox}" y1="${oyTop + oh / 2}" x2="${ox + ow}" y2="${oyTop + oh / 2}" stroke="#555" stroke-width="0.6"/>`;
      } else if (style === 'bay') {
        // Projected bay window — angled returns
        const proj = 8;
        openings += `<polygon points="${ox},${oyTop} ${ox - proj},${oyTop + 6} ${ox - proj},${oyBottom - 6} ${ox},${oyBottom}" fill="#c8e0ee" stroke="#1a1a1a" stroke-width="1.2"/>`;
        openings += `<polygon points="${ox + ow},${oyTop} ${ox + ow + proj},${oyTop + 6} ${ox + ow + proj},${oyBottom - 6} ${ox + ow},${oyBottom}" fill="#c8e0ee" stroke="#1a1a1a" stroke-width="1.2"/>`;
      } else if (style === 'sliding') {
        openings += `<line x1="${ox + ow / 2}" y1="${oyTop}" x2="${ox + ow / 2}" y2="${oyBottom}" stroke="#1a1a1a" stroke-width="1.2"/>`;
        openings += `<path d="M${ox + ow / 2 - 4},${oyTop + oh / 2} L${ox + 4},${oyTop + oh / 2}" stroke="#666" stroke-width="0.5" marker-end="url(#arrow)"/>`;
      } else if (style === 'awning') {
        openings += `<line x1="${ox}" y1="${oyTop + oh / 2}" x2="${ox + ow}" y2="${oyTop + oh / 2}" stroke="#1a1a1a" stroke-width="1.2"/>`;
        openings += `<line x1="${ox + 2}" y1="${oyBottom - 2}" x2="${ox + ow - 2}" y2="${oyTop + oh / 2 + 2}" stroke="#666" stroke-width="0.5" stroke-dasharray="2,2"/>`;
      }
      // Sill
      openings += `<line x1="${ox - 2}" y1="${oyBottom}" x2="${ox + ow + 2}" y2="${oyBottom}" stroke="#1a1a1a" stroke-width="1.8"/>`;
      // Header
      openings += `<line x1="${ox - 2}" y1="${oyTop}" x2="${ox + ow + 2}" y2="${oyTop}" stroke="#1a1a1a" stroke-width="1.5"/>`;
      if (op.label) {
        openings += `<text x="${ox + ow / 2}" y="${oyBottom + 11}" text-anchor="middle" font-family="Arial" font-size="8" fill="#333">${op.label}</text>`;
      }
    }
  }

  // ── Dimensions ──
  let dims = '';
  if (params.showDimensions !== false) {
    // Overall height (right side)
    const dimX = wallLeft + wallW + 30;
    const topY = toYFromGrade(topOfWall + roofRise);
    dims += `<line x1="${dimX}" y1="${topY}" x2="${dimX}" y2="${gradeY}" stroke="#222" stroke-width="0.8"/>`;
    dims += archTick(dimX, topY, true);
    dims += archTick(dimX, gradeY, true);
    const totalH = topOfWall + roofRise;
    dims += `<text x="${dimX + 12}" y="${(topY + gradeY) / 2}" font-family="Arial" font-size="10" fill="#222" transform="rotate(90,${dimX + 12},${(topY + gradeY) / 2})" text-anchor="middle">${formatFeet(totalH)} OVERALL</text>`;

    // Floor-to-floor + top-of-plate (inner dimension chain, right side closer to wall)
    const innerDimX = wallLeft + wallW + 10;
    // Grade to top of foundation
    const yGrade = gradeY;
    const yFdnTop = toYFromGrade(foundationHeight);
    dims += `<line x1="${innerDimX}" y1="${yGrade}" x2="${innerDimX}" y2="${yFdnTop}" stroke="#222" stroke-width="0.8"/>`;
    dims += archTick(innerDimX, yGrade, true);
    dims += archTick(innerDimX, yFdnTop, true);
    dims += `<text x="${innerDimX - 4}" y="${(yGrade + yFdnTop) / 2 + 3}" text-anchor="end" font-family="Arial" font-size="8" fill="#222">${formatFeet(foundationHeight)}</text>`;
    // Each story
    let yCur = yFdnTop;
    for (let i = 0; i < params.stories.length; i++) {
      const st = params.stories[i];
      const yNext = toYFromGrade(storyFloorElevations[i] + st.height);
      dims += `<line x1="${innerDimX}" y1="${yCur}" x2="${innerDimX}" y2="${yNext}" stroke="#222" stroke-width="0.8"/>`;
      dims += archTick(innerDimX, yCur, true);
      dims += archTick(innerDimX, yNext, true);
      dims += `<text x="${innerDimX - 4}" y="${(yCur + yNext) / 2 + 3}" text-anchor="end" font-family="Arial" font-size="8" fill="#222">${formatFeet(st.height)}</text>`;
      yCur = yNext;
    }
    // Roof rise (if any)
    if (roofRise > 0) {
      const yApex = toYFromGrade(topOfWall + roofRise);
      dims += `<line x1="${innerDimX}" y1="${yCur}" x2="${innerDimX}" y2="${yApex}" stroke="#222" stroke-width="0.8"/>`;
      dims += archTick(innerDimX, yApex, true);
      dims += `<text x="${innerDimX - 4}" y="${(yCur + yApex) / 2 + 3}" text-anchor="end" font-family="Arial" font-size="8" fill="#222">${formatFeet(roofRise)}</text>`;
    }

    // Overall width (bottom)
    const widthDimY = gradeY + gradeBelow * SCALE + 14;
    dims += `<line x1="${wallLeft}" y1="${widthDimY}" x2="${wallLeft + wallW}" y2="${widthDimY}" stroke="#222" stroke-width="0.8"/>`;
    dims += archTick(wallLeft, widthDimY);
    dims += archTick(wallLeft + wallW, widthDimY);
    dims += `<text x="${wallLeft + wallW / 2}" y="${widthDimY - 4}" text-anchor="middle" font-family="Arial" font-size="10" fill="#222">${formatFeet(params.width)}</text>`;
  }

  // ── Level labels (FF, TOP, TOP OF WALL, GRADE) ──
  let levels = '';
  if (params.showLabels !== false) {
    const labelX = wallLeft - 14;
    // Grade
    levels += `<text x="${labelX}" y="${gradeY + 3}" text-anchor="end" font-family="Arial" font-size="9" fill="#222" font-style="italic">GRADE</text>`;
    levels += `<circle cx="${labelX + 4}" cy="${gradeY}" r="2" fill="#222"/>`;
    // Story floors
    for (let i = 0; i < storyFloorElevations.length; i++) {
      const y = toYFromGrade(storyFloorElevations[i]);
      const lbl = params.stories[i].label ?? `FF ${i + 1}`;
      levels += `<text x="${labelX}" y="${y + 3}" text-anchor="end" font-family="Arial" font-size="9" fill="#222" font-style="italic">${lbl}</text>`;
      levels += `<circle cx="${labelX + 4}" cy="${y}" r="2" fill="#222"/>`;
    }
    // Top of wall
    const yTop = toYFromGrade(topOfWall);
    levels += `<text x="${labelX}" y="${yTop + 3}" text-anchor="end" font-family="Arial" font-size="9" fill="#222" font-style="italic">T.O. WALL</text>`;
    levels += `<circle cx="${labelX + 4}" cy="${yTop}" r="2" fill="#222"/>`;
    // Ridge
    if (roofRise > 0) {
      const yR = toYFromGrade(topOfWall + roofRise);
      levels += `<text x="${labelX}" y="${yR + 3}" text-anchor="end" font-family="Arial" font-size="9" fill="#222" font-style="italic">RIDGE</text>`;
      levels += `<circle cx="${labelX + 4}" cy="${yR}" r="2" fill="#222"/>`;
    }
  }

  // ── Title block (bottom of sheet) ──
  const tbY = svgH - MARGIN_BOTTOM + 20;
  const tbH = 75;
  const tbX = 10;
  const tbW = svgW - 20;
  const titleBlock = `<g>
    <rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="white" stroke="#1a1a1a" stroke-width="1.5"/>
    <line x1="${tbX}" y1="${tbY + 25}" x2="${tbX + tbW}" y2="${tbY + 25}" stroke="#1a1a1a" stroke-width="0.8"/>
    <line x1="${tbX + tbW * 0.55}" y1="${tbY}" x2="${tbX + tbW * 0.55}" y2="${tbY + tbH}" stroke="#1a1a1a" stroke-width="0.8"/>
    <text x="${tbX + 10}" y="${tbY + 18}" font-family="Arial" font-size="14" font-weight="700" fill="#111">${params.title.toUpperCase()}</text>
    <text x="${tbX + 10}" y="${tbY + 42}" font-family="Arial" font-size="9" fill="#555">PROJECT</text>
    <text x="${tbX + 70}" y="${tbY + 42}" font-family="Arial" font-size="10" font-weight="500" fill="#111">${params.projectName ?? 'TSA CAD ARCHITECTURE'}</text>
    <text x="${tbX + 10}" y="${tbY + 58}" font-family="Arial" font-size="9" fill="#555">DRAWN BY</text>
    <text x="${tbX + 70}" y="${tbY + 58}" font-family="Arial" font-size="10" fill="#111">${params.drawnBy ?? '—'}</text>
    <text x="${tbX + 10}" y="${tbY + 70}" font-family="Arial" font-size="9" fill="#555">DATE</text>
    <text x="${tbX + 70}" y="${tbY + 70}" font-family="Arial" font-size="10" fill="#111">${params.date ?? new Date().toISOString().slice(0, 10)}</text>
    <text x="${tbX + tbW * 0.55 + 10}" y="${tbY + 42}" font-family="Arial" font-size="9" fill="#555">SCALE</text>
    <text x="${tbX + tbW * 0.55 + 70}" y="${tbY + 42}" font-family="Arial" font-size="10" font-weight="500" fill="#111">${scale}</text>
    <text x="${tbX + tbW * 0.55 + 10}" y="${tbY + 58}" font-family="Arial" font-size="9" fill="#555">FACADE</text>
    <text x="${tbX + tbW * 0.55 + 70}" y="${tbY + 58}" font-family="Arial" font-size="10" fill="#111">${params.facade.toUpperCase()}</text>
    <text x="${tbX + tbW * 0.55 + 10}" y="${tbY + 70}" font-family="Arial" font-size="9" fill="#555">SHEET</text>
    <text x="${tbX + tbW * 0.55 + 70}" y="${tbY + 70}" font-family="Arial" font-size="10" font-weight="700" fill="#111">${params.sheetNumber ?? 'A-201'}</text>
  </g>`;

  // ── Graphic scale bar ──
  const sbY = tbY - 20;
  const sbX = tbX;
  const sbSegments = 4;
  const sbSegLen = 10 * SCALE; // 10 ft segment
  let scaleBar = `<g>
    <text x="${sbX}" y="${sbY - 4}" font-family="Arial" font-size="8" fill="#333">0</text>`;
  for (let i = 0; i < sbSegments; i++) {
    const sx = sbX + i * sbSegLen;
    scaleBar += `<rect x="${sx}" y="${sbY}" width="${sbSegLen}" height="6" fill="${i % 2 === 0 ? '#111' : 'white'}" stroke="#111" stroke-width="0.6"/>`;
    scaleBar += `<text x="${sx + sbSegLen}" y="${sbY - 4}" font-family="Arial" font-size="8" fill="#333">${(i + 1) * 10}</text>`;
  }
  scaleBar += `<text x="${sbX + sbSegments * sbSegLen + 6}" y="${sbY + 4}" font-family="Arial" font-size="8" fill="#333">FEET</text></g>`;

  // ── Defs ──
  const defs = `<defs>
    ${sidingPattern(siding, 'siding')}
    ${gradeHatch()}
    <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#555"/>
    </marker>
  </defs>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
  ${defs}
  ${bg}
  ${sky}
  ${belowGrade}
  ${footing}
  ${foundation}
  ${wallBody}
  ${floorLines}
  ${roofShapes}
  ${openings}
  ${gradeLine}
  ${dims}
  ${levels}
  ${scaleBar}
  ${titleBlock}
</svg>`;
}
