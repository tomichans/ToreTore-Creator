/**
 * 表情の状態（要件定義書 4章）：黒目の位置、まぶたの開き、眉の角度、口の開き。
 * プレビューでは連続した値で動かし、書き出し（スライス4）では下の段階の値を使う。
 */

export type Expression = {
  /** 目線：-1（左）〜 1（右）。左右は画面から見た向き */
  gazeX: number;
  /** 目線：-1（上）〜 1（下） */
  gazeY: number;
  /** まぶたの開き：0（閉）〜 1（開） */
  eyelidOpen: number;
  /** 眉の角度（度）：-180〜180。+ は外側が上がる向き（怒り顔）、- は外側が下がる向き（困り顔） */
  eyebrowAngle: number;
  /** 口の開き：0（閉）〜 1（全開） */
  mouthOpen: number;
};

export const DEFAULT_EXPRESSION: Expression = {
  gazeX: 0,
  gazeY: 0,
  eyelidOpen: 1,
  eyebrowAngle: 0,
  mouthOpen: 0,
};

/**
 * 黒目の位置の1つ分。書き出しでは label がファイル名に入る（`目_中央.png` など、要件定義書 6.1）。
 * x, y は Expression の gazeX, gazeY と同じ向きと範囲（-1〜1）。
 */
export type GazePosition = { id: string; label: string; x: number; y: number };

/**
 * 黒目の位置（要件定義書 4章の初期値：中央・上・下・左・右）。
 * スライス5（4.2 案A）で細かい位置を足すときは、この形の要素を増やせばよい。
 */
export const GAZE_POSITIONS: readonly GazePosition[] = [
  { id: "center", label: "中央", x: 0, y: 0 },
  { id: "up", label: "上", x: 0, y: -1 },
  { id: "down", label: "下", x: 0, y: 1 },
  { id: "left", label: "左", x: -1, y: 0 },
  { id: "right", label: "右", x: 1, y: 0 },
];

/** まぶたの段階の開き具合。開いた側から並べる（3段階なら 開・半目・閉 = 1, 0.5, 0）。 */
export function eyelidStages(count: number): number[] {
  return evenSteps(count).reverse();
}

/** 口の段階の開き具合。閉じた側から並べる（4段階なら 閉・小・中・全開 = 0, 1/3, 2/3, 1）。 */
export function mouthStages(count: number): number[] {
  return evenSteps(count);
}

/** 0〜1 を count 個に等分した値（両端を含む）。2 未満は 2 として扱う。 */
function evenSteps(count: number): number[] {
  const n = Math.max(2, Math.floor(count));
  return Array.from({ length: n }, (_, i) => i / (n - 1));
}

/** 角度を -180 より大きく 180 以下にそろえる。 */
export function normalizeAngle(deg: number): number {
  const a = ((((deg + 180) % 360) + 360) % 360) - 180;
  return a === -180 ? 180 : a;
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** 「動かしてみる」で、しゃべっている間の口の段階を切り替える間隔（ms） */
const TALK_STEP_MS = 120;
/** しゃべる時間とお休みの時間（ms） */
const TALK_MS = 2400;
const PAUSE_MS = 900;
/** まばたきの間隔と、1回のまばたきの各コマの長さ（ms） */
const BLINK_INTERVAL_MS = 3200;
const BLINK_FRAME_MS = 70;

/**
 * 「動かしてみる」のときの表情。base（パネルで決めた表情）に、まばたきと口パクを足す。
 * 口は書き出しと同じ段階（stageCount）だけを使う。
 */
export function animatedExpression(base: Expression, timeMs: number, mouthStageCount: number): Expression {
  const t = Math.max(0, timeMs);

  // まばたき：半目 → 閉 → 半目 → 元の開き
  const phase = t % BLINK_INTERVAL_MS;
  const blinkFrame = Math.floor(phase / BLINK_FRAME_MS);
  const eyelidOpen = blinkFrame === 1 ? 0 : blinkFrame === 0 || blinkFrame === 2 ? base.eyelidOpen * 0.5 : base.eyelidOpen;

  // 口パク：しゃべっている間は段階を不規則に切り替え、お休みの間は閉じる
  const stages = mouthStages(mouthStageCount);
  const cycle = t % (TALK_MS + PAUSE_MS);
  let mouthOpen = 0;
  if (cycle < TALK_MS) {
    const step = Math.floor(t / TALK_STEP_MS);
    mouthOpen = stages[hash(step) % stages.length];
  }
  return { ...base, eyelidOpen, mouthOpen };
}

/** 決まった順番で散らばる整数（同じ step には同じ値を返す） */
function hash(n: number): number {
  const x = Math.imul(n + 1, 2654435761);
  return (x ^ (x >>> 13)) >>> 0;
}
