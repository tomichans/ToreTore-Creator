import { describe, expect, it } from "vitest";
import { buildPrompt } from "./prompt";

describe("buildPrompt", () => {
  it("初期値は緑の背景", () => {
    const text = buildPrompt();
    expect(text).toContain("背景は #00FF00 の緑一色");
    expect(text).toContain("キャラクターには背景と同じ緑色を使わない");
  });

  it("背景色を変えた文面を出せる", () => {
    expect(buildPrompt("blue")).toContain("背景は #0000FF の青一色");
    expect(buildPrompt("magenta")).toContain("背景と同じマゼンタ色を使わない");
  });
});
