/**
 * 顔パーツ（目・まぶた・眉・口）の位置と大きさ（要件定義書 4章・5章）。
 * 列はテーブル定義書 5.3 `character_parts` に合わせる。
 * 座標は元画像の左上を原点とするピクセル単位（テーブル定義書 1章）。
 */
import {
  DEFAULT_FACE_BOX_RATIO,
  DEFAULT_SHAPES,
  DEFAULT_LINE_COLOR,
  DEFAULT_LINE_WIDTH_RATIO,
  DEFAULT_PART_LAYOUT,
  MIN_PART_SIZE,
} from "./config";
import { aspectOf, shapeOf, type ShapedPartType } from "./shapes";

/** テーブル定義書 4.1 `part_type` */
export type PartType = "eyes" | "eyelids" | "eyebrows" | "mouth";

export const PART_TYPES: readonly PartType[] = ["eyes", "eyelids", "eyebrows", "mouth"];

export const PART_LABELS: Record<PartType, string> = {
  eyes: "目",
  eyelids: "まぶた",
  eyebrows: "眉",
  mouth: "口",
};

/** `character_parts.style`。見た目の設定。 */
export type PartStyle = {
  /** 線の色（`#rrggbb`） */
  lineColor: string;
  /** 線の太さ（px） */
  lineWidth: number;
  /** 形の種類（src/lib/shapes の id）。まぶたは目の形に合わせるので持たない */
  shape?: string;
  /** 黒目の色（目だけ）。省略すると形ごとの初期の色 */
  irisColor?: string;
};

export type Part = {
  /** `character_parts.part_type` */
  partType: PartType;
  /** 中心の x 座標。左右対称のパーツは左右の中点 */
  x: number;
  /** 中心の y 座標 */
  y: number;
  /** 幅（左右対称のパーツは片側の幅） */
  width: number;
  /** 高さ */
  height: number;
  /** 左右のパーツの中心どうしの距離（目・まぶた・眉）。口は null */
  spacing: number | null;
  style: PartStyle;
};

export type Parts = Record<PartType, Part>;

/** 左上を原点とする長方形 */
export type Rect = { x: number; y: number; width: number; height: number };

/** 顔の範囲（テーブル定義書 5.2 `face_box`） */
export type FaceBox = Rect;

/** 左右に1つずつあるパーツか */
export function isPaired(type: PartType): boolean {
  return type !== "mouth";
}

/** 画像の大きさから、顔の範囲の目安を出す。 */
export function defaultFaceBox(imageWidth: number, imageHeight: number): FaceBox {
  const r = DEFAULT_FACE_BOX_RATIO;
  const width = imageWidth * r.width;
  const height = imageHeight * r.height;
  return {
    x: imageWidth * r.centerX - width / 2,
    y: imageHeight * r.centerY - height / 2,
    width,
    height,
  };
}

/**
 * 顔の範囲から、パーツの初期配置を作る。
 * 高さは、初期の形の縦横比に合わせる（まぶたは目と同じ）。
 */
export function createDefaultParts(imageWidth: number, imageHeight: number, face = defaultFaceBox(imageWidth, imageHeight)): Parts {
  const lineWidth = Math.max(2, Math.round(imageWidth * DEFAULT_LINE_WIDTH_RATIO));
  const make = (partType: PartType, shapeType: ShapedPartType): Part => {
    const layout: { y: number; width: number; spacing?: number } = DEFAULT_PART_LAYOUT[partType];
    const shape = shapeOf(shapeType, DEFAULT_SHAPES[shapeType]);
    const width = face.width * layout.width;
    return {
      partType,
      x: face.x + face.width / 2,
      y: face.y + face.height * layout.y,
      width,
      height: width * aspectOf(shape),
      spacing: layout.spacing === undefined ? null : face.width * layout.spacing,
      style: partType === "eyelids" ? { lineColor: DEFAULT_LINE_COLOR, lineWidth } : { lineColor: DEFAULT_LINE_COLOR, lineWidth, shape: shape.id },
    };
  };
  return {
    eyes: make("eyes", "eyes"),
    eyelids: make("eyelids", "eyes"),
    eyebrows: make("eyebrows", "eyebrows"),
    mouth: make("mouth", "mouth"),
  };
}

/**
 * 形を変える。高さは新しい形の縦横比に合わせる（幅と中心はそのまま）。
 * 目の形を変えたときは、まぶたの高さもそろえる（まぶたは目の形で描くため）。
 */
export function setShape(parts: Parts, type: ShapedPartType, shapeId: string, linkEyelids: boolean): Parts {
  const shape = shapeOf(type, shapeId);
  const next = updatePart(
    parts,
    type,
    (p) => ({ ...p, height: Math.max(MIN_PART_SIZE, p.width * aspectOf(shape)), style: { ...p.style, shape: shape.id } }),
    linkEyelids,
  );
  if (type === "eyes" && !linkEyelids) {
    next.eyelids = { ...next.eyelids, height: Math.max(MIN_PART_SIZE, next.eyelids.width * aspectOf(shape)) };
  }
  return next;
}

/** パーツの中心。左右対称のパーツは左、右の順に2つ返す。 */
export function partCenters(part: Part): { x: number; y: number }[] {
  if (part.spacing === null) return [{ x: part.x, y: part.y }];
  const half = part.spacing / 2;
  return [
    { x: part.x - half, y: part.y },
    { x: part.x + half, y: part.y },
  ];
}

/** パーツが占める長方形。左右対称のパーツは左、右の順に2つ返す。 */
export function partRects(part: Part): Rect[] {
  return partCenters(part).map((c) => ({
    x: c.x - part.width / 2,
    y: c.y - part.height / 2,
    width: part.width,
    height: part.height,
  }));
}

export function movePart(part: Part, dx: number, dy: number): Part {
  return { ...part, x: part.x + dx, y: part.y + dy };
}

/** 中心を変えずに大きさを変える。 */
export function resizePart(part: Part, width: number, height: number): Part {
  return { ...part, width: Math.max(MIN_PART_SIZE, width), height: Math.max(MIN_PART_SIZE, height) };
}

/** 左右の間隔を変える。口には効かない。 */
export function setSpacing(part: Part, spacing: number): Part {
  if (part.spacing === null) return part;
  return { ...part, spacing: Math.max(0, spacing) };
}

/** すべてのパーツを囲む長方形 */
export function boundsOf(parts: Parts): Rect {
  const rects = PART_TYPES.flatMap((t) => partRects(parts[t]));
  const left = Math.min(...rects.map((r) => r.x));
  const top = Math.min(...rects.map((r) => r.y));
  const right = Math.max(...rects.map((r) => r.x + r.width));
  const bottom = Math.max(...rects.map((r) => r.y + r.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** すべてのパーツをまとめて動かす。 */
export function moveAll(parts: Parts, dx: number, dy: number): Parts {
  return mapParts(parts, (p) => movePart(p, dx, dy));
}

/** すべてのパーツを、origin を中心にまとめて拡大・縮小する（線の太さも合わせる）。 */
export function scaleAll(parts: Parts, factor: number, origin: { x: number; y: number }): Parts {
  const f = Math.max(0.05, factor);
  return mapParts(parts, (p) => ({
    ...p,
    x: origin.x + (p.x - origin.x) * f,
    y: origin.y + (p.y - origin.y) * f,
    width: Math.max(MIN_PART_SIZE, p.width * f),
    height: Math.max(MIN_PART_SIZE, p.height * f),
    spacing: p.spacing === null ? null : p.spacing * f,
    style: { ...p.style, lineWidth: Math.max(1, p.style.lineWidth * f) },
  }));
}

function mapParts(parts: Parts, fn: (p: Part) => Part): Parts {
  return {
    eyes: fn(parts.eyes),
    eyelids: fn(parts.eyelids),
    eyebrows: fn(parts.eyebrows),
    mouth: fn(parts.mouth),
  };
}

/**
 * 1つのパーツの位置・大きさを変える。
 * linkEyelids が true のときは、目とまぶたを同じ位置・大きさにそろえる（まぶたは目に重ねて描くため）。
 */
export function updatePart(parts: Parts, type: PartType, fn: (p: Part) => Part, linkEyelids: boolean): Parts {
  const next = { ...parts, [type]: fn(parts[type]) };
  if (linkEyelids && (type === "eyes" || type === "eyelids")) {
    const other = type === "eyes" ? "eyelids" : "eyes";
    next[other] = copyGeometry(next[other], next[type]);
  }
  return next;
}

/** 位置と大きさだけを写す（見た目の設定は残す）。 */
export function copyGeometry(target: Part, from: Part): Part {
  return { ...target, x: from.x, y: from.y, width: from.width, height: from.height, spacing: from.spacing };
}
