/**
 * アプリ全体で使う設定値。
 * 要件定義書・テーブル定義書で【確定】した値は、出典の章を添える。
 */

/** 読み込める画像の形式（要件定義書 10章【確定】） */
export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

/** 読み込める画像の最大サイズ：10MB（要件定義書 10章【確定】） */
export const MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024;

/**
 * 背景色とみなす色の許容幅の初期値（テーブル定義書 5.2 `background_tolerance`【確定】）。
 * 値は RGB 空間でのユークリッド距離（0〜441）。
 */
export const DEFAULT_BACKGROUND_TOLERANCE = 30;

/** 許容幅スライダーの上限。これ以上広げるとキャラクター側も消えやすい。 */
export const MAX_BACKGROUND_TOLERANCE = 150;

/**
 * 輪郭のなじませ処理をする幅（px）。
 * 透過にした画素からこの距離以内の画素だけ、背景色のにじみを取り除く。
 * JPEG の圧縮ノイズと、線と背景の間の中間色（アンチエイリアス）を消すため。
 */
export const EDGE_BAND_WIDTH = 2;

/**
 * 背景色の色かぶりだけを取る幅（px）。EDGE_BAND_WIDTH より外側は透明度を変えず、色だけ直す。
 * JPEG は色の情報を粗く持つため、輪郭線の内側数 px まで背景色がにじむ（試作画像では 3〜4px）。
 */
export const DESPILL_BAND_WIDTH = 4;
