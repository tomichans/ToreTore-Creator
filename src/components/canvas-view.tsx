"use client";

import { useEffect, useRef, useState, type DragEvent, type MouseEvent } from "react";
import { PartsOverlay, type Selection } from "./parts-overlay";
import type { Pixels } from "@/lib/background";
import { drawParts } from "@/lib/draw-parts";
import type { Expression } from "@/lib/expression";
import type { Parts } from "@/lib/parts";

export type CanvasMode = "result" | "original";

type Props = {
  source: ImageData | null;
  result: Pixels | null;
  mode: CanvasMode;
  onModeChange: (mode: CanvasMode) => void;
  /** 背景色をスポイトで選んでいる途中か */
  picking: boolean;
  onPick: (x: number, y: number) => void;
  onFile: (file: File) => void;
  parts: Parts | null;
  /** プレビューする表情 */
  expression: Expression;
  showParts: boolean;
  onShowPartsChange: (show: boolean) => void;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  linkEyelids: boolean;
  onPartsChange: (parts: Parts) => void;
};

/** 中央：キャンバス。透過部分は市松模様で見せる。 */
export function CanvasView({
  source,
  result,
  mode,
  onModeChange,
  picking,
  onPick,
  onFile,
  parts,
  expression,
  showParts,
  onShowPartsChange,
  selection,
  onSelect,
  linkEyelids,
  onPartsChange,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const partsCanvasRef = useRef<HTMLCanvasElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [area, setArea] = useState({ width: 0, height: 0 });

  // 表示する領域の大きさを測って、画像を収まる大きさで見せる（パーツの操作レイヤーと位置を合わせるため）
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setArea({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const scale = source ? Math.min(area.width / source.width, area.height / source.height) || 0 : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    const pixels = mode === "original" ? source : result;
    if (!canvas || !pixels) return;
    canvas.width = pixels.width;
    canvas.height = pixels.height;
    const ctx = canvas.getContext("2d");
    ctx?.putImageData(new ImageData(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height), 0, 0);
  }, [source, result, mode]);

  useEffect(() => {
    const canvas = partsCanvasRef.current;
    if (!canvas || !source) return;
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (parts && showParts) drawParts(ctx, parts, expression);
  }, [source, parts, showParts, expression]);

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  };

  const handleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    if (!picking || !source) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * source.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * source.height);
    onPick(Math.min(source.width - 1, Math.max(0, x)), Math.min(source.height - 1, Math.max(0, y)));
  };

  return (
    <main
      className="relative flex h-full min-w-0 flex-col"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      {source && (
        <div className="flex items-center justify-center gap-1 border-b border-zinc-200 bg-white p-2 text-sm">
          {(
            [
              ["result", "背景を透過"],
              ["original", "元の画像"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => onModeChange(value)}
              className={`rounded-md px-3 py-1 ${mode === value ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100"}`}
            >
              {label}
            </button>
          ))}
          <label className="ml-4 flex cursor-pointer items-center gap-1.5 text-zinc-600">
            <input type="checkbox" checked={showParts} onChange={(e) => onShowPartsChange(e.target.checked)} />
            顔パーツを表示
          </label>
        </div>
      )}
      <div ref={areaRef} className="relative m-6 min-h-0 flex-1">
        {source ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="checkerboard relative shadow-sm"
              style={{ width: source.width * scale, height: source.height * scale }}
            >
              <canvas
                ref={canvasRef}
                onClick={handleClick}
                className={`absolute inset-0 h-full w-full ${picking ? "cursor-crosshair" : ""}`}
              />
              <canvas ref={partsCanvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
              {parts && showParts && !picking && scale > 0 && (
                <PartsOverlay
                  imageWidth={source.width}
                  imageHeight={source.height}
                  scale={scale}
                  parts={parts}
                  selection={selection}
                  linkEyelids={linkEyelids}
                  onSelect={onSelect}
                  onChange={onPartsChange}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 text-sm text-zinc-500">
            ここに画像をドラッグ＆ドロップ
          </div>
        )}
      </div>
      {picking && (
        <p className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-md bg-zinc-900 px-3 py-1.5 text-xs text-white">
          背景にしたい色の場所をクリックしてください
        </p>
      )}
      {dragging && (
        <div className="pointer-events-none absolute inset-3 flex items-center justify-center rounded-xl border-2 border-dashed border-sky-500 bg-sky-50/80 text-sm font-bold text-sky-700">
          ドロップして読み込む
        </div>
      )}
    </main>
  );
}
