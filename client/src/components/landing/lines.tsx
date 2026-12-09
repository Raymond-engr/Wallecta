/**
 * Text that Figma breaks by hand (How it works steps, testimonial quotes). The breaks only fit
 * at the full 1440px layout; below that the text wraps naturally.
 */
export function Lines({ lines }: { lines: readonly string[] }) {
  return lines.map((line, index) => (
    <span key={line}>
      {index > 0 && <br className="max-[1439px]:hidden" />}
      {index > 0 && " "}
      {line}
    </span>
  ));
}
