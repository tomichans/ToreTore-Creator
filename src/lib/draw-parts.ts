/**
 * 顔パーツを Canvas 2D で描く（要件定義書 4章、11章「Canvas 2D【確定】」）。
 * パーツはアプリが図形で描き、元画像からは切り出さない。
 * 形は src/lib/shapes の定義を使い、表情（黒目の位置・まぶたの開き・眉の角度・口の開き）に合わせて描く。
 * 書き出し（スライス4）でも同じ関数を使い、プレビューと書き出しの見た目をそろえる。
 */
import { apply, compose, scale, translate, type Affine } from "./affine";
import { hexToRgb, rgbToHex } from "./background";
import { DEFAULT_EXPRESSION, type Expression } from "./expression";
import {
  belowLidPath,
  eyebrowRotation,
  eyeOpenness,
  gazeOffset,
  isClosed,
  isLidLowered,
  lidLine,
  lidY,
  partMatrix,
  upperHalfPath,
} from "./part-geometry";
import { partCenters, type Part, type Parts } from "./parts";
import { eyebrowShape, eyeShape, mouthShape, type EyeShape, type Layer, type Paint } from "./shapes";

/** まぶたを下ろしたときに、まぶたの線を輪郭より少し外まで引くための倍率 */
const LID_CLIP_SCALE = 1.15;

export function drawParts(ctx: CanvasRenderingContext2D, parts: Parts, expression: Expression = DEFAULT_EXPRESSION) {
  drawEyes(ctx, parts.eyes, parts.eyelids, expression);
  drawEyebrows(ctx, parts.eyebrows, expression.eyebrowAngle);
  drawMouth(ctx, parts.mouth, expression.mouthOpen);
}

/** 目とまぶた。白目と黒目は目の枠に、まぶたはまぶたの枠に合わせる（形はどちらも目の形）。 */
export function drawEyes(ctx: CanvasRenderingContext2D, eyes: Part, eyelids: Part, expression: Expression) {
  const shape = eyeShape(eyes.style.shape);
  const paints = paintsOf(eyes, shape.defaultIris);
  const openness = eyeOpenness(shape, expression.eyelidOpen);
  const eyeCenters = partCenters(eyes);
  const lidCenters = partCenters(eyelids);

  eyeCenters.forEach((center, i) => {
    const mirror = eyeCenters.length === 2 && i === 0;
    const gaze = gazeOffset(shape, expression.gazeX, expression.gazeY, mirror);
    const eyeM = partMatrix(center, eyes, shape.viewBox, mirror);
    const lidM = partMatrix(lidCenters[i] ?? center, eyelids, shape.viewBox, mirror);
    // 点目は輪郭ごと目線の方へ動かす
    const shift = shape.dotOnly ? translate(gaze.x, gaze.y) : translate(0, 0);

    withStyle(ctx, eyes, () => {
      if (isClosed(openness)) return;
      const outline = path(shape.outline, compose(eyeM, shift));
      const lowered = isLidLowered(shape, openness);
      const belowLid = path(belowLidPath(shape, openness), lidM);

      ctx.save();
      ctx.clip(outline);
      if (lowered) ctx.clip(belowLid);
      if (!shape.dotOnly) {
        ctx.fillStyle = "#ffffff";
        ctx.fill(outline);
      }
      // 黒目は左右反転しない（ハイライトの向きを両目でそろえる）
      const p = apply(eyeM, gaze);
      const pupilM = compose(translate(p.x, p.y), scale(Math.abs(eyeM[0]), eyeM[3]));
      drawLayers(ctx, shape.pupil, pupilM, eyes, paints);
      ctx.restore();

      if (shape.outlineWidth > 0) {
        ctx.save();
        if (lowered) ctx.clip(belowLid);
        ctx.lineWidth = eyes.style.lineWidth * shape.outlineWidth;
        ctx.stroke(outline);
        ctx.restore();
      }
    });

    withStyle(ctx, eyelids, () => drawLid(ctx, eyelids, shape, openness, compose(lidM, shift)));
  });
}

/** まぶた：閉じた目の線、下ろしたまぶたの線、開いた目の上まぶた、まつ毛 */
function drawLid(ctx: CanvasRenderingContext2D, eyelids: Part, shape: EyeShape, openness: number, m: Affine) {
  const lw = eyelids.style.lineWidth;
  if (isClosed(openness)) {
    ctx.lineWidth = lw * shape.lidWidth;
    ctx.stroke(path(shape.closed, m));
    if (shape.lashes) {
      ctx.lineWidth = lw * 1.3;
      ctx.stroke(path(shape.lashes.closed, m));
    }
    return;
  }

  ctx.save();
  if (isLidLowered(shape, openness)) {
    // 下ろしたまぶた：輪郭の少し外までの範囲で、まぶたの線を引く
    ctx.clip(path(shape.outline, compose(m, scale(shape.dotOnly ? 1.3 : LID_CLIP_SCALE))));
    const [a, b] = lidLine(shape, openness);
    ctx.lineWidth = lw * shape.lidWidth;
    ctx.stroke(path(`M${a.x},${a.y} L${b.x},${b.y}`, m));
  } else if (!shape.dotOnly) {
    // 開いた目：輪郭の上半分を太くなぞる
    ctx.clip(path(upperHalfPath(shape), m));
    ctx.lineWidth = lw * shape.lidWidth;
    ctx.stroke(path(shape.outline, m));
  }
  ctx.restore();

  if (shape.lashes) {
    ctx.lineWidth = lw * 1.3;
    ctx.stroke(path(shape.lashes.open(lidY(shape, openness)), m));
  }
}

/** 眉：形は変えずに、枠の中心まわりに回す */
export function drawEyebrows(ctx: CanvasRenderingContext2D, part: Part, angle: number) {
  const shape = eyebrowShape(part.style.shape);
  const centers = partCenters(part);
  centers.forEach((center, i) => {
    const mirror = centers.length === 2 && i === 0;
    const m = partMatrix(center, part, shape.viewBox, mirror, eyebrowRotation(angle, mirror));
    withStyle(ctx, part, () => drawLayers(ctx, shape.layers, m, part, paintsOf(part)));
  });
}

/** 口：開き具合に合わせて、形の定義から図形を作る */
export function drawMouth(ctx: CanvasRenderingContext2D, part: Part, open: number) {
  const shape = mouthShape(part.style.shape);
  const o = Math.min(1, Math.max(0, open));
  for (const center of partCenters(part)) {
    const m = partMatrix(center, part, shape.viewBox);
    withStyle(ctx, part, () => drawLayers(ctx, shape.layers(o), m, part, paintsOf(part)));
  }
}

type Paints = Record<"line" | "iris" | "irisLight" | "irisDark", string>;

function paintsOf(part: Part, defaultIris = part.style.lineColor): Paints {
  const iris = part.style.irisColor ?? defaultIris;
  return {
    line: part.style.lineColor,
    iris,
    irisLight: mix(iris, "#ffffff", 0.35),
    irisDark: mix(iris, "#000000", 0.55),
  };
}

function resolve(paint: Paint, paints: Paints): string {
  return paint in paints ? paints[paint as keyof Paints] : paint;
}

function drawLayers(ctx: CanvasRenderingContext2D, layers: Layer[], m: Affine, part: Part, paints: Paints) {
  for (const layer of layers) {
    const p = path(layer.d, m);
    ctx.save();
    if (layer.opacity !== undefined) ctx.globalAlpha = layer.opacity;
    if (layer.fill) {
      ctx.fillStyle = resolve(layer.fill, paints);
      ctx.fill(p);
    }
    if (layer.stroke) {
      ctx.strokeStyle = resolve(layer.strokeColor ?? "line", paints);
      ctx.lineWidth = part.style.lineWidth * layer.stroke;
      ctx.stroke(p);
    }
    ctx.restore();
  }
}

function withStyle(ctx: CanvasRenderingContext2D, part: Part, fn: () => void) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = part.style.lineColor;
  ctx.lineWidth = part.style.lineWidth;
  fn();
  ctx.restore();
}

/** 形の座標のパスを、キャンバスの座標に移す。線の太さは変換の影響を受けない。 */
function path(d: string, m: Affine): Path2D {
  const p = new Path2D();
  p.addPath(new Path2D(d), new DOMMatrix([...m]));
  return p;
}

/** 2色を t の割合で混ぜる */
function mix(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex([0, 1, 2].map((i) => Math.round(ca[i] + (cb[i] - ca[i]) * t)) as [number, number, number]);
}
