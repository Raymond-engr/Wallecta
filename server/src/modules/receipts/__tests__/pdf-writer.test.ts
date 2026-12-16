import { describe, expect, it } from 'vitest';
import { PdfDocument, sanitize, textWidth, wrapText } from '../pdf-writer';
import { formatLagos, formatNgn } from '../receipts.format';

describe('sanitize', () => {
  it('keeps Latin-1, swaps typographic marks, and replaces what the fonts cannot show', () => {
    expect(sanitize('Café déjà vu')).toBe('Café déjà vu');
    expect(sanitize('“quoted” – dash … dots ’')).toBe(
      '"quoted" - dash ... dots \''
    );
    expect(sanitize('\u20a65,000')).toBe('NGN 5,000');
    expect(sanitize('日本 🙂')).toBe('?? ?');
    expect(sanitize('a\u0000b\tc')).toBe('a b c');
  });
});

describe('wrapText', () => {
  it('wraps at word boundaries within the width', () => {
    const lines = wrapText('one two three four five six seven', 11, 90);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines)
      expect(textWidth(line, 11)).toBeLessThanOrEqual(90);
    expect(lines.join(' ')).toBe('one two three four five six seven');
  });

  it('splits a word that is wider than a line', () => {
    const lines = wrapText('X'.repeat(80), 11, 100);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines)
      expect(textWidth(line, 11)).toBeLessThanOrEqual(100);
    expect(lines.join('')).toBe('X'.repeat(80));
  });

  it('gives one empty line for empty text', () => {
    expect(wrapText('   ', 11, 100)).toEqual(['']);
  });
});

describe('PdfDocument', () => {
  const build = (pages = 1) => {
    const doc = new PdfDocument('Title (with) parens');
    doc.text(48, 100, 'Hello (world) \\ ok');
    doc.rect(0, 0, 100, 50, [47, 47, 228]);
    doc.line(10, 60, 200, [200, 200, 200]);
    for (let i = 1; i < pages; i += 1) {
      doc.addPage();
      doc.text(48, 100, `Page ${i + 1}`, { bold: true });
    }
    return doc.toBuffer();
  };

  it('writes a PDF whose cross-reference table points at every object', () => {
    const pdf = build(2);
    const text = pdf.toString('latin1');
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);

    const startxref = Number(/startxref\n(\d+)\n/.exec(text)?.[1]);
    expect(text.slice(startxref, startxref + 4)).toBe('xref');

    const entries = [...text.slice(startxref).matchAll(/(\d{10}) 00000 n /g)];
    expect(entries.length).toBeGreaterThanOrEqual(8); // catalog, pages, 2 fonts, 2 pages, 2 streams, info
    entries.forEach((entry, i) => {
      const offset = Number(entry[1]);
      expect(text.slice(offset, offset + 12)).toMatch(
        new RegExp(`^${i + 1} 0 obj`)
      );
    });
    expect(text).toContain('/Count 2');
  });

  it('declares each stream length correctly', () => {
    const text = build().toString('latin1');
    const match = /<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/.exec(
      text
    );
    expect(Number(match?.[1])).toBe(
      Buffer.byteLength(match?.[2] ?? '', 'latin1')
    );
  });

  it('escapes parentheses and backslashes in text', () => {
    const text = build().toString('latin1');
    expect(text).toContain('(Hello \\(world\\) \\\\ ok) Tj');
    expect(text).toContain('/Title (Title \\(with\\) parens)');
  });
});

describe('receipt formatting', () => {
  it('groups thousands in the money string without using a number', () => {
    expect(formatNgn('0.00')).toBe('NGN 0.00');
    expect(formatNgn('999.50')).toBe('NGN 999.50');
    expect(formatNgn('1500.00')).toBe('NGN 1,500.00');
    expect(formatNgn('1234567890.12')).toBe('NGN 1,234,567,890.12');
  });

  it('shows the time in Lagos', () => {
    expect(formatLagos(new Date('2026-12-16T13:05:00Z'))).toBe(
      '16 Dec 2026, 14:05 WAT'
    );
  });
});
