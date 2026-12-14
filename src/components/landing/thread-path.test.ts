import { describe, expect, it } from "vitest";

import { createThread, type Point } from "@/components/landing/thread-path";

const punkter: Point[] = [
  [0, 0],
  [100, 100],
  [0, 200],
];

describe("createThread", () => {
  it("går genom alla punkter i ordning", () => {
    const { d } = createThread(punkter);

    expect(d).toMatch(/^M0\.0 0\.0C.* 100\.0 100\.0C.* 0\.0 200\.0$/);
  });

  it("är oritad ovanför starten och färdig vid slutet", () => {
    const { progressAt } = createThread(punkter);

    expect(progressAt(-1)).toBe(0);
    expect(progressAt(100)).toBeCloseTo(0.5, 1);
    expect(progressAt(200)).toBe(1);
  });

  it("buktar inte utanför gränserna", () => {
    const { d } = createThread(
      [
        [0, 0],
        [100, 20],
        [100, 200],
      ],
      [0, 100],
    );
    const xs = (d.match(/-?[\d.]+ -?[\d.]+/g) ?? []).map((pair) =>
      Number(pair.split(" ")[0]),
    );

    expect(Math.max(...xs)).toBeLessThanOrEqual(100);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
  });

  it("ritar en bit som går uppåt tillsammans med biten före", () => {
    const { progressAt } = createThread([
      [0, 0],
      [50, 100],
      [100, 20],
      [150, 200],
    ]);

    expect(progressAt(110)).toBeGreaterThan(0.6);
  });
});
