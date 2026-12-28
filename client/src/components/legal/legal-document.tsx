import { legalReviewed, type LegalBlock, type LegalDoc } from "@/content/legal";
import { cn } from "@/lib/utils";

const prose = "text-sm leading-7 text-ink-strong";

function Block({ block }: { block: LegalBlock }) {
  if (block.type === "p") {
    return <p className={prose}>{block.text}</p>;
  }
  if (block.type === "ul") {
    return (
      <ul className={cn(prose, "list-disc space-y-2 pl-5 marker:text-brand")}>
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return (
    <div className="overflow-x-auto rounded-card border border-line">
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm leading-6">
        <thead className="bg-section text-heading">
          <tr>
            {block.head.map((cell) => (
              <th key={cell} scope="col" className="px-4 py-3 font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-ink-strong">
          {block.rows.map((row) => (
            <tr key={row[0]} className="border-t border-line align-top">
              {row.map((cell, index) =>
                index === 0 ? (
                  <th key={cell} scope="row" className="px-4 py-3 font-medium text-heading">
                    {cell}
                  </th>
                ) : (
                  <td key={cell} className="px-4 py-3">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Renders one legal document from `src/content/legal`. The text lives in data files so a lawyer's
 * edits never touch layout code. Visual polish (spacing, a sticky contents column on wide screens)
 * is the frontend developer's to design; the structure, headings and anchors here are final.
 */
export function LegalDocument({ doc }: { doc: LegalDoc }) {
  const updated = new Date(doc.updated).toLocaleDateString("en-NG", {
    dateStyle: "long",
    timeZone: "UTC",
  });

  return (
    <article className="mx-auto w-full max-w-[860px] px-4 py-10 sm:px-6 sm:py-16">
      <header className="mb-8 space-y-3">
        <h1 className="text-3xl font-semibold leading-tight text-heading sm:text-4xl">{doc.title}</h1>
        <p className="text-sm leading-6 text-ink-muted">{doc.summary}</p>
        <p className="text-xs text-ink-faint">Last updated {updated}</p>
        {!legalReviewed ? (
          <p
            role="note"
            className="rounded-control border border-warning/40 bg-warning/10 px-4 py-3 text-xs leading-5 text-heading"
          >
            Draft. This text has not yet been reviewed by a lawyer and will change before launch.
          </p>
        ) : null}
      </header>

      <nav aria-label={`${doc.title} contents`} className="mb-10 rounded-card border border-line bg-surface px-5 py-4">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-eyebrow">Contents</h2>
        <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {doc.sections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`} className="text-brand hover:underline">
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="space-y-10">
        {doc.sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-24 space-y-3">
            <h2 id={`${section.id}-title`} className="text-lg font-semibold text-heading">
              {section.title}
            </h2>
            {section.blocks.map((block, index) => (
              <Block key={`${section.id}-${index}`} block={block} />
            ))}
          </section>
        ))}
      </div>
    </article>
  );
}
