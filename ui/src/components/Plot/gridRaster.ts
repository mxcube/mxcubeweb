import {
  type DataPoints,
  type SourceDescription,
} from '../../reducers/dataPublisher';
import { extent, rgbAt } from './colorScale';

/**
 * Image of a 2D source with one pixel per grid cell, coloured by z. Only
 * new points are painted, so it stays fast for large meshes. Columns and
 * rows (x, y) are numbered from 1.
 */
export class GridRaster {
  public readonly canvas: HTMLCanvasElement;
  public min = Infinity;
  public max = -Infinity;
  private readonly values: Float32Array;
  private readonly image: ImageData;
  private consumed = 0;
  private run = -1;

  public constructor(
    public readonly columns: number,
    public readonly rows: number,
  ) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = columns;
    this.canvas.height = rows;
    this.values = new Float32Array(columns * rows);
    this.image = new ImageData(columns, rows);
  }

  /** Add the points not seen yet, starting over for a new run. */
  public update({ x, y, z }: DataPoints, run: number): void {
    if (run !== this.run || x.length < this.consumed) {
      this.reset(run);
    }
    if (!z || x.length === this.consumed) {
      return;
    }

    const cells = [];
    let rescale = false;
    for (let i = this.consumed; i < x.length; i++) {
      const column = Math.round(x[i]) - 1;
      const row = Math.round(y[i]) - 1;
      const inside =
        column >= 0 && column < this.columns && row >= 0 && row < this.rows;
      if (inside && Number.isFinite(z[i])) {
        const cell = row * this.columns + column;
        this.values[cell] = z[i];
        cells.push(cell);
        if (z[i] < this.min || z[i] > this.max) {
          this.min = Math.min(this.min, z[i]);
          this.max = Math.max(this.max, z[i]);
          rescale = true;
        }
      }
    }
    this.consumed = x.length;

    // A new min or max changes every colour
    if (rescale) {
      this.values.forEach((_, cell) => {
        this.paint(cell);
      });
    } else {
      cells.forEach((cell) => {
        this.paint(cell);
      });
    }
    this.canvas.getContext('2d')?.putImageData(this.image, 0, 0);
  }

  private reset(run: number): void {
    this.run = run;
    this.consumed = 0;
    this.min = Infinity;
    this.max = -Infinity;
    this.values.fill(Number.NaN);
    this.image.data.fill(0);
  }

  private paint(cell: number): void {
    const value = this.values[cell];
    if (Number.isNaN(value)) {
      return;
    }
    const span = this.max - this.min;
    const [r, g, b] = rgbAt(span > 0 ? (value - this.min) / span : 0.5);
    this.image.data.set([r, g, b, 255], cell * 4);
  }
}

/** Grid size of a 2D source, if its meta gives columns and rows. */
export function gridSize({
  data_dim,
  meta,
}: SourceDescription): [number, number] | null {
  const { columns, rows } = meta;
  return data_dim === 2 &&
    typeof columns === 'number' &&
    typeof rows === 'number' &&
    columns > 0 &&
    rows > 0
    ? [columns, rows]
    : null;
}

/** Grid size covering the points, at least one cell. */
export function dataGridSize({ x, y }: DataPoints): [number, number] {
  return [
    Math.max(1, Math.round(extent(x)[1])),
    Math.max(1, Math.round(extent(y)[1])),
  ];
}

const rasters = new Map<string, GridRaster>();

/** The raster of a source, shared by the plot and the sample image. */
export function gridRaster(
  id: string,
  columns: number,
  rows: number,
): GridRaster {
  let raster = rasters.get(id);
  if (raster?.columns !== columns || raster.rows !== rows) {
    raster = new GridRaster(columns, rows);
    rasters.set(id, raster);
  }
  return raster;
}
