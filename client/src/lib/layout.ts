/**
 * Convert a Figma pixel value to a container-query width unit, given the
 * width of the design it was measured against. The nearest ancestor with
 * `@container` is the reference, so artwork scales with its container.
 */
export const cqw = (px: number, designWidth: number) =>
  `${((px / designWidth) * 100).toFixed(3)}cqw`;
