"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button } from "./ui/button";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/config";
import { buildPrompt, PROMPT_BACKGROUNDS, type PromptBackground } from "@/lib/prompt";

type Props = {
  onFile: (file: File) => void;
  loading: boolean;
  error: string | null;
  hasImage: boolean;
  /** 最後の手順（書き出し）の欄 */
  children?: ReactNode;
};

/** 左側：使用手順（要件定義書 3.2） */
export function StepsPanel({ onFile, loading, error, hasImage, children }: Props) {
  const [background, setBackground] = useState<PromptBackground>("green");
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const prompt = buildPrompt(background);

  const copy = async () => {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <aside className="flex h-full flex-col gap-5 overflow-y-auto border-r border-zinc-200 bg-white p-5">
      <header>
        <h1 className="text-lg font-bold">ToreTore Creator</h1>
        <p className="text-xs text-zinc-500">しゃべるキャラクターのパーツ素材を作る</p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold">1. 画像生成 AI で画像を作る</h2>
        <p className="text-xs leading-relaxed text-zinc-600">
          以下のプロンプトをコピーして、モデルにしたいキャラクター画像と一緒に、画像生成 AI（Gemini、ChatGPT）で画像を作ってください。
        </p>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-zinc-600">背景色</span>
          {(Object.keys(PROMPT_BACKGROUNDS) as PromptBackground[]).map((key) => (
            <label key={key} className="flex cursor-pointer items-center gap-1">
              <input
                type="radio"
                name="prompt-background"
                checked={background === key}
                onChange={() => setBackground(key)}
              />
              <span
                className="inline-block size-3 rounded-sm border border-zinc-300"
                style={{ background: PROMPT_BACKGROUNDS[key].hex }}
              />
              {PROMPT_BACKGROUNDS[key].label}
            </label>
          ))}
        </div>
        <p className="text-[11px] text-zinc-500">キャラクターに緑が多いときは、青かマゼンタにしてください。</p>
        <pre className="max-h-56 overflow-y-auto rounded-md bg-zinc-100 p-3 text-[11px] leading-relaxed whitespace-pre-wrap">
          {prompt}
        </pre>
        <Button onClick={copy}>{copied ? "コピーしました" : "プロンプトをコピー"}</Button>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold">2. できた画像を読み込む</h2>
        <p className="text-xs text-zinc-600">PNG・JPEG・WebP、10MB まで。キャンバスにドラッグしても読み込めます。</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = "";
          }}
        />
        <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={loading}>
          {loading ? "読み込み中…" : hasImage ? "別の画像を読み込む" : "画像を選ぶ"}
        </Button>
        {error && (
          <p role="alert" className="rounded-md bg-red-50 p-2 text-xs text-red-700">
            {error}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-1">
        <h2 className="text-sm font-bold">3. 条件を満たしているか確かめる</h2>
        <ul className="list-disc pl-5 text-xs leading-relaxed text-zinc-600">
          <li>顔に目・眉・口・鼻が描かれていない（のっぺらぼう）</li>
          <li>体も顔も正面を向いている</li>
          <li>背景がきれいに透過になっている（右のパネルで調整できます）</li>
        </ul>
      </section>

      <section className="flex flex-col gap-1">
        <h2 className="text-sm font-bold">4. 顔パーツを配置する</h2>
        <ul className="list-disc pl-5 text-xs leading-relaxed text-zinc-600">
          <li>右のパネルで「全体」を選び、顔パーツをまとめて顔の位置に合わせる</li>
          <li>目・まぶた・眉・口を1つずつ選んで、位置と大きさを整える</li>
        </ul>
      </section>

      {children}
    </aside>
  );
}
