import { describe, expect, it } from "vitest";
import { apply } from "./affine";
import { eyebrowRotation, eyeOpenness, gazeOffset, isLidLowered, lidLine, lidY, partMatrix } from "./part-geometry";
import { eyeShape } from "./shapes";

describe("partMatrix", () => {
  const box = { width: 100, height: 50 };
  const viewBox = [-10, -20, 20, 10] as const; // 中心は (0, -15)

  it("形の箱の中心を、パーツの中心に移す", () => {
    const m = partMatrix({ x: 200, y: 300 }, box, viewBox);
    expect(apply(m, { x: 0, y: -15 })).toEqual({ x: 200, y: 300 });
  });

  it("形の箱の角を、パーツの枠の角に移す", () => {
    const m = partMatrix({ x: 200, y: 300 }, box, viewBox);
    expect(apply(m, { x: 10, y: -10 })).toEqual({ x: 250, y: 325 });
  });

  it("mirror で左右を反転する", () => {
    const m = partMatrix({ x: 200, y: 300 }, box, viewBox, true);
    expect(apply(m, { x: 10, y: -15 }).x).toBeCloseTo(150);
  });

  it("眉：+ の角度で、右の眉は外側（右端）が上がり、左の眉も外側（左端）が上がる", () => {
    const right = partMatrix({ x: 0, y: 0 }, box, viewBox, false, eyebrowRotation(30, false));
    const left = partMatrix({ x: 0, y: 0 }, box, viewBox, true, eyebrowRotation(30, true));
    // 形の座標で右端（外側）の点
    const outer = { x: 10, y: -15 };
    expect(apply(right, outer).x).toBeGreaterThan(0);
    expect(apply(right, outer).y).toBeLessThan(0);
    expect(apply(left, outer).x).toBeLessThan(0);
    expect(apply(left, outer).y).toBeLessThan(0);
  });
});

describe("まぶた", () => {
  const round = eyeShape("round");
  const jito = eyeShape("jito");

  it("開いているときは、まぶたの線が目の上端にある", () => {
    expect(lidY(round, eyeOpenness(round, 1))).toBe(round.top);
    expect(isLidLowered(round, 1)).toBe(false);
  });

  it("閉じると、まぶたの線が目の下端まで下りる", () => {
    expect(lidY(round, eyeOpenness(round, 0))).toBe(round.bottom);
  });

  it("ジト目は「開」でもまぶたが下りている", () => {
    const o = eyeOpenness(jito, 1);
    expect(o).toBeLessThan(1);
    expect(isLidLowered(jito, o)).toBe(true);
  });

  it("つり目のまぶたの線は、外側（右）が上がる", () => {
    const [inner, outer] = lidLine(eyeShape("tsuri"), 0.5);
    expect(outer.y).toBeLessThan(inner.y);
  });
});

describe("gazeOffset", () => {
  const shape = eyeShape("round");

  it("左の目（左右反転）は x の向きを逆にして、両目が同じ方を見る", () => {
    expect(gazeOffset(shape, 1, 0, false).x).toBe(shape.rangeX);
    expect(gazeOffset(shape, 1, 0, true).x).toBe(-shape.rangeX);
  });

  it("-1〜1 の外はそろえる", () => {
    expect(gazeOffset(shape, 0, 5, false).y).toBe(shape.rangeY);
  });
});
