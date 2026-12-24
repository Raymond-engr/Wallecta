import { describe, expect, it } from 'vitest';
import { renderEmail } from '../layout';

describe('renderEmail', () => {
  it('builds HTML and a plain-text copy with the code and button', () => {
    const { html, text } = renderEmail({
      title: 'Verify your email',
      paragraphs: ['Use this code to finish signing up.'],
      code: '482913',
      button: { label: 'Open Wallecta', url: 'https://wallecta.com/verify' },
    });
    expect(html).toContain('482913');
    expect(html).toContain('href="https://wallecta.com/verify"');
    expect(text).toContain('482913');
    expect(text).toContain('Open Wallecta: https://wallecta.com/verify');
  });

  it('escapes everything it is given, so a hostile name stays text', () => {
    const { html } = renderEmail({
      title: '<script>alert(1)</script>',
      paragraphs: ['Hi <img src=x onerror=alert(1)>'],
      footerNote: '"quoted" & more',
    });
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&quot;quoted&quot; &amp; more');
  });

  it('only turns http and https addresses into links', () => {
    for (const url of [
      'javascript:alert(1)',
      'data:text/html,x',
      'not a url',
    ]) {
      expect(
        renderEmail({
          title: 't',
          paragraphs: [],
          button: { label: 'Go', url },
        }).html
      ).toContain('href="#"');
    }
  });
});
