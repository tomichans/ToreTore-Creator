import { describe, expect, it } from "vitest";
import { DEFAULT_SHAPES } from "../config";
import { mouthStages } from "../expression";
import { aspectOf, eyeShape, SHAPES, shapeOf } from ".";

describe("形の一覧", () => {
  for (const [type, list] of Object.entries(SHAPES)) {
    it(`${type}：id が重ならず、箱の大きさが正`, () => {
      const ids = list.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const s of list) {
        expect(s.viewBox[2]).toBeGreaterThan(0);
        expect(s.viewBox[3]).toBeGreaterThan(0);
        expect(aspectOf(s)).toBeGreaterThan(0);
      }
    });
  }

  it("初期の形が一覧にある", () => {
    for (const [type, id] of Object.entries(DEFAULT_SHAPES)) {
      expect(SHAPES[type as keyof typeof SHAPES].some((s) => s.id === id)).toBe(true);
    }
  });

  it("知らない id は一覧の先頭にする", () => {
    expect(eyeShape("unknown").id).toBe(SHAPES.eyes[0].id);
    expect(shapeOf("mouth", undefined).id).toBe(SHAPES.mouth[0].id);
  });

  it("目：まぶたの範囲は上から下、「開」の開き具合は 0〜1", () => {
    for (const s of SHAPES.eyes) {
      expect(s.top).toBeLessThan(s.bottom);
      expect(s.maxOpen).toBeGreaterThan(0);
      expect(s.maxOpen).toBeLessThanOrEqual(1);
    }
  });

  it("口：どの段階でも図形を返し、パスの文字列に NaN を含まない", () => {
    for (const s of SHAPES.mouth) {
      for (const o of mouthStages(4)) {
        const layers = s.layers(o);
        expect(layers.length).toBeGreaterThan(0);
        for (const l of layers) expect(l.d).not.toMatch(/NaN|undefined/);
      }
    }
  });
});
