import { describe, expect, it } from "vitest";
import {
  detectBackgroundColor,
  hexToRgb,
  removeBackground,
  rgbToHex,
  spillFunction,
  type Pixels,
  type Rgb,
} from "./background";

/** 1行の画像を作る（色の配列から） */
function row(colors: Rgb[]): Pixels {
  const data = new Uint8ClampedArray(colors.length * 4);
  colors.forEach(([r, g, b], i) => data.set([r, g, b, 255], i * 4));
  return { data, width: colors.length, height: 1 };
}

function pixel(p: Pixels, x: number, y = 0) {
  const i = (y * p.width + x) * 4;
  return Array.from(p.data.slice(i, i + 4));
}

const GREEN: Rgb = [13, 245, 7]; // 試作画像（Gemini の JPEG）の実測値

describe("detectBackgroundColor", () => {
  it("外周の画素の中央値を背景色にする", () => {
    const w = 5;
    const h = 5;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) data.set([200, 100, 50, 255], i * 4);
    for (let x = 0; x < w; x++) {
      data.set([10, 240, 5, 255], x * 4);
      data.set([12, 250, 9, 255], ((h - 1) * w + x) * 4);
    }
    for (let y = 1; y < h - 1; y++) {
      data.set([14, 244, 7, 255], y * w * 4);
      data.set([14, 244, 7, 255], (y * w + w - 1) * 4);
    }
    expect(detectBackgroundColor({ data, width: w, height: h })).toEqual([12, 244, 7]);
  });
});

describe("removeBackground", () => {
  it("許容幅の中の色は透過にし、外の色は残す", () => {
    const img = row([
      [20, 230, 15], // JPEG ノイズ入りの緑（距離 約20）
      [200, 120, 80], // 肌色
    ]);
    const out = removeBackground(img, GREEN, 30);
    expect(pixel(out, 0)[3]).toBe(0);
    expect(pixel(out, 1)).toEqual([200, 120, 80, 255]);
  });

  it("許容幅を狭くすると、ノイズ入りの緑が残る", () => {
    const out = removeBackground(row([[20, 230, 15]]), GREEN, 10);
    expect(pixel(out, 0)[3]).toBeGreaterThan(0);
  });

  it("元のデータは変更しない", () => {
    const img = row([[13, 245, 7]]);
    removeBackground(img, GREEN, 30);
    expect(pixel(img, 0)).toEqual([13, 245, 7, 255]);
  });

  it("輪郭の中間色は、背景色の分を引いて半透明にする", () => {
    const line: Rgb = [40, 20, 10];
    const mixed: Rgb = [
      Math.round((line[0] + GREEN[0]) / 2),
      Math.round((line[1] + GREEN[1]) / 2),
      Math.round((line[2] + GREEN[2]) / 2),
    ];
    const out = removeBackground(row([GREEN, mixed, line, line, line]), GREEN, 30);
    const [r, g, b, a] = pixel(out, 1);
    expect(a).toBeGreaterThan(100);
    expect(a).toBeLessThan(160);
    // 線の色を完全には戻せないが、緑が一番強い色にはならない
    expect(Math.abs(r - line[0])).toBeLessThanOrEqual(20);
    expect(Math.abs(g - line[1])).toBeLessThanOrEqual(20);
    expect(Math.abs(b - line[2])).toBeLessThanOrEqual(20);
    expect(g).toBeLessThanOrEqual(r);
  });

  it("輪郭の少し内側の色かぶりは、透明度を変えずに色だけ直す", () => {
    const tinted: Rgb = [0, 53, 0]; // JPEG で緑がかった、こげ茶の線
    const out = removeBackground(row([GREEN, [0, 0, 0], [0, 0, 0], tinted]), GREEN, 30);
    expect(pixel(out, 3)).toEqual([0, 0, 0, 255]);
  });

  it("透過の画素から離れた画素は、緑がかっていても変えない", () => {
    const greenish: Rgb = [60, 160, 60];
    const out = removeBackground(row([GREEN, ...Array(5).fill([0, 0, 0]), greenish]), GREEN, 30);
    expect(pixel(out, 6)).toEqual([60, 160, 60, 255]);
  });
});

describe("spillFunction", () => {
  it("マゼンタの背景では R と B の、G に対する多さを測る", () => {
    const spill = spillFunction([255, 0, 255])!;
    expect(spill(255, 0, 255)).toBe(255);
    expect(spill(150, 20, 20)).toBe(0); // 赤い服はにじみではない
  });

  it("灰色に近い背景では使わない", () => {
    expect(spillFunction([240, 240, 240])).toBeNull();
  });
});

describe("色の変換", () => {
  it("16進数と RGB を変換する", () => {
    expect(rgbToHex([0, 255, 0])).toBe("#00ff00");
    expect(hexToRgb("#FF00ff")).toEqual([255, 0, 255]);
  });
});
