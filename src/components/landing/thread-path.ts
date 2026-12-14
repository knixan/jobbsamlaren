export type Point = readonly [x: number, y: number];

/** Andel av avståndet till grannpunkten som kurvans handtag sträcker sig. */
const HANDLE = 0.36;
const STEPS_PER_SEGMENT = 24;

type Segment = [Point, Point, Point, Point];

function distance(from: Point, to: Point) {
  return Math.hypot(to[0] - from[0], to[1] - from[1]);
}

function toSegments(
  points: readonly Point[],
  [minX, maxX]: readonly [number, number],
): Segment[] {
  const directions = points.map((point, index): Point => {
    const before = points[Math.max(index - 1, 0)];
    const after = points[Math.min(index + 1, points.length - 1)];
    const length = distance(before, after) || 1;
    const x = (after[0] - before[0]) / length;
    const y = (after[1] - before[1]) / length;

    // Skulle kurvan bukta utanför gränsen får den gå rakt längs kanten här.
    const handles = [
      point[0] - x * distance(before, point) * HANDLE,
      point[0] + x * distance(point, after) * HANDLE,
    ];
    return handles.some((handle) => handle < minX || handle > maxX)
      ? [0, Math.sign(y) || 1]
      : [x, y];
  });

  return points.slice(1).map((end, index): Segment => {
    const start = points[index];
    const reach = distance(start, end) * HANDLE;
    const [startX, startY] = directions[index];
    const [endX, endY] = directions[index + 1];
    return [
      start,
      [start[0] + startX * reach, start[1] + startY * reach],
      [end[0] - endX * reach, end[1] - endY * reach],
      end,
    ];
  });
}

function pointOn([a, b, c, d]: Segment, t: number): Point {
  const u = 1 - t;
  const blend = (axis: 0 | 1) =>
    u ** 3 * a[axis] +
    3 * u ** 2 * t * b[axis] +
    3 * u * t ** 2 * c[axis] +
    t ** 3 * d[axis];
  return [blend(0), blend(1)];
}

export type Thread = {
  /** Värdet till path-elementets d-attribut. */
  d: string;
  /** Andelen av tråden (0–1) som ska vara ritad när man sett ner till y. */
  progressAt: (y: number) => number;
};

/** En mjuk kurva genom alla punkter, i ordning, som aldrig buktar utanför limits i sidled. */
export function createThread(
  points: readonly Point[],
  limits: readonly [minX: number, maxX: number] = [-Infinity, Infinity],
): Thread {
  const segments = toSegments(points, limits);
  const round = (point: Point) => point.map((n) => n.toFixed(1)).join(" ");
  const d = segments.reduce(
    (path, [, b, c, end]) => `${path}C${round(b)} ${round(c)} ${round(end)}`,
    `M${round(points[0])}`,
  );

  // Tråden går ibland uppåt. Det djupaste läget hittills avgör när en bit ritas.
  let previous = points[0];
  let length = 0;
  let deepest = previous[1];
  const samples = [{ length, deepest }];
  for (const segment of segments) {
    for (let step = 1; step <= STEPS_PER_SEGMENT; step++) {
      const point = pointOn(segment, step / STEPS_PER_SEGMENT);
      length += distance(previous, point);
      deepest = Math.max(deepest, point[1]);
      samples.push({ length, deepest });
      previous = point;
    }
  }

  return {
    d,
    progressAt(y) {
      const reached = samples.findLast((sample) => sample.deepest <= y);
      return reached && length > 0 ? reached.length / length : 0;
    },
  };
}
