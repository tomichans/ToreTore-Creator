/**
 * 形の座標をキャンバスの座標に移す計算（描画から切り離して、テストできるようにする）。
 */
import { compose, rotate, scale, translate, type Affine } from "./affine";
import type { EyeShape, ViewBox } from "./shapes";

/**
 * 形の座標の箱（viewBox）を、パーツの枠（中心 cx, cy、幅、高さ）に合わせる変換。
 * mirror は左右反転（左側のパーツ）、deg は枠の中心まわりの回転（眉）。
 */
export function partMatrix(
  center: { x: number; y: number },
  size: { width: number; height: number },
  viewBox: ViewBox,
  mirror = false,
  deg = 0,
): Affine {
  const [vx, vy, vw, vh] = viewBox;
  const sx = size.width / vw;
  const sy = size.height / vh;
  return compose(
    translate(center.x, center.y),
    rotate(deg),
    scale(mirror ? -sx : sx, sy),
    translate(-(vx + vw / 2), -(vy + vh / 2)),
  );
}

/** 眉の回転角。右の眉は外側（右）を上げるために反時計回り、左の眉は時計回りに回す。 */
export function eyebrowRotation(angle: number, mirror: boolean): number {
  return mirror ? angle : -angle;
}

/** 目の実際の開き具合（まぶたの開き × 形ごとの「開」の開き具合） */
export function eyeOpenness(shape: EyeShape, eyelidOpen: number): number {
  return Math.min(1, Math.max(0, eyelidOpen)) * shape.maxOpen;
}

/** この開き具合を閉じた目として描くか */
export const isClosed = (openness: number) => openness <= 0.02;

/** まぶたが少しでも下りているか（下りていないときは、まぶたで目を切らない） */
export const isLidLowered = (shape: EyeShape, openness: number) => openness < 0.999 || shape.maxOpen < 1;

/** まぶたの線の y（形の座標、x = 0 の位置） */
export function lidY(shape: EyeShape, openness: number): number {
  return shape.top + (1 - openness) * (shape.bottom - shape.top);
}

/** まぶたの線の両端（形の座標）。線は形の箱の幅いっぱいに引く。 */
export function lidLine(shape: EyeShape, openness: number): [{ x: number; y: number }, { x: number; y: number }] {
  const y = lidY(shape, openness);
  const slope = shape.lidSlope ?? 0;
  const w = shape.viewBox[2];
  return [
    { x: -w, y: y - slope * w },
    { x: w, y: y + slope * w },
  ];
}

/** まぶたより下の範囲（形の座標のパス）。白目と黒目はこの範囲だけに描く。 */
export function belowLidPath(shape: EyeShape, openness: number): string {
  const [a, b] = lidLine(shape, openness);
  const far = shape.viewBox[3] * 10;
  return `M${a.x},${a.y} L${b.x},${b.y} L${b.x},${far} L${a.x},${far}Z`;
}

/** まぶたの中ほどより上の範囲（開いた目の上まぶたを太く描くところ） */
export function upperHalfPath(shape: EyeShape): string {
  const mid = (shape.top + shape.bottom) / 2;
  const w = shape.viewBox[2];
  const far = shape.viewBox[3] * 10;
  return `M${-w},${mid} L${w},${mid} L${w},${-far} L${-w},${-far}Z`;
}

/**
 * 目線による黒目のずれ（形の座標）。
 * 左の目は左右反転して描くので、x の向きを逆にして、両目が同じ向きを見るようにする。
 */
export function gazeOffset(shape: EyeShape, gazeX: number, gazeY: number, mirror: boolean): { x: number; y: number } {
  const gx = Math.min(1, Math.max(-1, gazeX));
  const gy = Math.min(1, Math.max(-1, gazeY));
  return { x: gx * shape.rangeX * (mirror ? -1 : 1), y: gy * shape.rangeY };
}
