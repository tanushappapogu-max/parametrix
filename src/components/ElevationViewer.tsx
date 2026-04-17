import { useRef, useState } from 'react';

interface ElevationSet {
  facade: string;
  title: string;
  svg: string;
}

interface ElevationViewerProps {
  elevations: ElevationSet[];
  projectTitle?: string;
}

const FACADE_ORDER = ['north', 'south', 'east', 'west'] as const;

export function ElevationViewer({
  elevations,
  projectTitle,
}: ElevationViewerProps) {
  // Sort into canonical N-S-E-W order if all four present, otherwise keep input order.
  const sorted = [...elevations].sort((a, b) => {
    const ai = FACADE_ORDER.indexOf(a.facade as (typeof FACADE_ORDER)[number]);
    const bi = FACADE_ORDER.indexOf(b.facade as (typeof FACADE_ORDER)[number]);
    if (ai === -1 || bi === -1) return 0;
    return ai - bi;
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [viewMode, setViewMode] = useState<'tabs' | 'grid'>('tabs');
  const containerRef = useRef<HTMLDivElement>(null);

  const active = sorted[activeIndex] ?? sorted[0];

  const downloadSVG = (elev: ElevationSet) => {
    const blob = new Blob([elev.svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${elev.title.toLowerCase().replace(/\s+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAll = () => {
    sorted.forEach((e, i) => setTimeout(() => downloadSVG(e), i * 200));
  };

  if (!active) return null;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">🏛️ Elevations</span>
          {projectTitle && (
            <span className="text-xs text-muted-foreground">
              {projectTitle}
            </span>
          )}
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
            {sorted.length} view{sorted.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded border">
            <button
              onClick={() => setViewMode('tabs')}
              className={`px-2 py-1 text-xs ${viewMode === 'tabs' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
              title="Single view with tabs"
            >
              Single
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`px-2 py-1 text-xs ${viewMode === 'grid' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
              title="2x2 grid of all elevations"
            >
              Grid
            </button>
          </div>
          {viewMode === 'tabs' && (
            <>
              <button
                onClick={() => setZoom((z) => Math.max(0.3, z - 0.1))}
                className="flex h-6 w-6 items-center justify-center rounded bg-muted text-xs hover:bg-muted/80"
              >
                −
              </button>
              <span className="w-10 text-center text-xs">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(3, z + 0.1))}
                className="flex h-6 w-6 items-center justify-center rounded bg-muted text-xs hover:bg-muted/80"
              >
                +
              </button>
              <button
                onClick={() => downloadSVG(active)}
                className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground hover:bg-primary/90"
              >
                Export SVG
              </button>
            </>
          )}
          {viewMode === 'grid' && (
            <button
              onClick={downloadAll}
              className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground hover:bg-primary/90"
            >
              Export All
            </button>
          )}
        </div>
      </div>

      {viewMode === 'tabs' && (
        <div className="flex border-b bg-muted/10">
          {sorted.map((e, i) => (
            <button
              key={e.facade + i}
              onClick={() => setActiveIndex(i)}
              className={`flex-1 border-b-2 px-3 py-1.5 text-xs font-medium transition-colors ${
                i === activeIndex
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:bg-muted/30'
              }`}
            >
              {e.title}
            </button>
          ))}
        </div>
      )}

      {viewMode === 'tabs' ? (
        <div
          ref={containerRef}
          className="flex flex-1 items-center justify-center overflow-auto bg-white p-4"
        >
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'top center',
            }}
            dangerouslySetInnerHTML={{ __html: active.svg }}
          />
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-2 gap-2 overflow-auto bg-muted/20 p-2">
          {sorted.map((e, i) => (
            <div
              key={e.facade + i}
              className="flex flex-col rounded border bg-white"
            >
              <div className="flex items-center justify-between border-b bg-muted/20 px-2 py-1">
                <span className="text-xs font-medium">{e.title}</span>
                <button
                  onClick={() => downloadSVG(e)}
                  className="text-[10px] text-primary hover:underline"
                >
                  Export
                </button>
              </div>
              <div
                className="flex flex-1 items-center justify-center overflow-hidden p-2"
                style={{ maxHeight: '45vh' }}
              >
                <div
                  className="origin-top scale-50"
                  dangerouslySetInnerHTML={{ __html: e.svg }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
