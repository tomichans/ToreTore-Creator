"use client";

import { Button } from "./ui/button";
import type { Character } from "@/lib/character";
import { MAX_BACKGROUND_TOLERANCE } from "@/lib/config";

type Props = {
  character: Character | null;
  onChange: (patch: Partial<Character>) => void;
  onAutoDetect: () => void;
  picking: boolean;
  onPickingChange: (picking: boolean) => void;
};

/** 右側：調整パネル。スライス1では背景除去の設定だけ。 */
export function AdjustPanel({ character, onChange, onAutoDetect, picking, onPickingChange }: Props) {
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

          <section className="flex flex-col gap-1 text-zinc-400">
            <h3 className="text-xs font-bold">パーツ（目・まぶた・眉・口）</h3>
            <p className="text-[11px]">次のスライスで追加します。</p>
          </section>
        </>
      )}
    </aside>
  );
}
