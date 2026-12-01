import { describe, expect, it } from "vitest";
import { apply, compose, rotate, scale, translate } from "./affine";

describe("affine", () => {
  it("compose は右側から順に適用する", () => {
    const m = compose(translate(10, 0), scale(2));
    expect(apply(m, { x: 1, y: 1 })).toEqual({ x: 12, y: 2 });
  });

  it("rotate(90) は、y が下向きの座標で時計回りに回す", () => {
    const p = apply(rotate(90), { x: 1, y: 0 });
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(1);
  });
});
