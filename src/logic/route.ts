// The drawing maths for metro lines. No colours here, only positions.

export type Point = { x: number; y: number };

const join = (points: Point[]) => points.map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');

// A line that runs down through the points, and slants when the next one is to the side.
export function pathDown(points: Point[]): string {
  const corners: Point[] = [];
  points.forEach((point, i) => {
    const before = points[i - 1];
    if (before && before.x !== point.x) {
      const middle = (before.y + point.y) / 2;
      const half = Math.min(Math.abs(point.x - before.x), (point.y - before.y) * 0.6) / 2;
      corners.push({ x: before.x, y: middle - half }, { x: point.x, y: middle + half });
    }
    corners.push(point);
  });
  return join(corners);
}

// The same, running across. Used for small pictures of a line.
export function pathAcross(points: Point[]): string {
  const turned = pathDown(points.map(({ x, y }) => ({ x: y, y: x })));
  return turned.replace(/([ML])([\d.-]+) ([\d.-]+)/g, '$1$3 $2');
}

// Where a big stop sits on the map of one goal: two on one side, two on the other.
export const sideOf = (i: number) => (i % 4 < 2 ? 0 : 1);

// ---- The map of all goals: lines cross in pairs, like a real metro map ----

const LANE = 52;
export const mapHeight = (lines: number) => lines * LANE;

export function lane(i: number, lines: number, left: number, right: number) {
  const partner = i % 2 === 0 ? i + 1 : i - 1;
  const crosses = partner < lines;
  const middle = left + (right - left) * (Math.floor(i / 2) % 2 === 0 ? 0.38 : 0.6);
  const [from, to] = [middle - LANE / 2, middle + LANE / 2];
  const startY = (i + 0.5) * LANE;
  const endY = crosses ? (partner + 0.5) * LANE : startY;

  const yAt = (x: number) =>
    x <= from ? startY : x >= to ? endY : startY + ((x - from) / (to - from)) * (endY - startY);

  return {
    startY,
    // The piece of the line between two places.
    path(a: number, b: number) {
      const corners = crosses ? [from, to].filter((x) => x > a && x < b) : [];
      return join([a, ...corners, b].map((x) => ({ x, y: yAt(x) })));
    },
    // Big stops, spread along the line. None sits on the crossing itself.
    stops(count: number): Point[] {
      return Array.from({ length: count }, (_, k) => {
        let x = left + ((right - left) * (k + 1)) / count;
        if (crosses && x > from - 8 && x < to + 8) x = x < middle ? from - 8 : to + 8;
        return { x, y: yAt(x) };
      });
    },
  };
}
