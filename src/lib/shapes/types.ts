/**
 * パーツの形の定義（要件定義書 4.1）。
 * 形は SVG のパス文字列で書き、各形が持つ座標の箱（viewBox）を、パーツの枠（位置・大きさ）に合わせて伸び縮みさせて描く。
 * 線の太さは伸び縮みさせず、パーツの線の太さ（`style.lineWidth`）に倍率をかけて決める。
 */

/** 形の座標の箱：[左端 x, 上端 y, 幅, 高さ] */
export type ViewBox = readonly [number, number, number, number];

/**
 * 塗りの色。`"line"` はパーツの線の色、`"iris"` / `"irisLight"` / `"irisDark"` は黒目の色とその明暗。
 * それ以外は色の文字列そのもの。
 */
export type Paint = "line" | "iris" | "irisLight" | "irisDark" | (string & {});

/** 描く図形1つ分 */
export type Layer = {
  d: string;
  fill?: Paint;
  /** 線の太さ（style.lineWidth に対する倍率）。省略すると線を引かない */
  stroke?: number;
  /** 線の色。省略するとパーツの線の色 */
  strokeColor?: Paint;
  opacity?: number;
};

export type ShapeBase = {
  id: string;
  /** 画面に出す名前 */
  label: string;
  viewBox: ViewBox;
};

/** 目の形。右側（画面の右）の目として書き、左の目は左右反転して描く。 */
export type EyeShape = ShapeBase & {
  /** 目の輪郭。白目と黒目はこの内側だけに描く */
  outline: string;
  /** まぶたが動く範囲（上端と下端の y） */
  top: number;
  bottom: number;
  /** 黒目が動く幅（目線が端のときのずれ） */
  rangeX: number;
  rangeY: number;
  /** 「開」のときの開き具合（0〜1）。ジト目のように、開いていても半分閉じた形にするときは 1 未満 */
  maxOpen: number;
  /** 黒目。原点が黒目の中心。左右反転はしない（ハイライトの向きをそろえるため） */
  pupil: Layer[];
  /** 黒目の色の初期値 */
  defaultIris: string;
  /** 輪郭の線の太さ（倍率）。0 なら引かない */
  outlineWidth: number;
  /** 上まぶたの線の太さ（倍率） */
  lidWidth: number;
  /** 閉じた目の線 */
  closed: string;
  /** まぶたの線の傾き（x が 1 増えたときの y の変化）。つり目は外側が上がるので負 */
  lidSlope?: number;
  /** まつ毛。lidY はまぶたの線の y */
  lashes?: { open: (lidY: number) => string; closed: string };
  /** 白目を描かず、黒目だけの目（点目）。目線に合わせて輪郭ごと動く */
  dotOnly?: boolean;
};

/** 口の形。o は開き具合（0 = 閉、1 = 全開）。下の段階は自動で作る。 */
export type MouthShape = ShapeBase & {
  layers: (o: number) => Layer[];
};

/** 眉の形。右側の眉として書き、左の眉は左右反転して描く。形は変えずに回すだけ。 */
export type EyebrowShape = ShapeBase & {
  layers: Layer[];
};

/** 楕円のパス */
export function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx},${cy} A${rx},${ry} 0 1,0 ${cx + rx},${cy} A${rx},${ry} 0 1,0 ${cx - rx},${cy}Z`;
}

/** 形の縦横比（高さ ÷ 幅） */
export function aspectOf(shape: ShapeBase): number {
  return shape.viewBox[3] / shape.viewBox[2];
}
