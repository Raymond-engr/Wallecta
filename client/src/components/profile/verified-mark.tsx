import { Check } from "lucide-react";

/** Figma "Ellipse 95" (#14AE5C, 16px) with the white tick-02 on top. */
export function VerifiedMark() {
  return (
    <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full bg-success text-white">
      <Check className="size-3" strokeWidth={1.5} />
    </span>
  );
}
