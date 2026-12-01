"use client";

import { ExpressionPanel } from "./expression-panel";
import { ShapePicker } from "./shape-picker";
import { Button } from "./ui/button";
import type { Selection } from "./parts-overlay";
import type { Character } from "@/lib/character";
import { MAX_BACKGROUND_TOLERANCE } from "@/lib/config";
import type { Expression } from "@/lib/expression";
import type { ShapedPartType } from "@/lib/shapes";
import {
  boundsOf,
  moveAll,
  PART_LABELS,
  PART_TYPES,
  scaleAll,
  updatePart,
  type Part,
  type Parts,
  type PartType,
} from "@/lib/parts";

type Props = {
  character: Character | null;
  onChange: (patch: Partial<Character>) => void;
  onAutoDetect: () => void;
  picking: boolean;
  onPickingChange: (picking: boolean) => void;
  parts: Parts | null;
  onPartsChange: (parts: Parts) => void;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  linkEyelids: boolean;
  onLinkEyelidsChange: (link: boolean) => void;
  onResetParts: () => void;
  onShapeChange: (type: ShapedPartType, shapeId: string) => void;
  onIrisColorChange: (color: string) => void;
  expression: Expression;
  onExpressionChange: (expression: Expression) => void;
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
};

/** 右側：調整パネル。背景除去の設定、顔パーツの位置・大きさ・形、表情のプレビュー。 */
export function AdjustPanel({
  character,
  onChange,
  onAutoDetect,
  picking,
  onPickingChange,
  parts,
  onPartsChange,
  selection,
  onSelect,
  linkEyelids,
  onLinkEyelidsChange,
  onResetParts,
  onShapeChange,
  onIrisColorChange,
  expression,
  onExpressionChange,
  playing,
  onPlayingChange,
}: Props) {
  return (
    <aside className="flex h-full flex-col gap-5 overflow-y-auto border-l border-zinc-200 bg-white p-5">
      <h2 className="text-sm font-bold">調整</h2>
      {!character ? (
        <p className="text-xs text-zinc-500">画像を読み込むと、ここで調整できます。</p>
      ) : (
        <>
          <section className="flex flex-col gap-1.5">
            <label htmlFor="character-name" className="text-xs font-bold text-zinc-700">
              キャラクター名
            </label>
            <input
              id="character-name"
              value={character.name}
              onChange={(e) => onChange({ name: e.target.value })}
              className="rounded-md border border-zinc-300 px-2 py-1 text-sm"
            />
            <p className="text-[11px] text-zinc-500">
              {character.imageWidth} × {character.imageHeight} px
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-bold text-zinc-700">背景色の除去</h3>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="背景色"
                value={character.backgroundColor}
                onChange={(e) => onChange({ backgroundColor: e.target.value })}
                className="h-8 w-10 cursor-pointer rounded border border-zinc-300"
              />
              <code className="text-xs">{character.backgroundColor}</code>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={onAutoDetect}>
                自動で検出
              </Button>
              <Button
                variant={picking ? "primary" : "secondary"}
                className="flex-1"
                onClick={() => onPickingChange(!picking)}
              >
                {picking ? "やめる" : "画像から選ぶ"}
              </Button>
            </div>

            <label htmlFor="tolerance" className="mt-2 flex items-center justify-between text-xs text-zinc-700">
              <span>許容幅</span>
              <span className="tabular-nums">{character.backgroundTolerance}</span>
            </label>
            <input
              id="tolerance"
              type="range"
              min={0}
              max={MAX_BACKGROUND_TOLERANCE}
              value={character.backgroundTolerance}
              onChange={(e) => onChange({ backgroundTolerance: Number(e.target.value) })}
            />
            <p className="text-[11px] leading-relaxed text-zinc-500">
              背景が残るときは大きく、キャラクターまで消えるときは小さくします。
            </p>
          </section>

          {parts && (
            <PartsSection
              parts={parts}
              onPartsChange={onPartsChange}
              selection={selection}
              onSelect={onSelect}
              linkEyelids={linkEyelids}
              onLinkEyelidsChange={onLinkEyelidsChange}
              onReset={onResetParts}
            />
          )}
          {parts && <ShapePicker parts={parts} onShapeChange={onShapeChange} onIrisColorChange={onIrisColorChange} />}
          {parts && (
            <ExpressionPanel
              expression={expression}
              onChange={onExpressionChange}
              playing={playing}
              onPlayingChange={onPlayingChange}
            />
          )}
        </>
      )}
    </aside>
  );
}

function PartsSection({
  parts,
  onPartsChange,
  selection,
  onSelect,
  linkEyelids,
  onLinkEyelidsChange,
  onReset,
}: {
  parts: Parts;
  onPartsChange: (parts: Parts) => void;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  linkEyelids: boolean;
  onLinkEyelidsChange: (link: boolean) => void;
  onReset: () => void;
}) {
  const choices: [Exclude<Selection, null>, string][] = [["all", "全体"], ...PART_TYPES.map((t) => [t, PART_LABELS[t]] as [PartType, string])];
  const edit = (type: PartType, patch: Partial<Part>) =>
    onPartsChange(updatePart(parts, type, (p) => ({ ...p, ...patch }), linkEyelids));

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-bold text-zinc-700">顔パーツの配置</h3>
      <p className="text-[11px] leading-relaxed text-zinc-500">
        キャンバスの枠をドラッグして動かします。角のつまみで大きさ、外側の丸いつまみで左右の間隔を変えます。矢印キーで 1px ずつ（Shift で 10px）動かせます。
      </p>
      <div className="grid grid-cols-5 gap-1">
        {choices.map(([value, label]) => (
          <button
            key={value}
            onClick={() => onSelect(selection === value ? null : value)}
            className={`rounded-md border px-1 py-1 text-xs ${selection === value ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 hover:bg-zinc-100"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="flex cursor-pointer items-center gap-1.5 text-xs text-zinc-700">
        <input type="checkbox" checked={linkEyelids} onChange={(e) => onLinkEyelidsChange(e.target.checked)} />
        まぶたを目と一緒に動かす
      </label>

      {selection === "all" && <AllFields parts={parts} onPartsChange={onPartsChange} />}
      {selection && selection !== "all" && (
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="中心 x" value={parts[selection].x} onChange={(x) => edit(selection, { x })} />
          <NumberField label="中心 y" value={parts[selection].y} onChange={(y) => edit(selection, { y })} />
          <NumberField label="幅" value={parts[selection].width} min={4} onChange={(width) => edit(selection, { width })} />
          <NumberField label="高さ" value={parts[selection].height} min={4} onChange={(height) => edit(selection, { height })} />
          {parts[selection].spacing !== null && (
            <NumberField
              label="左右の間隔"
              value={parts[selection].spacing!}
              min={0}
              onChange={(spacing) => edit(selection, { spacing })}
            />
          )}
        </div>
      )}
      {!selection && <p className="text-[11px] text-zinc-500">パーツを選ぶと、数値でも調整できます。</p>}

      <Button variant="ghost" className="self-start text-xs" onClick={onReset}>
        初期位置に戻す
      </Button>
    </section>
  );
}

/** 「全体」を選んだとき：まとめて動かす・拡大縮小する */
function AllFields({ parts, onPartsChange }: { parts: Parts; onPartsChange: (parts: Parts) => void }) {
  const b = boundsOf(parts);
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  return (
    <div className="grid grid-cols-2 gap-2">
      <NumberField label="中心 x" value={cx} onChange={(x) => onPartsChange(moveAll(parts, x - cx, 0))} />
      <NumberField label="中心 y" value={cy} onChange={(y) => onPartsChange(moveAll(parts, 0, y - cy))} />
      <NumberField
        label="全体の幅"
        value={b.width}
        min={10}
        onChange={(w) => b.width > 0 && onPartsChange(scaleAll(parts, w / b.width, { x: cx, y: cy }))}
      />
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex flex-col gap-0.5 text-[11px] text-zinc-600">
      {label}
      <input
        type="number"
        value={Math.round(value)}
        min={min}
        step={1}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (e.target.value !== "" && Number.isFinite(v)) onChange(min === undefined ? v : Math.max(min, v));
        }}
        className="rounded-md border border-zinc-300 px-2 py-1 text-sm tabular-nums"
      />
    </label>
  );
}
