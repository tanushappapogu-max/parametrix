import { useRef, useState } from 'react';

interface DetailEntry {
  kind: string;
  title: string;
  svg: string;
}

interface DetailViewerProps {
  details: DetailEntry[];
  projectTitle?: string;
}

export function DetailViewer({ details, projectTitle }: DetailViewerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  if (details.length === 0) return null;
  const active = details[activeIndex] ?? details[0];

  const downloadSVG = (d: DetailEntry) => {
    const blob = new Blob([d.svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${d.title.toLowerCase().replace(/\s+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-background">
      <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">🔍 Details</span>
          {projectTitle && (
            <span className="text-xs text-muted-foreground">
              {projectTitle}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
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
        </div>
      </div>
      {details.length > 1 && (
        <div className="flex flex-shrink-0 gap-1 border-b bg-muted/10 px-2 py-1.5">
          {details.map((d, i) => (
            <button
              key={i}
              onClick={() => setActiveIndex(i)}
              className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                i === activeIndex
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {d.title}
            </button>
          ))}
        </div>
      )}
      <div
        ref={containerRef}
        className="flex flex-1 items-center justify-center overflow-auto bg-white p-4"
      >
        <div
          style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
          dangerouslySetInnerHTML={{ __html: active.svg }}
        />
      </div>
    </div>
  );
}
