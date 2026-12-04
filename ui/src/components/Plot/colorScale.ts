import { type default as UPlot } from 'uplot';

// Viridis stops, low to high
export const STOPS = ['#440154', '#3b528b', '#21918c', '#5ec962', '#fde725'];

const RGB = STOPS.map((hex) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)),
);

/** [r, g, b] for t in [0, 1]. */
export function rgbAt(t: number): number[] {
  const pos = Math.min(Math.max(t, 0), 1) * (RGB.length - 1);
  const i = Math.min(Math.floor(pos), RGB.length - 2);
  const f = pos - i;
  return RGB[i].map((c, k) => Math.round(c + (RGB[i + 1][k] - c) * f));
}

/** CSS colour for t in [0, 1]. */
export function colorAt(t: number): string {
  const [r, g, b] = rgbAt(t);
  return `rgb(${r},${g},${b})`;
}

/** [min, max] of the finite values, [Infinity, -Infinity] if none. */
export function extent(values: number[]): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (Number.isFinite(v)) {
      min = Math.min(min, v);
      max = Math.max(max, v);
    }
  }
  return [min, max];
}

/** uPlot `paths` drawing each point coloured by its z value (from getZ). */
export function colorPointsPaths(
  getZ: () => number[] | null | undefined,
  radius = 3,
): UPlot.Series.PathBuilder {
  return (u, seriesIdx, idx0, idx1) => {
    const z = getZ() ?? [];
    const [zMin, zMax] = extent(z);
    const [xs] = u.data;
    const ys = u.data[seriesIdx];
    const { scale = 'y' } = u.series[seriesIdx];
    const { ctx, bbox } = u;
    const r = radius * devicePixelRatio;

    ctx.save();
    ctx.beginPath();
    ctx.rect(bbox.left, bbox.top, bbox.width, bbox.height);
    ctx.clip();

    for (let i = idx0; i <= idx1; i++) {
      const y = ys[i];
      if (
        typeof y === 'number' &&
        Number.isFinite(y) &&
        Number.isFinite(z[i])
      ) {
        ctx.fillStyle = colorAt(
          zMax > zMin ? (z[i] - zMin) / (zMax - zMin) : 0.5,
        );
        ctx.beginPath();
        ctx.arc(
          u.valToPos(xs[i], 'x', true),
          u.valToPos(y, scale, true),
          r,
          0,
          2 * Math.PI,
        );
        ctx.fill();
      }
    }

    ctx.restore();
    return null;
  };
}
