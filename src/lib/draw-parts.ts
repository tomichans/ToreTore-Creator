/**
 * 顔パーツを Canvas 2D で描く（要件定義書 4章、11章「Canvas 2D【確定】」）。
 * パーツはアプリが図形で描き、元画像からは切り出さない。
 *
 * スライス2では配置の目安として、基本の状態（黒目は中央・まぶたは開・眉は 0°・口は閉）だけを描く。
 * 黒目の位置、まぶたの開閉、眉の角度、口の開閉はスライス3で追加する。
 * 書き出し（スライス4）でも同じ関数を使い、プレビューと書き出しの見た目をそろえる。
 */
import { partCenters, type Part, type Parts } from "./parts";

/** パーツを重ねる順番（下から）。まぶたは目の上に重ねる。 */
const DRAW_ORDER = ["eyes", "eyelids", "eyebrows", "mouth"] as const;

export function drawParts(ctx: CanvasRenderingContext2D, parts: Parts) {
  for (const type of DRAW_ORDER) {
    const part = parts[type];
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = part.style.lineColor;
    ctx.lineWidth = part.style.lineWidth;
    for (const center of partCenters(part)) {
      DRAWERS[type](ctx, part, center.x, center.y);
    }
    ctx.restore();
  }
}

type Drawer = (ctx: CanvasRenderingContext2D, part: Part, cx: number, cy: number) => void;

const DRAWERS: Record<(typeof DRAW_ORDER)[number], Drawer> = {
  /** 目：白目の楕円と、中央の黒目 */
  eyes(ctx, part, cx, cy) {
    const rx = part.width / 2;
    const ry = part.height / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = part.style.fillColor ?? "#ffffff";
    ctx.fill();

    // 黒目は白目の内側だけに描く
    ctx.save();
    ctx.clip();
    const pr = Math.min(rx, ry) * (part.style.pupilSize ?? 0.55) * 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.min(pr, rx), Math.min(pr * 1.2, ry), 0, 0, Math.PI * 2);
    ctx.fillStyle = part.style.pupilColor ?? part.style.lineColor;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  },

  /** まぶた（開）：目の上側の縁を太い線でなぞる */
  eyelids(ctx, part, cx, cy) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, part.width / 2, part.height / 2, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.lineWidth = part.style.lineWidth * 1.8;
    ctx.stroke();
  },

  /** 眉：上にふくらんだ弧。太さは高さに合わせる */
  eyebrows(ctx, part, cx, cy) {
    const hw = part.width / 2;
    const thickness = Math.max(part.style.lineWidth, part.height * 0.6);
    const bend = part.height - thickness;
    ctx.beginPath();
    ctx.moveTo(cx - hw + thickness / 2, cy + bend / 2);
    ctx.quadraticCurveTo(cx, cy - bend * 1.5, cx + hw - thickness / 2, cy + bend / 2);
    ctx.lineWidth = thickness;
    ctx.stroke();
  },

  /** 口（閉）：ゆるい笑顔の線 */
  mouth(ctx, part, cx, cy) {
    const hw = part.width / 2;
    const hh = part.height / 2;
    ctx.beginPath();
    ctx.moveTo(cx - hw, cy - hh * 0.3);
    ctx.quadraticCurveTo(cx, cy + hh * 1.3, cx + hw, cy - hh * 0.3);
    ctx.stroke();
  },
};
