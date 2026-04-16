// Export pipeline for Competition Mode.
//
// The TSA CAD Architecture rubric expects a multi-page submission. To
// remain strictly offline and avoid the `pdf-lib` bundle, this module
// generates a single multi-page printable HTML document and uses the
// browser's own print-to-PDF pathway. That is completely offline — the
// browser handles PDF encoding locally.
//
// Also provides:
//   - SVG bundle download (one SVG per sheet, as a single .svg file for
//     each, triggered via anchor)
//   - JSON checkpoint download (whole CompetitionDocument)
//
// No external dependencies.

import type { CompetitionDocument, Sheet } from '../model/document';

export interface RenderedSheet {
  sheet: string;
  title: string;
  svg: string;
}

function safeFilename(s: string): string {
  return s.replace(/[^a-z0-9_-]+/gi, '_').slice(0, 60) || 'sheet';
}

export function downloadSvg(svg: string, name: string) {
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeFilename(name) + '.svg';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadDocumentJson(doc: CompetitionDocument) {
  const json = JSON.stringify(doc, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download =
    safeFilename(doc.meta.projectName || 'cadam_project') + '.cadam.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Opens a new window with all sheets laid out as @page-sized pages and
// triggers the browser's print-to-PDF. User selects "Save as PDF" in the
// system print dialog. Fully offline.
export function printAllSheets(
  doc: CompetitionDocument,
  rendered: RenderedSheet[],
) {
  const w = window.open('', '_blank', 'width=1024,height=768');
  if (!w) {
    alert('Popup blocked — allow popups to export PDF.');
    return;
  }
  const sheetStyle = `
    @page { size: ${36}in ${24}in; margin: 0; }
    html,body { margin:0; padding:0; background:#fff; font-family: 'Courier New', monospace; }
    .page { width: 36in; height: 24in; page-break-after: always; display:flex; align-items:center; justify-content:center; background:#fff; }
    .page:last-child { page-break-after: auto; }
    svg { width: 100%; height: 100%; display:block; }
    .hint { position: fixed; top: 8px; right: 8px; background: #111; color:#fff; padding: 6px 10px; font-size: 11px; border-radius: 4px; z-index:9999; }
    @media print { .hint { display: none; } }
  `;
  const body = rendered
    .map(
      (r) => `<section class="page" data-sheet="${r.sheet}">${r.svg}</section>`,
    )
    .join('\n');

  w.document.open();
  w.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(doc.meta.projectName || 'CADAM Drawings')} — ${doc.meta.studentId || ''}</title>
  <style>${sheetStyle}</style>
</head>
<body>
  <div class="hint">Use File &rarr; Print &rarr; "Save as PDF"</div>
  ${body}
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 250));</script>
</body>
</html>`);
  w.document.close();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Sheet-number utility for resolving the sheet ID on a rendered object.
export function sheetNumberOf(s: Sheet): string {
  return s.sheet;
}
