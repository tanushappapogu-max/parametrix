import { useRef, useState } from 'react';

interface FloorPlanViewerProps {
  svg: string;
  title?: string;
}

export function FloorPlanViewer({ svg, title }: FloorPlanViewerProps) {
  const [zoom, setZoom] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDownload = () => {
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title?.toLowerCase().replace(/\s+/g, '-') ?? 'floor-plan'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-background">
      <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">🏠 Floor Plan</span>
          {title && (
            <span className="text-xs text-muted-foreground">{title}</span>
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
            onClick={handleDownload}
            className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground hover:bg-primary/90"
          >
            Export SVG
          </button>
        </div>
      </div>
      <div
        ref={containerRef}
        className="flex flex-1 items-center justify-center overflow-auto bg-white p-4"
      >
        <div
          style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
    </div>
  );
}
