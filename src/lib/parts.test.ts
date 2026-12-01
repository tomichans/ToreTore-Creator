import { describe, expect, it } from "vitest";
import {
  boundsOf,
  createDefaultParts,
  defaultFaceBox,
  moveAll,
  movePart,
  partRects,
  PART_TYPES,
  resizePart,
  scaleAll,
  setShape,
  setSpacing,
  updatePart,
} from "./parts";
import { aspectOf, eyeShape } from "./shapes";
import { MIN_PART_SIZE } from "./config";

const W = 848;
const H = 1264;

describe("createDefaultParts", () => {
  const parts = createDefaultParts(W, H);
  const face = defaultFaceBox(W, H);

  it("4種類のパーツを、顔の範囲の中に置く", () => {
    for (const type of PART_TYPES) {
      for (const r of partRects(parts[type])) {
        expect(r.x).toBeGreaterThanOrEqual(face.x);
        expect(r.y).toBeGreaterThanOrEqual(face.y);
        expect(r.x + r.width).toBeLessThanOrEqual(face.x + face.width);
        expect(r.y + r.height).toBeLessThanOrEqual(face.y + face.height);
      }
    }
  });

  it("上から眉・目・口の順に並ぶ", () => {
    expect(parts.eyebrows.y).toBeLessThan(parts.eyes.y);
    expect(parts.eyes.y).toBeLessThan(parts.mouth.y);
  });

  it("口だけは左右に分かれない", () => {
    expect(parts.mouth.spacing).toBeNull();
    expect(partRects(parts.mouth)).toHaveLength(1);
    expect(partRects(parts.eyes)).toHaveLength(2);
  });

  it("まぶたは目と同じ位置・大きさ", () => {
    const { x, y, width, height, spacing } = parts.eyes;
    expect(parts.eyelids).toMatchObject({ x, y, width, height, spacing });
  });

  it("左右のパーツは中心から spacing の半分ずつ離れる", () => {
    const [left, right] = partRects(parts.eyes);
    expect(right.x - left.x).toBeCloseTo(parts.eyes.spacing!);
    expect((left.x + right.x + right.width) / 2).toBeCloseTo(parts.eyes.x);
  });
});

describe("パーツの操作", () => {
  const parts = createDefaultParts(W, H);

  it("movePart は中心だけを動かす", () => {
    const moved = movePart(parts.mouth, 10, -5);
    expect(moved.x).toBe(parts.mouth.x + 10);
    expect(moved.y).toBe(parts.mouth.y - 5);
    expect(moved.width).toBe(parts.mouth.width);
  });

  it("resizePart は最小値より小さくしない", () => {
    const r = resizePart(parts.mouth, 1, -3);
    expect(r.width).toBe(MIN_PART_SIZE);
    expect(r.height).toBe(MIN_PART_SIZE);
  });

  it("setSpacing は口には効かず、負にもならない", () => {
    expect(setSpacing(parts.mouth, 50)).toBe(parts.mouth);
    expect(setSpacing(parts.eyes, -10).spacing).toBe(0);
  });

  it("updatePart：目とまぶたを連動させると、片方の変更がもう片方にも入る", () => {
    const linked = updatePart(parts, "eyes", (p) => movePart(p, 5, 5), true);
    expect(linked.eyelids.x).toBe(parts.eyes.x + 5);
    expect(linked.eyelids.style).toBe(parts.eyelids.style);

    const fromLid = updatePart(parts, "eyelids", (p) => resizePart(p, 80, 90), true);
    expect(fromLid.eyes.width).toBe(80);

    const unlinked = updatePart(parts, "eyes", (p) => movePart(p, 5, 5), false);
    expect(unlinked.eyelids.x).toBe(parts.eyelids.x);
  });

  it("moveAll はすべてのパーツを同じだけ動かす", () => {
    const moved = moveAll(parts, 3, 4);
    for (const type of PART_TYPES) {
      expect(moved[type].x).toBe(parts[type].x + 3);
      expect(moved[type].y).toBe(parts[type].y + 4);
    }
  });

  it("scaleAll は中心を保ったまま、位置・大きさ・間隔・線の太さを拡大する", () => {
    const b = boundsOf(parts);
    const origin = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const scaled = scaleAll(parts, 2, origin);
    const b2 = boundsOf(scaled);
    expect(b2.width).toBeCloseTo(b.width * 2);
    expect(b2.height).toBeCloseTo(b.height * 2);
    expect(b2.x + b2.width / 2).toBeCloseTo(origin.x);
    expect(scaled.eyes.spacing).toBeCloseTo(parts.eyes.spacing! * 2);
    expect(scaled.eyes.style.lineWidth).toBeCloseTo(parts.eyes.style.lineWidth * 2);
  });
});

describe("setShape", () => {
  const parts = createDefaultParts(W, H);

  it("形を変えると、幅と中心はそのままで、高さが形の縦横比になる", () => {
    const next = setShape(parts, "eyes", "kira", true);
    expect(next.eyes.style.shape).toBe("kira");
    expect(next.eyes.width).toBe(parts.eyes.width);
    expect(next.eyes.x).toBe(parts.eyes.x);
    expect(next.eyes.height).toBeCloseTo(parts.eyes.width * aspectOf(eyeShape("kira")));
  });

  it("目の形を変えると、まぶたの高さもそろう", () => {
    expect(setShape(parts, "eyes", "jito", true).eyelids.height).toBeCloseTo(parts.eyes.width * aspectOf(eyeShape("jito")));
    expect(setShape(parts, "eyes", "jito", false).eyelids.height).toBeCloseTo(parts.eyelids.width * aspectOf(eyeShape("jito")));
  });

  it("まぶたには形を持たせない", () => {
    expect(parts.eyelids.style.shape).toBeUndefined();
  });
});
