import type { Layer, MouthShape } from "./types";

/** 口の中と舌の色 */
const INSIDE = "#8c2f2f";
const TONGUE = "#f08a8a";
const LIP = "#e8707a";

/** 口の形の一覧。並び順がパネルの並び順になる。 */
export const MOUTH_SHAPES: readonly MouthShape[] = [
  {
    id: "smile",
    label: "にっこり",
    viewBox: [-26, -6, 52, 44],
    layers: (o) => {
      if (o <= 0) return [{ d: "M-24,-4 Q0,16 24,-4", stroke: 1.5 }];
      const d = 6 + 30 * o;
      return [
        { d: `M-24,-2 L24,-2 Q22,${d} 0,${d} Q-22,${d} -24,-2Z`, fill: INSIDE, stroke: 1.5 },
        { d: `M-12,${d - 2} Q0,${d * 0.45} 12,${d - 2} Q0,${d + 1} -12,${d - 2}Z`, fill: TONGUE },
      ];
    },
  },
  {
    id: "kemono",
    label: "獣の口",
    viewBox: [-28, -18, 56, 60],
    layers: (o) => {
      const d = 6 + 30 * o;
      const open: Layer[] =
        o <= 0
          ? []
          : [
              { d: `M-14,4 Q-16,${4 + d} 0,${4 + d} Q16,${4 + d} 14,4 Q0,10 -14,4Z`, fill: INSIDE, stroke: 1.2 },
              {
                d: `M-9,${4 + d * 0.65} Q0,${4 + d * 0.45} 9,${4 + d * 0.65} Q8,${3 + d} 0,${3 + d} Q-8,${3 + d} -9,${4 + d * 0.65}Z`,
                fill: TONGUE,
              },
            ];
      return [
        ...open,
        { d: "M-26,-2 Q-13,14 0,2 Q13,14 26,-2", stroke: 1.5 },
        { d: "M0,2 L0,-10", stroke: 1.3 },
        { d: "M-6,-16 L6,-16 L0,-9Z", fill: "#6b3f22", stroke: 0.8 },
      ];
    },
  },
  {
    id: "henoji",
    label: "への字",
    viewBox: [-28, -12, 56, 60],
    layers: (o) => {
      if (o <= 0) return [{ d: "M-26,8 Q0,-12 26,8", stroke: 1.5 }];
      const d = 34 * o;
      const layers: Layer[] = [
        { d: `M-26,8 Q0,-12 26,8 Q14,${10 + d} 0,${10 + d} Q-14,${10 + d} -26,8Z`, fill: INSIDE, stroke: 1.5 },
      ];
      if (o > 0.5) layers.push({ d: `M-12,${6 + d} Q0,${d - 4} 12,${6 + d} Q0,${10 + d} -12,${6 + d}Z`, fill: TONGUE });
      return layers;
    },
  },
  {
    id: "lips",
    label: "唇付き",
    viewBox: [-27, -12, 54, 58],
    layers: (o) => {
      const d = 30 * o;
      const open: Layer[] =
        o <= 0
          ? []
          : [
              { d: `M-24,0 Q0,-4 24,0 Q14,${d + 4} 0,${d + 4} Q-14,${d + 4} -24,0Z`, fill: "#6e2228" },
              {
                d: `M-17,1 Q0,-2 17,1 L15,${Math.min(7, d * 0.4)} Q0,${Math.min(5, d * 0.3)} -15,${Math.min(7, d * 0.4)}Z`,
                fill: "#ffffff",
              },
            ];
      return [
        ...open,
        { d: "M-25,0 Q-14,-12 -5,-9 Q0,-6 5,-9 Q14,-12 25,0 Q0,2 -25,0Z", fill: LIP, stroke: 1 },
        { d: `M-22,${d + 1} Q0,${d + 2} 22,${d + 1} Q12,${d + 14} 0,${d + 14} Q-12,${d + 14} -22,${d + 1}Z`, fill: LIP, stroke: 1 },
        { d: `M-6,${d + 6} Q0,${d + 5} 6,${d + 6}`, stroke: 0.8, strokeColor: "#ffffff", opacity: 0.8 },
      ];
    },
  },
  {
    id: "sankaku",
    label: "さんかく",
    viewBox: [-24, -16, 48, 40],
    layers: (o) => {
      if (o <= 0) return [{ d: "M-10,2 L10,2", stroke: 1.5 }];
      const w = 8 + 14 * o;
      const h = 10 + 26 * o;
      return [{ d: `M0,${-h / 2 + 4} L${w},${h / 2 + 4} L${-w},${h / 2 + 4}Z`, fill: INSIDE, stroke: 1.5 }];
    },
  },
];
