// SheetCanvas — zoomable/pannable SVG paper canvas for Competition Mode.
// Renders the active sheet's SVG centered on a white ARCH-D paper surface.
// Zoom: mouse wheel. Pan: middle-button drag or space+left-drag.

import {
  useEffect,
  useRef,
  useState,
  useCallback,
  type WheelEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';

// ARCH-D at 96 dpi: 36" × 24" → 3456 × 2304 px
const PAPER_W = 3456;
const PAPER_H = 2304;

// Border/title-block margin in paper-px
const BORDER = 48;

interface Props {
  /** Raw SVG string for the active sheet. */
  svgContent?: string;
  /** Optional overlay children rendered on top of the SVG. */
  children?: ReactNode;
}

interface Transform {
  x: number;
  y: number;
  scale: number;
}

export function SheetCanvas({ svgContent, children }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState<Transform>({
    x: 0,
    y: 0,
    scale: 1,
  });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    tx: number;
    ty: number;
  } | null>(null);
  const spaceRef = useRef(false);
  const [isPanning, setIsPanning] = useState(false);

  // Fit-to-view on mount and resize
  const fitView = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const { clientWidth: cw, clientHeight: ch } = el;
    const scaleX = (cw - 40) / PAPER_W;
    const scaleY = (ch - 40) / PAPER_H;
    const scale = Math.min(scaleX, scaleY, 1);
    const x = (cw - PAPER_W * scale) / 2;
    const y = (ch - PAPER_H * scale) / 2;
    setTransform({ x, y, scale });
  }, []);

  useEffect(() => {
    fitView();
    const obs = new ResizeObserver(fitView);
    if (containerRef.current) obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, [fitView]);

  // Wheel zoom (centered on cursor)
  const onWheel = useCallback((e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const delta = e.deltaY < 0 ? 1.1 : 1 / 1.1;
    setTransform((prev) => {
      const newScale = Math.max(0.05, Math.min(10, prev.scale * delta));
      const ratio = newScale / prev.scale;
      return {
        scale: newScale,
        x: cx - ratio * (cx - prev.x),
        y: cy - ratio * (cy - prev.y),
      };
    });
  }, []);

  // Space key for temporary pan mode
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        spaceRef.current = true;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spaceRef.current = false;
        setIsPanning(false);
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  const onMouseDown = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      // Middle button or space+left for pan
      if (e.button === 1 || (e.button === 0 && spaceRef.current)) {
        e.preventDefault();
        setIsPanning(true);
        dragRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          tx: transform.x,
          ty: transform.y,
        };
      }
    },
    [transform],
  );

  const onMouseMove = useCallback((e: MouseEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setTransform((prev) => ({
      ...prev,
      x: dragRef.current!.tx + dx,
      y: dragRef.current!.ty + dy,
    }));
  }, []);

  const onMouseUp = useCallback(() => {
    dragRef.current = null;
    setIsPanning(false);
  }, []);

  const cursor = isPanning ? 'grabbing' : spaceRef.current ? 'grab' : 'default';

  return (
    <div
      ref={containerRef}
      className="relative min-h-0 flex-1 overflow-hidden bg-adam-neutral-700"
      style={{ cursor }}
      onWheel={onWheel}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      {/* Paper surface */}
      <div
        style={{
          position: 'absolute',
          left: transform.x,
          top: transform.y,
          width: PAPER_W * transform.scale,
          height: PAPER_H * transform.scale,
          background: 'white',
          boxShadow: '0 4px 32px rgba(0,0,0,0.5)',
          pointerEvents: 'none',
        }}
      >
        {/* Sheet border */}
        <svg
          width={PAPER_W * transform.scale}
          height={PAPER_H * transform.scale}
          viewBox={`0 0 ${PAPER_W} ${PAPER_H}`}
          style={{ position: 'absolute', inset: 0 }}
        >
          {/* Outer border */}
          <rect
            x={BORDER}
            y={BORDER}
            width={PAPER_W - BORDER * 2}
            height={PAPER_H - BORDER * 2}
            fill="none"
            stroke="#111"
            strokeWidth="3"
          />
          {/* Title block area indicator */}
          <line
            x1={BORDER}
            y1={PAPER_H - BORDER - 150}
            x2={PAPER_W - BORDER}
            y2={PAPER_H - BORDER - 150}
            stroke="#ccc"
            strokeWidth="1"
            strokeDasharray="8,4"
          />
          {/* SVG content — generated locally from user data, no network */}
          {svgContent && (
            <foreignObject x={0} y={0} width={PAPER_W} height={PAPER_H}>
              <div
                dangerouslySetInnerHTML={{ __html: svgContent }}
                style={{ width: '100%', height: '100%' }}
              />
            </foreignObject>
          )}
        </svg>
      </div>

      {/* Zoom controls */}
      <div className="pointer-events-auto absolute bottom-3 right-3 flex flex-col gap-1">
        <button
          className="flex h-7 w-7 items-center justify-center rounded bg-adam-neutral-800 text-sm font-bold text-white shadow hover:bg-adam-neutral-700"
          onClick={() =>
            setTransform((prev) => ({
              ...prev,
              scale: Math.min(10, prev.scale * 1.25),
            }))
          }
          title="Zoom in"
        >
          +
        </button>
        <button
          className="flex h-7 w-7 items-center justify-center rounded bg-adam-neutral-800 text-sm font-bold text-white shadow hover:bg-adam-neutral-700"
          onClick={fitView}
          title="Fit view"
        >
          ⊡
        </button>
        <button
          className="flex h-7 w-7 items-center justify-center rounded bg-adam-neutral-800 text-sm font-bold text-white shadow hover:bg-adam-neutral-700"
          onClick={() =>
            setTransform((prev) => ({
              ...prev,
              scale: Math.max(0.05, prev.scale / 1.25),
            }))
          }
          title="Zoom out"
        >
          −
        </button>
      </div>

      {/* Scale readout */}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded bg-adam-neutral-800/80 px-2 py-0.5 text-[10px] text-muted-foreground">
        {Math.round(transform.scale * 100)}%
      </div>

      {children}
    </div>
  );
}
