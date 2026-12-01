/**
 * 2次元のアフィン変換。並びは Canvas / DOMMatrix と同じ [a, b, c, d, e, f]。
 * x' = a*x + c*y + e、y' = b*x + d*y + f
 */
export type Affine = readonly [number, number, number, number, number, number];

export const IDENTITY: Affine = [1, 0, 0, 1, 0, 0];

/** m・n（n を先に、m を後にかける） */
export function multiply(m: Affine, n: Affine): Affine {
  const [a1, b1, c1, d1, e1, f1] = m;
  const [a2, b2, c2, d2, e2, f2] = n;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
}

/** 左から順にかける：compose(A, B, C) は A・B・C（C を最初に適用） */
export function compose(...ms: Affine[]): Affine {
  return ms.reduce((acc, m) => multiply(acc, m), IDENTITY);
}

export const translate = (x: number, y: number): Affine => [1, 0, 0, 1, x, y];
export const scale = (sx: number, sy = sx): Affine => [sx, 0, 0, sy, 0, 0];

/** 度で回す。Canvas の座標（y が下向き）では、正の角度が時計回り。 */
export function rotate(deg: number): Affine {
  const r = (deg * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  return [cos, sin, -sin, cos, 0, 0];
}

export function apply(m: Affine, p: { x: number; y: number }): { x: number; y: number } {
  return { x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] };
}
