import { ellipse, type EyebrowShape } from "./types";

/** 眉の形の一覧。並び順がパネルの並び順になる。 */
export const EYEBROW_SHAPES: readonly EyebrowShape[] = [
  {
    id: "arch",
    label: "細アーチ",
    viewBox: [-28, -8, 56, 16],
    layers: [{ d: "M-26,6 Q-6,-10 26,0", stroke: 1.3 }],
  },
  {
    id: "bar",
    label: "横棒",
    viewBox: [-28, -6, 56, 12],
    layers: [{ d: "M-22,-4 L22,-4 A4,4 0 0,1 22,4 L-22,4 A4,4 0 0,1 -22,-4Z", fill: "line" }],
  },
  {
    id: "geji",
    label: "げじまゆ",
    viewBox: [-32, -15, 64, 26],
    layers: [
      {
        d: "M-30,6 L-28,-6 L-22,-2 L-18,-12 L-12,-5 L-6,-14 L0,-6 L6,-14 L12,-6 L18,-12 L22,-4 L28,-9 L31,2 Q32,9 26,9 L-26,10 Q-31,10 -30,6Z",
        fill: "line",
        stroke: 0.7,
      },
    ],
  },
  {
    id: "maro",
    label: "まろまゆ",
    viewBox: [-28, -10, 56, 20],
    layers: [{ d: ellipse(0, 0, 12, 8), fill: "line" }],
  },
];
