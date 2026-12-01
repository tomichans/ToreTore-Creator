import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildZip } from "./export-zip";
import {
  blinkSuffixes,
  DEFAULT_EXPORT_SETTINGS,
  eyebrowFileName,
  parseAngles,
  planYmm4Export,
  safeName,
  validateSettings,
  type ExportSettings,
} from "./ymm4-export";

describe("blinkSuffixes（開・中間・閉の番号）", () => {
  it("3段階：開は番号なし、中間は .1、閉は .0", () => {
    expect(blinkSuffixes([1, 0.5, 0], "fromClosed")).toEqual([
      { suffix: "", value: 1 },
      { suffix: ".1", value: 0.5 },
      { suffix: ".0", value: 0 },
    ]);
  });

  it("閉じた側から：.1 が閉に近い", () => {
    const s = blinkSuffixes([0, 1 / 3, 2 / 3, 1], "fromClosed");
    expect(s.map((x) => x.suffix)).toEqual(["", ".1", ".2", ".0"]);
    expect(s[1].value).toBeCloseTo(1 / 3);
    expect(s[2].value).toBeCloseTo(2 / 3);
  });

  it("開いた側から：.1 が開に近い", () => {
    const s = blinkSuffixes([0, 1 / 3, 2 / 3, 1], "fromOpen");
    expect(s[1].value).toBeCloseTo(2 / 3);
    expect(s[2].value).toBeCloseTo(1 / 3);
  });

  it("並び順によらず、開がいちばん大きい値", () => {
    expect(blinkSuffixes([1, 0], "fromClosed")).toEqual([
      { suffix: "", value: 1 },
      { suffix: ".0", value: 0 },
    ]);
  });
});

describe("ファイル名", () => {
  it("眉は符号と2桁の角度", () => {
    expect(eyebrowFileName(0)).toBe("眉_+00");
    expect(eyebrowFileName(-15)).toBe("眉_-15");
    expect(eyebrowFileName(30)).toBe("眉_+30");
    expect(eyebrowFileName(180)).toBe("眉_+180");
    expect(eyebrowFileName(7.6)).toBe("眉_+08");
  });

  it("使えない文字と「.」は _ にする", () => {
    expect(safeName("てんちょ.ver2", "x")).toBe("てんちょ_ver2");
    expect(safeName('a/b\\c:d*e?f"g<h>i|j', "x")).toBe("a_b_c_d_e_f_g_h_i_j");
    expect(safeName("  ", "キャラクター")).toBe("キャラクター");
  });
});

describe("parseAngles", () => {
  it("カンマ・読点・空白で区切り、小さい順に並べる", () => {
    expect(parseAngles("30, -15、0 15 -30")).toEqual([-30, -15, 0, 15, 30]);
  });

  it("全角の符号、重なり、-180〜180 の外の値", () => {
    expect(parseAngles("＋10 −10 10 190")).toEqual([-170, -10, 10]);
  });

  it("小数は整数に丸める", () => {
    expect(parseAngles("7.5")).toEqual([8]);
    expect(parseAngles("７．５，－３０")).toEqual([-30, 8]);
  });

  it("数でないものがあれば null", () => {
    expect(parseAngles("10, abc")).toBeNull();
  });
});

describe("planYmm4Export", () => {
  const paths = (s: ExportSettings = DEFAULT_EXPORT_SETTINGS) => planYmm4Export("リブ", s, "fromClosed").map((f) => f.path);

  it("初期値：体1 + 眉5 + 目 5位置×3段階 + 口4 = 25枚", () => {
    expect(paths()).toHaveLength(25);
  });

  it("要件定義書 6.1 のフォルダ構成とファイル名", () => {
    expect(paths()).toEqual([
      "リブ/体/体.png",
      "リブ/眉/眉_-30.png",
      "リブ/眉/眉_-15.png",
      "リブ/眉/眉_+00.png",
      "リブ/眉/眉_+15.png",
      "リブ/眉/眉_+30.png",
      "リブ/目/目_中央.png",
      "リブ/目/目_中央.1.png",
      "リブ/目/目_中央.0.png",
      "リブ/目/目_上.png",
      "リブ/目/目_上.1.png",
      "リブ/目/目_上.0.png",
      "リブ/目/目_下.png",
      "リブ/目/目_下.1.png",
      "リブ/目/目_下.0.png",
      "リブ/目/目_左.png",
      "リブ/目/目_左.1.png",
      "リブ/目/目_左.0.png",
      "リブ/目/目_右.png",
      "リブ/目/目_右.1.png",
      "リブ/目/目_右.0.png",
      "リブ/口/口.png",
      "リブ/口/口.1.png",
      "リブ/口/口.2.png",
      "リブ/口/口.0.png",
    ]);
  });

  it("拡張子の前に余分な「.」を含むファイル名がない（.0〜.9 の番号を除く）", () => {
    for (const p of paths()) {
      const file = p.split("/").pop()!;
      expect(file.replace(/\.\d+\.png$|\.png$/, "")).not.toContain(".");
    }
  });

  it("各ファイルの描く状態", () => {
    const frames = planYmm4Export("リブ", DEFAULT_EXPORT_SETTINGS, "fromClosed");
    const byPath = new Map(frames.map((f) => [f.path, f.layer]));
    expect(byPath.get("リブ/目/目_右.png")).toEqual({ kind: "eyes", gazeX: 1, gazeY: 0, eyelidOpen: 1 });
    expect(byPath.get("リブ/目/目_右.1.png")).toEqual({ kind: "eyes", gazeX: 1, gazeY: 0, eyelidOpen: 0.5 });
    expect(byPath.get("リブ/目/目_上.0.png")).toEqual({ kind: "eyes", gazeX: 0, gazeY: -1, eyelidOpen: 0 });
    expect(byPath.get("リブ/眉/眉_-15.png")).toEqual({ kind: "eyebrows", angle: -15 });
    expect(byPath.get("リブ/口/口.png")).toEqual({ kind: "mouth", open: 1 });
    expect(byPath.get("リブ/口/口.0.png")).toEqual({ kind: "mouth", open: 0 });
    const m1 = byPath.get("リブ/口/口.1.png");
    expect(m1?.kind === "mouth" && m1.open).toBeCloseTo(1 / 3);
  });

  it("黒目の位置を増やすと、目の組がその分増える（スライス5の案A）", () => {
    const s = {
      ...DEFAULT_EXPORT_SETTINGS,
      gazePositions: [...DEFAULT_EXPORT_SETTINGS.gazePositions, { id: "right-small", label: "右小", x: 0.5, y: 0 }],
    };
    const p = paths(s);
    expect(p).toHaveLength(28);
    expect(p).toContain("リブ/目/目_右小.1.png");
  });

  it("段階の数を変えると、中間の枚数が変わる", () => {
    const p = paths({ ...DEFAULT_EXPORT_SETTINGS, eyelidStages: 2, mouthStages: 6, gazePositions: [DEFAULT_EXPORT_SETTINGS.gazePositions[0]] });
    expect(p.filter((x) => x.includes("/目/"))).toEqual(["リブ/目/目_中央.png", "リブ/目/目_中央.0.png"]);
    expect(p.filter((x) => x.includes("/口/"))).toHaveLength(6);
    expect(p).toContain("リブ/口/口.4.png");
  });

  it("設定が正しくないときは書き出さない", () => {
    const bad = { ...DEFAULT_EXPORT_SETTINGS, gazePositions: [], mouthStages: 1 };
    expect(validateSettings(bad)).toHaveLength(2);
    expect(() => planYmm4Export("リブ", bad)).toThrow();
  });
});

describe("buildZip", () => {
  it("一覧のパスどおりに ZIP に入る", async () => {
    const frames = planYmm4Export("リブ", DEFAULT_EXPORT_SETTINGS, "fromClosed");
    const progress: number[] = [];
    const zip = await buildZip(frames, async () => new Uint8Array([1, 2, 3]), (done) => progress.push(done));
    const data = await zip.generateAsync({ type: "uint8array" });
    const loaded = await JSZip.loadAsync(data);
    const files = Object.values(loaded.files)
      .filter((f) => !f.dir)
      .map((f) => f.name);
    expect(files.sort()).toEqual(frames.map((f) => f.path).sort());
    expect(progress).toHaveLength(frames.length);
  });
});
