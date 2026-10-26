export interface PdfLine { page: number; text: string }
export interface PdfText { lines: PdfLine[]; pages: number }

/**
 * Extracts selectable text in the browser with pdf.js. Text items are grouped
 * into visual lines by their y position; wide horizontal gaps become tabs so
 * table-style layouts keep their columns. Scanned (image-only) PDFs have no
 * text layer and yield no lines.
 */
export async function extractPdfText(file: File, onProgress?: (page: number, total: number) => void): Promise<PdfText> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data });
  const doc = await task.promise;
  const pages = doc.numPages;
  const lines: PdfLine[] = [];

  for (let p = 1; p <= doc.numPages; p++) {
    onProgress?.(p, doc.numPages);
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    type Piece = { x: number; y: number; w: number; s: string };
    const pieces: Piece[] = [];
    for (const it of content.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      pieces.push({ x: it.transform[4], y: it.transform[5], w: it.width, s: it.str });
    }
    pieces.sort((a, b) => b.y - a.y || a.x - b.x);

    const rows: Piece[][] = [];
    for (const piece of pieces) {
      const row = rows[rows.length - 1];
      if (row && Math.abs(row[0].y - piece.y) <= 3) row.push(piece);
      else rows.push([piece]);
    }
    for (const row of rows) {
      row.sort((a, b) => a.x - b.x);
      let text = "";
      let prevEnd = 0;
      row.forEach((piece, i) => {
        if (i > 0) {
          const gap = piece.x - prevEnd;
          text += gap > 14 ? "\t" : gap > 1 && !text.endsWith(" ") && !piece.s.startsWith(" ") ? " " : "";
        }
        text += piece.s;
        prevEnd = piece.x + piece.w;
      });
      const clean = text.replace(/[ ]{2,}/g, " ").trim();
      if (clean) lines.push({ page: p, text: clean });
    }
    page.cleanup();
  }
  await task.destroy();
  return { lines, pages };
}
