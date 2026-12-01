import { EYEBROW_SHAPES } from "./eyebrows";
import { EYE_SHAPES } from "./eyes";
import { MOUTH_SHAPES } from "./mouths";
import type { EyebrowShape, EyeShape, MouthShape, ShapeBase } from "./types";

export { EYE_SHAPES, MOUTH_SHAPES, EYEBROW_SHAPES };
export * from "./types";

/** 形を選べるパーツ。まぶたの形は目の形に合わせる。 */
export type ShapedPartType = "eyes" | "eyebrows" | "mouth";

export const SHAPES = {
  eyes: EYE_SHAPES,
  eyebrows: EYEBROW_SHAPES,
  mouth: MOUTH_SHAPES,
} as const satisfies Record<ShapedPartType, readonly ShapeBase[]>;

/** 見つからない id のときは一覧の先頭（初期の形）を返す。 */
function find<T extends ShapeBase>(list: readonly T[], id: string | undefined): T {
  return list.find((s) => s.id === id) ?? list[0];
}

export const eyeShape = (id: string | undefined): EyeShape => find(EYE_SHAPES, id);
export const mouthShape = (id: string | undefined): MouthShape => find(MOUTH_SHAPES, id);
export const eyebrowShape = (id: string | undefined): EyebrowShape => find(EYEBROW_SHAPES, id);

export function shapeOf(type: ShapedPartType, id: string | undefined): ShapeBase {
  return find<ShapeBase>(SHAPES[type], id);
}
