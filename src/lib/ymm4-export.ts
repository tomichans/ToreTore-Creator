/**
 * ゆっくりMovieMaker4「動く立ち絵」向けの書き出し（要件定義書 6.1【確定】）。
 * ここでは「どのファイルに、どの状態のパーツを描くか」の一覧だけを作る（描画は src/lib/export-zip.ts）。
 *
 * キャラクター名/
 *   体/体.png
 *   眉/眉_+00.png …        （角度ごとに1ファイル）
 *   目/目_中央.png         （開）
 *   目/目_中央.1.png       （中間）
 *   目/目_中央.0.png       （閉）
 *   目/目_右.png …         （黒目の位置ごとに同じ組）
 *   口/口.png              （全開）
 *   口/口.1.png …          （中間）
 *   口/口.0.png            （閉）
 */
import { DEFAULT_STAGE_COUNTS, MAX_EXPORT_STAGES, MIN_EXPORT_STAGES, YMM4_MIDDLE_FRAME_ORDER } from "./config";
import { eyelidStages, GAZE_POSITIONS, mouthStages, normalizeAngle, type GazePosition } from "./expression";

/** 書き出しの設定。テーブル定義書 5.4 `exports.settings` の中身（段階の数）に当たる。 */
export type ExportSettings = {
  /** 黒目の位置。位置ごとに目の組（開・中間・閉）を書き出す */
  gazePositions: GazePosition[];
  /** まぶたの段階の数（開・閉を含む） */
  eyelidStages: number;
  /** 眉の角度（度）。角度ごとに1ファイル */
  eyebrowAngles: number[];
  /** 口の段階の数（閉・全開を含む） */
  mouthStages: number;
};

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  gazePositions: [...GAZE_POSITIONS],
  eyelidStages: DEFAULT_STAGE_COUNTS.eyelidStages,
  eyebrowAngles: [...DEFAULT_STAGE_COUNTS.eyebrowAngles],
  mouthStages: DEFAULT_STAGE_COUNTS.mouthStages,
};

/** 1ファイルに描くもの */
export type ExportLayer =
  | { kind: "body" }
  | { kind: "eyes"; gazeX: number; gazeY: number; eyelidOpen: number }
  | { kind: "eyebrows"; angle: number }
  | { kind: "mouth"; open: number };

export type ExportFrame = {
  /** ZIP の中のパス（`キャラクター名/目/目_中央.png` など） */
  path: string;
  layer: ExportLayer;
};

export type MiddleFrameOrder = "fromClosed" | "fromOpen";

/** YMM4 が使うフォルダ名（要件定義書 6.1）。「髪」「顔色」「他」「後」は使わない */
export const YMM4_FOLDERS = { body: "体", eyebrows: "眉", eyes: "目", mouth: "口" } as const;

/**
 * 開き具合（0＝閉 〜 1＝開）の一覧に、YMM4 のファイル名の末尾を割り当てる。
 * 最も開いた値が `""`（番号なし）、最も閉じた値が `.0`、その間が `.1`、`.2`…。
 */
export function blinkSuffixes(values: number[], order: MiddleFrameOrder = YMM4_MIDDLE_FRAME_ORDER): { suffix: string; value: number }[] {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  if (sorted.length < 2) throw new Error("開と閉の2段階以上が必要です。");
  const closed = sorted[0];
  const open = sorted[sorted.length - 1];
  const middles = sorted.slice(1, -1);
  if (order === "fromOpen") middles.reverse();
  return [
    { suffix: "", value: open },
    ...middles.map((value, i) => ({ suffix: `.${i + 1}`, value })),
    { suffix: ".0", value: closed },
  ];
}

/** 眉のファイル名（`眉_+00`、`眉_-15`、`眉_+180`）。角度は整数にしておく（ファイル名に「.」を入れないため） */
export function eyebrowFileName(angle: number): string {
  const a = Math.round(angle);
  const sign = a < 0 ? "-" : "+";
  return `眉_${sign}${String(Math.abs(a)).padStart(2, "0")}`;
}

/**
 * フォルダ名・ファイル名に使えない文字を除く。
 * Windows で使えない文字と「.」（YMM4 は拡張子の前に「.」があると一覧に出さない、要件定義書 6.1）を `_` にする。
 */
export function safeName(name: string, fallback: string): string {
  const s = name.replace(/[\\/:*?"<>|.\u0000-\u001f]/g, "_").trim();
  return s || fallback;
}

/** 設定の誤り。正しければ空の配列 */
export function validateSettings(s: ExportSettings): string[] {
  const errors: string[] = [];
  const stageOk = (n: number) => Number.isInteger(n) && n >= MIN_EXPORT_STAGES && n <= MAX_EXPORT_STAGES;
  if (s.gazePositions.length === 0) errors.push("黒目の位置を1つ以上選んでください。");
  const labels = s.gazePositions.map((g) => safeName(g.label, g.id));
  if (new Set(labels).size !== labels.length) errors.push("黒目の位置の名前が重なっています。");
  if (!stageOk(s.eyelidStages)) errors.push(`まぶたの段階は ${MIN_EXPORT_STAGES}〜${MAX_EXPORT_STAGES} にしてください。`);
  if (!stageOk(s.mouthStages)) errors.push(`口の段階は ${MIN_EXPORT_STAGES}〜${MAX_EXPORT_STAGES} にしてください。`);
  if (s.eyebrowAngles.length === 0) errors.push("眉の角度を1つ以上入れてください。");
  return errors;
}

/**
 * 眉の角度の入力（`-30, -15, 0, 15, 30` など）を読む。
 * 区切りはカンマ・読点・空白。全角の数字や符号でもよい。整数に丸め、-180〜180 にそろえ、重なりを除いて小さい順に並べる。
 * 数でないものが入っていたら null。
 */
export function parseAngles(text: string): number[] | null {
  const tokens = text
    .normalize("NFKC") // 全角の数字・符号・カンマを半角にする
    .replace(/[−ー]/g, "-")
    .split(/[,、\s]+/)
    .filter(Boolean);
  const values = tokens.map(Number);
  if (values.some((v) => !Number.isFinite(v))) return null;
  return [...new Set(values.map((v) => normalizeAngle(Math.round(v)) + 0))].sort((a, b) => a - b);
}

/** 書き出すファイルの一覧を作る。 */
export function planYmm4Export(characterName: string, settings: ExportSettings, order: MiddleFrameOrder = YMM4_MIDDLE_FRAME_ORDER): ExportFrame[] {
  const errors = validateSettings(settings);
  if (errors.length > 0) throw new Error(errors.join("\n"));
  const root = safeName(characterName, "キャラクター");
  const f = YMM4_FOLDERS;
  const frames: ExportFrame[] = [{ path: `${root}/${f.body}/体.png`, layer: { kind: "body" } }];

  for (const angle of settings.eyebrowAngles) {
    frames.push({ path: `${root}/${f.eyebrows}/${eyebrowFileName(angle)}.png`, layer: { kind: "eyebrows", angle: Math.round(angle) } });
  }

  const lids = blinkSuffixes(eyelidStages(settings.eyelidStages), order);
  for (const g of settings.gazePositions) {
    const base = `目_${safeName(g.label, g.id)}`;
    for (const { suffix, value } of lids) {
      frames.push({ path: `${root}/${f.eyes}/${base}${suffix}.png`, layer: { kind: "eyes", gazeX: g.x, gazeY: g.y, eyelidOpen: value } });
    }
  }

  for (const { suffix, value } of blinkSuffixes(mouthStages(settings.mouthStages), order)) {
    frames.push({ path: `${root}/${f.mouth}/口${suffix}.png`, layer: { kind: "mouth", open: value } });
  }
  return frames;
}
