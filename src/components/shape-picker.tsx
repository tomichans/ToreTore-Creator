"use client";

import { useEffect, useRef } from "react";
import { drawEyebrows, drawEyes, drawMouth } from "@/lib/draw-parts";
import { DEFAULT_EXPRESSION } from "@/lib/expression";
import { PART_LABELS, type Part, type Parts } from "@/lib/parts";
import { aspectOf, eyeShape, SHAPES, type ShapeBase, type ShapedPartType } from "@/lib/shapes";

const THUMB_W = 72;
const THUMB_H = 44;
/** 見本で見せる口の開き（閉じた口はどれも似て見えるので、少し開ける） */
const THUMB_MOUTH_OPEN = 0.6;

type Props = {
  parts: Parts;
  onShapeChange: (type: ShapedPartType, shapeId: string) => void;
  onIrisColorChange: (color: string) => void;
};

/** 形の種類を選ぶパネル（要件定義書 4.1） */
export function ShapePicker({ parts, onShapeChange, onIrisColorChange }: Props) {
  const types: ShapedPartType[] = ["eyes", "eyebrows", "mouth"];
  const iris = parts.eyes.style.irisColor ?? eyeShape(parts.eyes.style.shape).defaultIris;
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-xs font-bold text-zinc-700">パーツの形</h3>
      {types.map((type) => (
        <div key={type} className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-600">
            <span>{PART_LABELS[type]}</span>
            {type === "eyes" && (
              <label className="flex items-center gap-1">
                黒目の色
                <input
                  type="color"
                  value={iris}
                  onChange={(e) => onIrisColorChange(e.target.value)}
                  className="h-5 w-7 cursor-pointer rounded border border-zinc-300"
                />
              </label>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1">
            {SHAPES[type].map((shape) => (
              <button
                key={shape.id}
                onClick={() => onShapeChange(type, shape.id)}
                aria-pressed={parts[type].style.shape === shape.id}
                className={`flex flex-col items-center rounded-md border p-0.5 text-[10px] ${parts[type].style.shape === shape.id ? "border-zinc-900 bg-zinc-100" : "border-zinc-200 hover:bg-zinc-50"}`}
              >
                <ShapeThumb type={type} shape={shape} parts={parts} />
                {shape.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

/** 形の見本。今の線の色・黒目の色で描く。 */
function ShapeThumb({ type, shape, parts }: { type: ShapedPartType; shape: ShapeBase; parts: Parts }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { lineColor } = parts[type].style;
  const irisColor = parts.eyes.style.irisColor;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = THUMB_W * dpr;
    canvas.height = THUMB_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, THUMB_W, THUMB_H);

    const paired = type !== "mouth";
    const aspect = aspectOf(shape);
    const maxW = paired ? THUMB_W * 0.36 : THUMB_W * 0.6;
    const width = Math.min(maxW, (THUMB_H * 0.8) / aspect);
    const part: Part = {
      partType: type,
      x: THUMB_W / 2,
      y: THUMB_H / 2,
      width,
      height: width * aspect,
      spacing: paired ? THUMB_W * 0.46 : null,
      style: { lineColor, lineWidth: 1.4, shape: shape.id, irisColor: type === "eyes" ? irisColor : undefined },
    };
    if (type === "eyes") drawEyes(ctx, part, { ...part, partType: "eyelids" }, DEFAULT_EXPRESSION);
    else if (type === "eyebrows") drawEyebrows(ctx, part, 0);
    else drawMouth(ctx, part, THUMB_MOUTH_OPEN);
  }, [type, shape, lineColor, irisColor]);

  return <canvas ref={ref} style={{ width: THUMB_W, height: THUMB_H }} aria-hidden />;
}
