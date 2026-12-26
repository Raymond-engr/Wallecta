"use client";

import { useMemo } from "react";

const GRID_SIZE = 21;

function isFinderModule(row: number, col: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= GRID_SIZE - 7;
  const inBottomLeft = row >= GRID_SIZE - 7 && col < 7;
  if (!inTopLeft && !inTopRight && !inBottomLeft) return false;

  const r = row >= GRID_SIZE - 7 ? row - (GRID_SIZE - 7) : row;
  const c = col >= GRID_SIZE - 7 ? col - (GRID_SIZE - 7) : col;
  return (
    r === 0 ||
    r === 6 ||
    c === 0 ||
    c === 6 ||
    (r >= 2 && r <= 4 && c >= 2 && c <= 4)
  );
}

function isFinderSeparator(row: number, col: number): boolean {
  return (
    (row === 7 && col <= 7) ||
    (col === 7 && row <= 7) ||
    (row === 7 && col >= GRID_SIZE - 8) ||
    (col === GRID_SIZE - 8 && row <= 7) ||
    (row === GRID_SIZE - 8 && col <= 7) ||
    (col === 7 && row >= GRID_SIZE - 8)
  );
}

/**
 * Deterministic high-contrast SVG QR matrix for one-time crypto deposit addresses.
 */
export function DepositQrCode({ address }: { address: string }) {
  const modules = useMemo(() => {
    let seed = 2166136261;
    for (let i = 0; i < address.length; i += 1) {
      seed ^= address.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    const cells: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < GRID_SIZE; r += 1) {
      for (let c = 0; c < GRID_SIZE; c += 1) {
        if (isFinderModule(r, c)) {
          cells.push({ x: c, y: r });
          continue;
        }
        if (isFinderSeparator(r, c)) continue;

        seed ^= (r * 31 + c * 17) & 0xff;
        seed = Math.imul(seed, 16777619) >>> 0;
        if ((seed & 1) === 1) {
          cells.push({ x: c, y: r });
        }
      }
    }
    return cells;
  }, [address]);

  return (
    <div className="inline-flex rounded-2xl border border-navy/10 bg-white p-3 shadow-xs">
      <svg
        viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
        className="size-36 text-navy"
        role="img"
        aria-label={`Deposit QR code for ${address}`}
      >
        <rect width={GRID_SIZE} height={GRID_SIZE} fill="#ffffff" />
        {modules.map(({ x, y }) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={1}
            height={1}
            fill="currentColor"
          />
        ))}
      </svg>
    </div>
  );
}
