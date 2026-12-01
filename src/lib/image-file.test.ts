import { describe, expect, it } from "vitest";
import { checkImageFile } from "./image-file";

const MB = 1024 * 1024;

describe("checkImageFile", () => {
  it("PNG・JPEG・WebP で 10MB 以下なら読み込める", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp"]) {
      expect(checkImageFile({ type, size: 10 * MB }).ok).toBe(true);
    }
  });

  it("10MB を超えると読み込めない", () => {
    expect(checkImageFile({ type: "image/png", size: 10 * MB + 1 }).ok).toBe(false);
  });

  it("対応していない形式は読み込めない", () => {
    expect(checkImageFile({ type: "image/gif", size: 1000 }).ok).toBe(false);
  });
});
