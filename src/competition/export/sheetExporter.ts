// sheetExporter.ts — Sheet export utilities for Competition Mode.
//
// exportSheetAsSVG: downloads a single sheet as a named .svg file.
// exportAllSheetsAsPDF: opens a print-to-PDF window with all sheets
//   laid out at true ARCH-D size (36"×24"). Uses the browser print dialog
//   (fully offline — no pdf-lib bundle needed).

export interface TitleBlockData {
  projectName?: string;
  studentId?: string;
  sheet?: string;
  scale?: string;
  date?: string;
  drawnBy?: string;
}

export interface RenderedSheet {
  sheet: string;
  title: string;
  kind: string;
  svg: string;
}

function safeFilename(s: string): string {
  return s.replace(/[^a-z0-9_-]+/gi, '_').slice(0, 60) || 'sheet';
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Download a single sheet SVG as a .svg file.
 *
 * @param sheetSvg  Raw SVG string.
 * @param titleBlock Title block metadata (used to name the file).
 * @param sheetId   Sheet identifier, e.g. "A-103".
 */
export function exportSheetAsSVG(
  sheetSvg: string,
  titleBlock: TitleBlockData,
  sheetId: string,
): void {
  const name =
    safeFilename(sheetId || titleBlock.sheet || 'sheet') +
    '_' +
    safeFilename(titleBlock.projectName || 'cadam');
  const blob = new Blob([sheetSvg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name + '.svg';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Bundle all sheets into a print-to-PDF window at true ARCH-D size
 * (36"×24" per page). The user selects "Save as PDF" in the system
 * print dialog. Fully offline — no external library required.
 *
 * @param sheets     Array of rendered sheets with SVG content.
 * @param projectName Optional project name for the window title.
 */
export async function exportAllSheetsAsPDF(
  sheets: RenderedSheet[],
  projectName = 'CADAM Drawing Set',
): Promise<void> {
  const w = window.open('', '_blank', 'width=1024,height=768');
  if (!w) {
    alert('Popup blocked — allow popups for this site to export PDF.');
    return;
  }

  const style = `
    @page { size: 36in 24in; margin: 0; }
    html, body { margin: 0; padding: 0; background: #fff; }
    .page {
      width: 36in; height: 24in;
      page-break-after: always;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fff;
      overflow: hidden;
    }
    .page:last-child { page-break-after: auto; }
    .page svg, .page > div { width: 100%; height: 100%; display: block; }
    .hint {
      position: fixed; top: 8px; right: 8px;
      background: #111; color: #fff;
      padding: 6px 10px; font-size: 12px; border-radius: 4px;
      z-index: 9999; font-family: monospace;
    }
    @media print { .hint { display: none; } }
  `;

  const body = sheets
    .map(
      (r) =>
        `<section class="page" data-sheet="${escapeHtml(r.sheet)}" data-title="${escapeHtml(r.title)}">${r.svg}</section>`,
    )
    .join('\n');

  w.document.open();
  w.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(projectName)}</title>
  <style>${style}</style>
</head>
<body>
  <div class="hint">File → Print → "Save as PDF"&nbsp;&nbsp;|&nbsp;&nbsp;${sheets.length} sheet${sheets.length !== 1 ? 's' : ''}</div>
  ${body}
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 350));</script>
</body>
</html>`);
  w.document.close();
}
