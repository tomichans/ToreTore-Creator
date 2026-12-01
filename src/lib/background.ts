/**
 * 単色背景の除去（要件定義書 3.1・3.2）。
 * ブラウザ内で処理し、サーバーには画像を送らない（要件定義書 10章）。
 *
 * 1. 背景色との距離（RGB のユークリッド距離）が許容幅以内の画素を透過にする。
 * 2. 透過にした画素の近く（EDGE_BAND_WIDTH 以内）だけ、背景色のにじみを取り除く。
 *    線と背景の間の中間色を「キャラクターの色 + 背景色」の混ざりとみなして、
 *    背景色の分を引き、その割合を半透明にする。
 * 3. その外側（DESPILL_BAND_WIDTH 以内）は、透明度は変えずに背景色の色かぶりだけを取る。
 */
import { DESPILL_BAND_WIDTH, EDGE_BAND_WIDTH } from "./config";

/** ImageData と同じ形。テストで ImageData なしに使えるように型だけ合わせる。 */
export type Pixels = {
  data: Uint8ClampedArray;
  width: number;
  height: number;
};

export type Rgb = readonly [number, number, number];

/** 画像の外周の画素から、背景色を推定する（各チャンネルの中央値）。 */
export function detectBackgroundColor({ data, width, height }: Pixels): Rgb {
  const r: number[] = [];
  const g: number[] = [];
  const b: number[] = [];
  const push = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    if (data[i + 3] === 0) return; // すでに透過の画素は数えない
    r.push(data[i]);
    g.push(data[i + 1]);
    b.push(data[i + 2]);
  };
  for (let x = 0; x < width; x++) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    push(0, y);
    push(width - 1, y);
  }
  if (r.length === 0) return [0, 255, 0];
  return [median(r), median(g), median(b)];
}

/** 背景を透過にした画素データを返す。元のデータは変更しない。 */
export function removeBackground(src: Pixels, background: Rgb, tolerance: number): Pixels {
  const { width, height } = src;
  const data = new Uint8ClampedArray(src.data);
  const count = width * height;
  const [br, bg, bb] = background;
  const tol2 = tolerance * tolerance;

  // 1. 背景色に近い画素を透過にする
  const transparent = new Uint8Array(count);
  for (let p = 0, i = 0; p < count; p++, i += 4) {
    if (data[i + 3] === 0) {
      transparent[p] = 1;
      continue;
    }
    const dr = data[i] - br;
    const dg = data[i + 1] - bg;
    const db = data[i + 2] - bb;
    if (dr * dr + dg * dg + db * db <= tol2) {
      data[i + 3] = 0;
      transparent[p] = 1;
    }
  }

  // 2・3. 輪郭のにじみを取る
  const spill = spillFunction(background);
  if (spill) {
    const bgSpill = spill(br, bg, bb);
    const nearEdge = dilate(transparent, width, height, EDGE_BAND_WIDTH);
    const nearDespill = dilate(transparent, width, height, DESPILL_BAND_WIDTH);
    for (let p = 0, i = 0; p < count; p++, i += 4) {
      if (transparent[p] || !nearDespill[p]) continue;
      const s = spill(data[i], data[i + 1], data[i + 2]);
      if (s <= 0) continue;
      if (!nearEdge[p]) {
        // 背景色で強いチャンネルから、にじみの分を引く
        for (let j = 0; j < 3; j++) if (spill.key[j]) data[i + j] -= s;
        continue;
      }
      const a = 1 - s / bgSpill;
      if (a <= 0.05) {
        data[i + 3] = 0;
        continue;
      }
      // 画素 = a × キャラクターの色 + (1 - a) × 背景色 とみなして、キャラクターの色を戻す
      const k = 1 - a;
      data[i] = (data[i] - k * br) / a;
      data[i + 1] = (data[i + 1] - k * bg) / a;
      data[i + 2] = (data[i + 2] - k * bb) / a;
      data[i + 3] = Math.round(data[i + 3] * a);
    }
  }

  return { data, width, height };
}

/**
 * 背景色の「にじみ量」を測る関数を作る。
 * 背景色で強いチャンネル（緑なら G、マゼンタなら R と B）が、他のチャンネルより
 * どれだけ大きいかを返す。背景が灰色に近く、強いチャンネルがないときは null。
 */
export type SpillFunction = ((r: number, g: number, b: number) => number) & {
  /** 背景色で強いチャンネル（R, G, B の順） */
  key: readonly boolean[];
};

export function spillFunction(background: Rgb): SpillFunction | null {
  const max = Math.max(...background);
  const min = Math.min(...background);
  if (max - min < 64) return null;
  const mid = (max + min) / 2;
  const key = background.map((v) => v >= mid);
  const fn = (r: number, g: number, b: number) => {
    const c = [r, g, b];
    let keyMin = 255;
    let otherMax = 0;
    for (let j = 0; j < 3; j++) {
      if (key[j]) keyMin = Math.min(keyMin, c[j]);
      else otherMax = Math.max(otherMax, c[j]);
    }
    return Math.max(0, keyMin - otherMax);
  };
  return Object.assign(fn, { key });
}

/** 正方形の範囲で mask を広げる（radius px 以内に 1 があれば 1）。 */
function dilate(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  const tmp = new Uint8Array(mask.length);
  const out = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (!mask[row + x]) continue;
      const from = Math.max(0, x - radius);
      const to = Math.min(width - 1, x + radius);
      for (let xx = from; xx <= to; xx++) tmp[row + xx] = 1;
    }
  }
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (!tmp[y * width + x]) continue;
      const from = Math.max(0, y - radius);
      const to = Math.min(height - 1, y + radius);
      for (let yy = from; yy <= to; yy++) out[yy * width + x] = 1;
    }
  }
  return out;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export function rgbToHex([r, g, b]: Rgb): string {
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

export function hexToRgb(hex: string): Rgb {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`色の形式が正しくありません: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
