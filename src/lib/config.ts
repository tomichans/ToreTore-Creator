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

/**
 * 書き出すときの段階の数の初期値（要件定義書 4章【確定】）。
 * アプリ内で変えられるようにする（調整の UI はスライス3・4で追加する）。
 */
export const DEFAULT_STAGE_COUNTS = {
  /** 黒目の位置：中央・上・下・左・右 */
  pupilPositions: 5,
  /** まぶた：開・半目・閉 */
  eyelidStages: 3,
  /** 眉の角度：-30°・-15°・0°・+15°・+30° */
  eyebrowAngles: [-30, -15, 0, 15, 30],
  /** 口：閉・小・中・全開 */
  mouthStages: 4,
} as const;

/**
 * パーツの初期配置に使う、顔の範囲の目安（画像の幅・高さに対する割合）。
 * 2〜3頭身・正面・全身の画像（要件定義書 3.1）で、顔がだいたいこのあたりに来る想定。
 * 試作画像（Gemini、848×1264）の顔の位置から決めた。
 * AI による位置の提案（スライス6）ができたら、そちらの `face_box` を使う。
 */
export const DEFAULT_FACE_BOX_RATIO = {
  centerX: 0.5,
  centerY: 0.28,
  width: 0.34,
  height: 0.25,
} as const;

/**
 * 顔の範囲に対する、各パーツの初期位置と大きさ（顔の幅・高さに対する割合）。
 * y は顔の上端からの割合。spacing は左右のパーツの中心どうしの距離（顔の幅に対する割合）。
 * 高さは形の縦横比から決める（src/lib/parts.ts `createDefaultParts`）。
 * 口の枠は全開の口が入る大きさなので、閉じた口は枠の上のほうに描かれる。
 */
export const DEFAULT_PART_LAYOUT = {
  eyes: { y: 0.55, width: 0.15, spacing: 0.42 },
  eyelids: { y: 0.55, width: 0.15, spacing: 0.42 },
  eyebrows: { y: 0.36, width: 0.18, spacing: 0.42 },
  mouth: { y: 0.84, width: 0.16 },
} as const;

/** 初期の形（src/lib/shapes の id） */
export const DEFAULT_SHAPES = {
  eyes: "round",
  eyebrows: "arch",
  mouth: "smile",
} as const;

/** パーツの線の色の初期値。プロンプトの「濃いこげ茶の線」（要件定義書 3.3）に合わせる。 */
export const DEFAULT_LINE_COLOR = "#3b2418";

/** 線の太さの初期値（画像の幅に対する割合）。 */
export const DEFAULT_LINE_WIDTH_RATIO = 0.006;

/** パーツの幅・高さの最小値（px）。これより小さくするとつかめなくなる。 */
export const MIN_PART_SIZE = 4;

/** 矢印キーでパーツを動かす量（px）。Shift を押しているときは大きく動かす。 */
export const NUDGE_STEP = 1;
export const NUDGE_STEP_LARGE = 10;

/**
 * 書き出しの段階の数として選べる範囲（まぶた・口）。
 * 下限 2 は「開」と「閉」。上限は、書き出す枚数が増えすぎないようにするための目安。
 */
export const MIN_EXPORT_STAGES = 2;
export const MAX_EXPORT_STAGES = 8;

/**
 * YMM4 の中間フレームの番号（`.1`、`.2`…）を、どちらの側から振るか（要件定義書 6.1）。
 * - "fromClosed"：閉じた側から（`.1` が最も閉じに近い）
 * - "fromOpen"：開いた側から（`.1` が最も開きに近い）
 * TODO(未決定): 要件定義書 6.1・第12章。YMM4 に読み込んで確かめるまでの仮置き。
 * 資料（4.2.1）では閉じた側からと読めるので、そちらにしている。
 */
export const YMM4_MIDDLE_FRAME_ORDER: "fromClosed" | "fromOpen" = "fromClosed";
