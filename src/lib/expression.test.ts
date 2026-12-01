import { describe, expect, it } from "vitest";
import { animatedExpression, DEFAULT_EXPRESSION, eyelidStages, GAZE_POSITIONS, mouthStages, normalizeAngle } from "./expression";
import { DEFAULT_STAGE_COUNTS } from "./config";

describe("段階の値", () => {
  it("まぶた 3段階は 開・半目・閉", () => {
    expect(eyelidStages(3)).toEqual([1, 0.5, 0]);
  });

  it("口 4段階は 閉・小・中・全開", () => {
    const s = mouthStages(4);
    expect(s).toHaveLength(4);
    expect(s[0]).toBe(0);
    expect(s[1]).toBeCloseTo(1 / 3);
    expect(s[3]).toBe(1);
  });

  it("段階の数が 2 未満なら 2 にする", () => {
    expect(mouthStages(1)).toEqual([0, 1]);
  });

  it("黒目の位置は初期値の数（5）だけある", () => {
    expect(GAZE_POSITIONS).toHaveLength(DEFAULT_STAGE_COUNTS.pupilPositions);
  });
});

describe("normalizeAngle", () => {
  it.each([
    [0, 0],
    [190, -170],
    [-190, 170],
    [180, 180],
    [-180, 180],
    [720 + 30, 30],
  ])("%d° → %d°", (input, expected) => {
    expect(normalizeAngle(input)).toBe(expected);
  });
});

describe("animatedExpression", () => {
  it("口は書き出しと同じ段階の値だけを使う", () => {
    const stages = mouthStages(4);
    for (let t = 0; t < 10000; t += 37) {
      expect(stages).toContain(animatedExpression(DEFAULT_EXPRESSION, t, 4).mouthOpen);
    }
  });

  it("まばたきで一度閉じ、そのあと元の開きに戻る", () => {
    expect(animatedExpression(DEFAULT_EXPRESSION, 100, 4).eyelidOpen).toBe(0);
    expect(animatedExpression(DEFAULT_EXPRESSION, 1000, 4).eyelidOpen).toBe(1);
  });

  it("目線と眉の角度はそのまま", () => {
    const base = { ...DEFAULT_EXPRESSION, gazeX: 1, eyebrowAngle: 15 };
    const e = animatedExpression(base, 500, 4);
    expect(e.gazeX).toBe(1);
    expect(e.eyebrowAngle).toBe(15);
  });
});
