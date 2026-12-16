// A very small PDF writer: A4 pages, the two standard Helvetica fonts, text, rectangles and lines.
// It exists so receipts need no new dependency. Text is limited to what the standard fonts can show
// (Latin-1): anything else becomes "?", and the naira sign is written as "NGN" by the callers.

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;

export type Rgb = readonly [number, number, number];

// Helvetica glyph widths for 32 to 126, in 1/1000 em (the standard AFM values).
const WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278,
  278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584,
  584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556,
  833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278,
  278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222,
  500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500,
  500, 334, 260, 334, 584,
];
const BOLD_FACTOR = 1.05; // Helvetica-Bold is a little wider; this is for wrapping, not typesetting.

const REPLACEMENTS: Record<string, string> = {
  '\u2018': "'",
  '\u2019': "'",
  '\u201c': '"',
  '\u201d': '"',
  '\u2013': '-',
  '\u2014': '-',
  '\u2026': '...',
  '\u20a6': 'NGN ',
};

/** Latin-1 only, no control characters. The 0x80 to 0x9F range differs between Latin-1 and WinAnsi, so it is dropped. */
export function sanitize(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 63;
    if (REPLACEMENTS[ch] !== undefined) out += REPLACEMENTS[ch];
    else if (code < 32 || code === 127) out += ' ';
    else if (code > 255 || (code >= 128 && code <= 159)) out += '?';
    else out += ch;
  }
  return out;
}

export function textWidth(text: string, size: number, bold = false): number {
  let units = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 63;
    units += code >= 32 && code <= 126 ? (WIDTHS[code - 32] ?? 556) : 556;
  }
  return (units / 1000) * size * (bold ? BOLD_FACTOR : 1);
}

/** Breaks text into lines no wider than `maxWidth`. A word wider than a line is split by characters. */
export function wrapText(
  text: string,
  size: number,
  maxWidth: number,
  bold = false
): string[] {
  const lines: string[] = [];
  let line = '';
  const push = () => {
    if (line) lines.push(line);
    line = '';
  };
  for (const word of sanitize(text).split(/\s+/).filter(Boolean)) {
    let rest = word;
    while (textWidth(rest, size, bold) > maxWidth) {
      push();
      let cut = rest.length;
      while (cut > 1 && textWidth(rest.slice(0, cut), size, bold) > maxWidth)
        cut -= 1;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    const candidate = line ? `${line} ${rest}` : rest;
    if (textWidth(candidate, size, bold) <= maxWidth) line = candidate;
    else {
      push();
      line = rest;
    }
  }
  push();
  return lines.length > 0 ? lines : [''];
}

const escapePdf = (text: string) =>
  sanitize(text)
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)');
const color = ([r, g, b]: Rgb) =>
  [r, g, b].map((v) => (v / 255).toFixed(3)).join(' ');

export class PdfDocument {
  readonly width = PAGE_WIDTH;
  readonly height = PAGE_HEIGHT;
  private readonly pages: string[][] = [];

  constructor(private readonly title: string) {
    this.addPage();
  }

  get pageCount(): number {
    return this.pages.length;
  }

  addPage(): void {
    this.pages.push([]);
  }

  private ops(): string[] {
    return this.pages[this.pages.length - 1] as string[];
  }

  /** `y` counts down from the top of the page. */
  text(
    x: number,
    y: number,
    text: string,
    opts: { size?: number; bold?: boolean; color?: Rgb; page?: number } = {}
  ): void {
    const { size = 11, bold = false, color: rgb = [31, 41, 51] } = opts;
    const target = opts.page === undefined ? this.ops() : this.pages[opts.page];
    target?.push(
      `BT /${bold ? 'F2' : 'F1'} ${size} Tf ${color(rgb)} rg ${x.toFixed(2)} ${(PAGE_HEIGHT - y).toFixed(2)} Td (${escapePdf(text)}) Tj ET`
    );
  }

  rect(x: number, y: number, w: number, h: number, rgb: Rgb): void {
    this.ops().push(
      `${color(rgb)} rg ${x.toFixed(2)} ${(PAGE_HEIGHT - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`
    );
  }

  line(x1: number, y: number, x2: number, rgb: Rgb): void {
    this.ops().push(
      `${color(rgb)} RG 0.6 w ${x1.toFixed(2)} ${(PAGE_HEIGHT - y).toFixed(2)} m ${x2.toFixed(2)} ${(PAGE_HEIGHT - y).toFixed(2)} l S`
    );
  }

  /** Serialises with a correct cross-reference table. */
  toBuffer(): Buffer {
    const objects: string[] = [];
    const pageIds = this.pages.map((_, i) => 5 + i * 2);
    objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${this.pages.length} >>`;
    objects[3] =
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objects[4] =
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    this.pages.forEach((ops, i) => {
      const pageId = 5 + i * 2;
      const stream = ops.join('\n');
      objects[pageId] =
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageId + 1} 0 R >>`;
      objects[pageId + 1] =
        `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`;
    });
    const infoId = objects.length;
    objects[infoId] =
      `<< /Title (${escapePdf(this.title)}) /Producer (Wallecta) >>`;

    const chunks: Buffer[] = [Buffer.from('%PDF-1.4\n', 'latin1')];
    const offsets: number[] = [];
    let position = chunks[0]?.length ?? 0;
    for (let id = 1; id < objects.length; id += 1) {
      offsets[id] = position;
      const chunk = Buffer.from(
        `${id} 0 obj\n${objects[id]}\nendobj\n`,
        'latin1'
      );
      chunks.push(chunk);
      position += chunk.length;
    }
    const xref =
      `xref\n0 ${objects.length}\n0000000000 65535 f \n` +
      offsets
        .slice(1)
        .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
        .join('') +
      `trailer\n<< /Size ${objects.length} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${position}\n%%EOF\n`;
    chunks.push(Buffer.from(xref, 'latin1'));
    return Buffer.concat(chunks);
  }
}
