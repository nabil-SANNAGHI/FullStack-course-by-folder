// file: examples/1.8/cjs/point.mts
// The string export name "module.exports" chooses what require() returns.
// Math.hypot(dx, dy) is the length of the line between the two points.
export function distance(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export class Point {
  readonly x: number;
  readonly y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}

export { Point as "module.exports" };
