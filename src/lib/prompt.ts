/**
 * 画像生成 AI に渡すプロンプト（要件定義書 3.3【確定】）。
 * キャラクターに緑が多い場合に備えて、背景色を青・マゼンタに変えた文面も出す。
 */

export type PromptBackground = "green" | "blue" | "magenta";

export const PROMPT_BACKGROUNDS: Record<
  PromptBackground,
  { label: string; hex: string; colorName: string }
> = {
  green: { label: "緑", hex: "#00FF00", colorName: "緑" },
  blue: { label: "青", hex: "#0000FF", colorName: "青" },
  magenta: { label: "マゼンタ", hex: "#FF00FF", colorName: "マゼンタ" },
};

export function buildPrompt(background: PromptBackground = "green"): string {
  const { hex, colorName } = PROMPT_BACKGROUNDS[background];
  return `添付したキャラクター画像をモデルに、次の条件をすべて守ったイラストを1枚作ってください。

【キャラクター】
- 髪型・服装・配色などの特徴は残し、2〜3頭身のデフォルメキャラにする（頭を大きく、体を短く）
- 体も顔も正面を向いて、まっすぐ立つ（全身）。顔を傾けない
- 手・髪・小物で顔を隠さない
- 服は無地か大きな柄にし、細かい模様を描かない

【顔（最重要）】
- 顔には目・眉・口・鼻を一切描かない。のっぺらぼうにする
- 顔の中は肌の色1色にし、影・頬の赤み・ハイライトも入れない
- 前髪は眉より上で止め、目の位置にかからないようにする

【絵柄】
- 太さが均一な濃いこげ茶の線で描く、フラットなアニメ塗り
- グラデーション・細かい陰影・質感は使わない（影は1段階まで）

【背景と構図】
- 背景は ${hex} の${colorName}一色。模様・床・影・グラデーションを入れない
- キャラクターには背景と同じ${colorName}色を使わない
- キャラクターの輪郭の外側に、白いふちやにじみを付けない
- キャラクターを画像の中央に置き、上下左右に余白をとる（はみ出さない）
- 縦長（2:3）
- 文字・ロゴ・サイン・透かしを入れない`;
}
