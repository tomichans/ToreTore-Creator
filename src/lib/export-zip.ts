/**
 * 書き出しの一覧（src/lib/ymm4-export.ts）どおりに透過 PNG を描き、ZIP にまとめる（要件定義書 6章）。
 * 描画はブラウザ内で行い、画像をサーバーに送らない（要件定義書 10章）。
 */
import JSZip from "jszip";
import type { Pixels } from "./background";
import { drawEyebrows, drawEyes, drawMouth } from "./draw-parts";
import { DEFAULT_EXPRESSION } from "./expression";
import type { Parts } from "./parts";
import type { ExportFrame, ExportLayer } from "./ymm4-export";

/** 1ファイル分の画像を作る関数。テストでは差し替える */
export type RenderFrame = (frame: ExportFrame) => Promise<Blob | Uint8Array>;

/** 一覧のファイルを順に描いて ZIP に入れる。onProgress は描き終えた枚数を受け取る */
export async function buildZip(frames: ExportFrame[], render: RenderFrame, onProgress?: (done: number, total: number) => void): Promise<JSZip> {
  const zip = new JSZip();
  for (const [i, frame] of frames.entries()) {
    zip.file(frame.path, await render(frame));
    onProgress?.(i + 1, frames.length);
  }
  return zip;
}

/**
 * ブラウザの Canvas で1ファイル分を描く関数を作る。
 * どのパーツも元画像と同じ大きさで描く（重ねるだけで位置が合うように、要件定義書 6.1）。
 * 体は背景を透過にした画像だけ（顔パーツなし）。
 */
export function canvasRenderer(body: Pixels, parts: Parts): RenderFrame {
  const canvas = document.createElement("canvas");
  canvas.width = body.width;
  canvas.height = body.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas を使えませんでした。");

  return async (frame) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawLayer(ctx, frame.layer, body, parts);
    return new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG を作れませんでした。"))), "image/png"),
    );
  };
}

function drawLayer(ctx: CanvasRenderingContext2D, layer: ExportLayer, body: Pixels, parts: Parts) {
  switch (layer.kind) {
    case "body":
      ctx.putImageData(new ImageData(new Uint8ClampedArray(body.data), body.width, body.height), 0, 0);
      return;
    case "eyes":
      drawEyes(ctx, parts.eyes, parts.eyelids, {
        ...DEFAULT_EXPRESSION,
        gazeX: layer.gazeX,
        gazeY: layer.gazeY,
        eyelidOpen: layer.eyelidOpen,
      });
      return;
    case "eyebrows":
      drawEyebrows(ctx, parts.eyebrows, layer.angle);
      return;
    case "mouth":
      drawMouth(ctx, parts.mouth, layer.open);
      return;
  }
}

/** Blob をファイルとしてダウンロードさせる */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
