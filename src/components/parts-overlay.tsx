"use client";

import { useRef, type PointerEvent } from "react";
import {
  boundsOf,
  moveAll,
  movePart,
  PART_LABELS,
  PART_TYPES,
  partCenters,
  partRects,
  resizePart,
  scaleAll,
  setSpacing,
  updatePart,
  type Part,
  type Parts,
  type PartType,
  type Rect,
} from "@/lib/parts";

/** 選んでいるもの。"all" は顔パーツ全体 */
export type Selection = PartType | "all" | null;

type Props = {
  imageWidth: number;
  imageHeight: number;
  /** 画面上の 1px が画像の何 px か（つまみの大きさを画面上で一定にするため） */
  scale: number;
  parts: Parts;
  selection: Selection;
  linkEyelids: boolean;
  onSelect: (selection: Selection) => void;
  onChange: (parts: Parts) => void;
};

type Drag =
  | { kind: "move"; target: PartType | "all"; start: Pt; parts: Parts }
  | { kind: "resize"; target: PartType; side: number; parts: Parts }
  | { kind: "spacing"; target: PartType; parts: Parts }
  | { kind: "scale-all"; start: Pt; origin: Pt; parts: Parts };

type Pt = { x: number; y: number };

const SELECT_COLOR = "#0ea5e9";
const HANDLE_PX = 10;

/**
 * キャンバスの上に重ねる操作用のレイヤー（要件定義書 5章）。
 * パーツの枠をドラッグして動かし、角のつまみで大きさ、外側のつまみで左右の間隔を変える。
 */
export function PartsOverlay({ imageWidth, imageHeight, scale, parts, selection, linkEyelids, onSelect, onChange }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const handle = HANDLE_PX / scale;
  const stroke = 1.5 / scale;

  const toImage = (e: PointerEvent): Pt => {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * imageWidth,
      y: ((e.clientY - rect.top) / rect.height) * imageHeight,
    };
  };

  const begin = (e: PointerEvent, d: Drag) => {
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    drag.current = d;
  };

  const handleMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toImage(e);
    if (d.kind === "move") {
      const dx = p.x - d.start.x;
      const dy = p.y - d.start.y;
      onChange(
        d.target === "all" ? moveAll(d.parts, dx, dy) : updatePart(d.parts, d.target, (part) => movePart(part, dx, dy), linkEyelids),
      );
    } else if (d.kind === "resize") {
      const center = partCenters(d.parts[d.target])[d.side];
      onChange(
        updatePart(d.parts, d.target, (part) => resizePart(part, Math.abs(p.x - center.x) * 2, Math.abs(p.y - center.y) * 2), linkEyelids),
      );
    } else if (d.kind === "spacing") {
      onChange(
        updatePart(d.parts, d.target, (part) => setSpacing(part, (Math.abs(p.x - part.x) - part.width / 2) * 2), linkEyelids),
      );
    } else {
      const r0 = Math.hypot(d.start.x - d.origin.x, d.start.y - d.origin.y);
      const r1 = Math.hypot(p.x - d.origin.x, p.y - d.origin.y);
      if (r0 > 0) onChange(scaleAll(d.parts, r1 / r0, d.origin));
    }
  };

  const end = () => {
    drag.current = null;
  };

  // 選んでいるパーツを最後に描いて、重なっていても上でつかめるようにする
  const order = PART_TYPES.filter((t) => t !== selection && !(linkEyelids && t === "eyelids"));
  if (selection && selection !== "all" && !(linkEyelids && selection === "eyelids")) order.push(selection);

  const bounds = boundsOf(parts);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${imageWidth} ${imageHeight}`}
      className="absolute inset-0 h-full w-full touch-none"
      onPointerDown={() => onSelect(null)}
      onPointerMove={handleMove}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {order.map((type) => (
        <PartFrame
          key={type}
          part={parts[type]}
          selected={selection === type || (linkEyelids && selection === "eyelids" && type === "eyes")}
          handle={handle}
          stroke={stroke}
          onMoveStart={(e) => {
            onSelect(type);
            begin(e, { kind: "move", target: type, start: toImage(e), parts });
          }}
          onResizeStart={(e, side) => begin(e, { kind: "resize", target: type, side, parts })}
          onSpacingStart={(e) => begin(e, { kind: "spacing", target: type, parts })}
        />
      ))}

      {selection === "all" && (
        <AllFrame
          bounds={bounds}
          handle={handle}
          stroke={stroke}
          onMoveStart={(e) => begin(e, { kind: "move", target: "all", start: toImage(e), parts })}
          onScaleStart={(e) =>
            begin(e, {
              kind: "scale-all",
              start: toImage(e),
              origin: { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 },
              parts,
            })
          }
        />
      )}
    </svg>
  );
}

type FrameProps = {
  part: Part;
  selected: boolean;
  handle: number;
  stroke: number;
  onMoveStart: (e: PointerEvent) => void;
  onResizeStart: (e: PointerEvent, side: number) => void;
  onSpacingStart: (e: PointerEvent) => void;
};

function PartFrame({ part, selected, handle, stroke, onMoveStart, onResizeStart, onSpacingStart }: FrameProps) {
  const rects = partRects(part);
  return (
    <g>
      <title>{PART_LABELS[part.partType]}</title>
      {rects.map((r, side) => (
        <rect
          key={side}
          {...r}
          fill={selected ? "rgba(14,165,233,0.08)" : "transparent"}
          stroke={selected ? SELECT_COLOR : "rgba(24,24,27,0.35)"}
          strokeWidth={stroke}
          strokeDasharray={selected ? undefined : `${stroke * 4} ${stroke * 3}`}
          className="cursor-move"
          onPointerDown={onMoveStart}
        />
      ))}
      {selected &&
        rects.map((r, side) =>
          corners(r).map((c, i) => (
            <rect
              key={`${side}-${i}`}
              x={c.x - handle / 2}
              y={c.y - handle / 2}
              width={handle}
              height={handle}
              fill="#fff"
              stroke={SELECT_COLOR}
              strokeWidth={stroke}
              className={i % 3 === 0 ? "cursor-nwse-resize" : "cursor-nesw-resize"}
              onPointerDown={(e) => onResizeStart(e, side)}
            >
              <title>大きさを変える</title>
            </rect>
          )),
        )}
      {selected &&
        rects.length === 2 &&
        [rects[0].x, rects[1].x + rects[1].width].map((x, i) => (
          <circle
            key={`spacing-${i}`}
            cx={x}
            cy={part.y}
            r={handle / 2}
            fill={SELECT_COLOR}
            stroke="#fff"
            strokeWidth={stroke}
            className="cursor-ew-resize"
            onPointerDown={onSpacingStart}
          >
            <title>左右の間隔を変える</title>
          </circle>
        ))}
    </g>
  );
}

function AllFrame({
  bounds,
  handle,
  stroke,
  onMoveStart,
  onScaleStart,
}: {
  bounds: Rect;
  handle: number;
  stroke: number;
  onMoveStart: (e: PointerEvent) => void;
  onScaleStart: (e: PointerEvent) => void;
}) {
  const pad = handle;
  const r = { x: bounds.x - pad, y: bounds.y - pad, width: bounds.width + pad * 2, height: bounds.height + pad * 2 };
  return (
    <g>
      <rect
        {...r}
        fill="rgba(14,165,233,0.08)"
        stroke={SELECT_COLOR}
        strokeWidth={stroke}
        className="cursor-move"
        onPointerDown={onMoveStart}
      >
        <title>顔パーツ全体</title>
      </rect>
      {corners(r).map((c, i) => (
        <rect
          key={i}
          x={c.x - handle / 2}
          y={c.y - handle / 2}
          width={handle}
          height={handle}
          fill="#fff"
          stroke={SELECT_COLOR}
          strokeWidth={stroke}
          className={i % 3 === 0 ? "cursor-nwse-resize" : "cursor-nesw-resize"}
          onPointerDown={onScaleStart}
        >
          <title>まとめて拡大・縮小</title>
        </rect>
      ))}
    </g>
  );
}

/** 左上・右上・左下・右下 */
function corners(r: Rect): Pt[] {
  return [
    { x: r.x, y: r.y },
    { x: r.x + r.width, y: r.y },
    { x: r.x, y: r.y + r.height },
    { x: r.x + r.width, y: r.y + r.height },
  ];
}
