"use client";

import { useEffect, useRef, useState, type DragEvent, type MouseEvent } from "react";
import type { Pixels } from "@/lib/background";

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
};

/** 中央：キャンバス。透過部分は市松模様で見せる。 */
export function CanvasView({ source, result, mode, onModeChange, picking, onPick, onFile }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const pixels = mode === "original" ? source : result;
    if (!canvas || !pixels) return;
    canvas.width = pixels.width;
    canvas.height = pixels.height;
    const ctx = canvas.getContext("2d");
    ctx?.putImageData(new ImageData(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height), 0, 0);
  }, [source, result, mode]);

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
        </div>
      )}
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        {source ? (
          <canvas
            ref={canvasRef}
            onClick={handleClick}
            className={`checkerboard max-h-full max-w-full object-contain shadow-sm ${picking ? "cursor-crosshair" : ""}`}
          />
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
