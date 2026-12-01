/**
 * ブラウザ内で扱うキャラクターの状態。
 * 列はテーブル定義書 5.2 `characters` に合わせる（MVP は DB を使わないので、必要な列だけ持つ）。
 */
export type Character = {
  /** `characters.name` */
  name: string;
  /** `characters.image_width` */
  imageWidth: number;
  /** `characters.image_height` */
  imageHeight: number;
  /** `characters.background_color`（`#00ff00` 形式） */
  backgroundColor: string;
  /** `characters.background_tolerance` */
  backgroundTolerance: number;
};

/** ファイル名から拡張子を除いて、キャラクター名の初期値にする。 */
export function nameFromFileName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "").trim();
  return base || "キャラクター";
}
