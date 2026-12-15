import { emailStyles } from './styles';

export type EmailContent = {
  title: string;
  /** Short line shown in the inbox list next to the subject. */
  preheader?: string;
  paragraphs: string[];
  /** A one-time code, shown large. */
  code?: string;
  button?: { label: string; url: string };
  footerNote?: string;
};

const escapeHtml = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

/** Only http(s) links become buttons: a `javascript:` URL from a caller must never reach an email. */
function safeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : '#';
  } catch {
    return '#';
  }
}

/** Every value is escaped, so a name such as `<script>` stays text. Returns both the HTML and a plain-text copy. */
export function renderEmail(content: EmailContent): {
  html: string;
  text: string;
} {
  const paragraphs = content.paragraphs
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('\n');
  const code = content.code
    ? `<div class="code">${escapeHtml(content.code)}</div>`
    : '';
  const button = content.button
    ? `<p style="text-align:center"><a class="button" href="${escapeHtml(safeUrl(content.button.url))}">${escapeHtml(content.button.label)}</a></p>`
    : '';
  const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(content.title)}</title><style>${emailStyles}</style></head>
<body>
${content.preheader ? `<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(content.preheader)}</div>` : ''}
<div class="wrap">
<div class="header">Wallecta</div>
<div class="content">
<h2 style="margin-top:0">${escapeHtml(content.title)}</h2>
${paragraphs}
${code}
${button}
</div>
<div class="footer">${escapeHtml(content.footerNote ?? 'If you did not expect this email, you can ignore it.')}<br>&copy; ${new Date().getFullYear()} Wallecta</div>
</div>
</body></html>`;
  const text = [
    content.title,
    '',
    ...content.paragraphs,
    ...(content.code ? ['', content.code] : []),
    ...(content.button
      ? ['', `${content.button.label}: ${content.button.url}`]
      : []),
  ].join('\n');
  return { html, text };
}
