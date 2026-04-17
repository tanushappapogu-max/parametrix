// snap.ts — Snap engine for Competition Mode drawing tools.
// Supports endpoint, midpoint, and grid snapping.

export type SnapType = 'endpoint' | 'midpoint' | 'grid';

export interface Point {
  x: number;
  y: number;
}

export interface SnapResult extends Point {
  type: SnapType;
}

/** Distance between two points. */
function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Snap a raw cursor point to the nearest candidate (endpoint/midpoint)
 * within `threshold` pixels, or fall back to grid snap.
 *
 * @param pt         Raw cursor position in SVG/canvas coordinates.
 * @param candidates Endpoint and midpoint candidates to test against.
 * @param gridSize   Grid cell size in the same coordinate units.
 * @param threshold  Max pixel distance to snap to a candidate (default 12).
 */
export function snapPoint(
  pt: Point,
  candidates: Point[],
  gridSize: number,
  threshold = 12,
): SnapResult {
  let best: SnapResult | null = null;
  let bestDist = Infinity;

  for (const c of candidates) {
    const d = dist(pt, c);
    if (d < threshold && d < bestDist) {
      bestDist = d;
      best = { x: c.x, y: c.y, type: 'endpoint' };
    }
  }

  if (best) return best;

  // Grid snap
  const gx = Math.round(pt.x / gridSize) * gridSize;
  const gy = Math.round(pt.y / gridSize) * gridSize;
  return { x: gx, y: gy, type: 'grid' };
}

/**
 * Given a list of line segments [{p1, p2}], collect all endpoints
 * and midpoints as snap candidates.
 */
export function buildCandidates(
  segments: Array<{ p1: Point; p2: Point }>,
): Point[] {
  const pts: Point[] = [];
  for (const seg of segments) {
    pts.push(seg.p1, seg.p2);
    pts.push({
      x: (seg.p1.x + seg.p2.x) / 2,
      y: (seg.p1.y + seg.p2.y) / 2,
    });
  }
  return pts;
}

/**
 * Returns an SVG `<circle>` element string representing the snap marker.
 * Green circle for endpoint/midpoint, gray for grid.
 */
export function snapMarkerSVG(snap: SnapResult, radius = 5): string {
  const color =
    snap.type === 'grid'
      ? '#888'
      : snap.type === 'midpoint'
        ? '#ff8c00'
        : '#22c55e';
  return `<circle cx="${snap.x}" cy="${snap.y}" r="${radius}" fill="none" stroke="${color}" stroke-width="1.5"/>`;
}
