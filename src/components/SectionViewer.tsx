import { useRef, useState } from 'react';

interface SectionEntry {
  cutLabel: string;
  title: string;
  direction: 'longitudinal' | 'transverse';
  svg: string;
}

interface SectionViewerProps {
  sections: SectionEntry[];
  projectTitle?: string;
}

export function SectionViewer({ sections, projectTitle }: SectionViewerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [viewMode, setViewMode] = useState<'tabs' | 'stack'>('tabs');
  const containerRef = useRef<HTMLDivElement>(null);

  const active = sections[activeIndex] ?? sections[0];

  const downloadSVG = (s: SectionEntry) => {
    const blob = new Blob([s.svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `section-${s.cutLabel.replace(/\s+/g, '')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!active) return null;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">📐 Sections</span>
          {projectTitle && (
            <span className="text-xs text-muted-foreground">
              {projectTitle}
            </span>
          )}
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">
            {sections.length} cut
            {sections.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded border">
            <button
              onClick={() => setViewMode('tabs')}
              className={`px-2 py-1 text-xs ${viewMode === 'tabs' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
            >
              Tabs
            </button>
            <button
              onClick={() => setViewMode('stack')}
              className={`px-2 py-1 text-xs ${viewMode === 'stack' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
            >
              Stack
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
        </div>
      </div>

      {viewMode === 'tabs' && (
        <div className="flex border-b bg-muted/10">
          {sections.map((s, i) => (
            <button
              key={s.cutLabel + i}
              onClick={() => setActiveIndex(i)}
              className={`flex-1 border-b-2 px-3 py-1.5 text-xs font-medium transition-colors ${
                i === activeIndex
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:bg-muted/30'
              }`}
            >
              {s.title}{' '}
              <span className="ml-1 text-[10px] text-muted-foreground">
                ({s.cutLabel})
              </span>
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
        <div className="flex-1 space-y-3 overflow-auto bg-muted/20 p-3">
          {sections.map((s, i) => (
            <div key={s.cutLabel + i} className="rounded border bg-white">
              <div className="flex items-center justify-between border-b bg-muted/20 px-3 py-1.5">
                <span className="text-xs font-medium">
                  {s.title}{' '}
                  <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                    ({s.cutLabel} · {s.direction})
                  </span>
                </span>
                <button
                  onClick={() => downloadSVG(s)}
                  className="text-[10px] text-primary hover:underline"
                >
                  Export
                </button>
              </div>
              <div className="flex items-center justify-center overflow-hidden p-3">
                <div dangerouslySetInnerHTML={{ __html: s.svg }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
