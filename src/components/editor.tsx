"use client";

import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { AdjustPanel } from "./adjust-panel";
import { CanvasView, type CanvasMode } from "./canvas-view";
import { StepsPanel } from "./steps-panel";
import { detectBackgroundColor, hexToRgb, removeBackground, rgbToHex } from "@/lib/background";
import { nameFromFileName, type Character } from "@/lib/character";
import { DEFAULT_BACKGROUND_TOLERANCE } from "@/lib/config";
import { checkImageFile, decodeImageFile } from "@/lib/image-file";

/** 1画面のエディタ（要件定義書 5章）。左に手順、中央にキャンバス、右に調整パネル。 */
export function Editor() {
  const [source, setSource] = useState<ImageData | null>(null);
  const [character, setCharacter] = useState<Character | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<CanvasMode>("result");
  const [picking, setPicking] = useState(false);

  const loadFile = useCallback(async (file: File) => {
    const check = checkImageFile(file);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const pixels = await decodeImageFile(file);
      setSource(pixels);
      setCharacter({
        name: nameFromFileName(file.name),
        imageWidth: pixels.width,
        imageHeight: pixels.height,
        backgroundColor: rgbToHex(detectBackgroundColor(pixels)),
        backgroundTolerance: DEFAULT_BACKGROUND_TOLERANCE,
      });
      setMode("result");
      setPicking(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "画像を読み込めませんでした。");
    } finally {
      setLoading(false);
    }
  }, []);

  const update = useCallback((patch: Partial<Character>) => {
    setCharacter((c) => (c ? { ...c, ...patch } : c));
  }, []);

  // スライダーを動かしている間も操作が重くならないように、背景除去は遅らせて計算する
  const backgroundColor = useDeferredValue(character?.backgroundColor);
  const tolerance = useDeferredValue(character?.backgroundTolerance);
  const result = useMemo(() => {
    if (!source || backgroundColor === undefined || tolerance === undefined) return null;
    return removeBackground(source, hexToRgb(backgroundColor), tolerance);
  }, [source, backgroundColor, tolerance]);

  const pickColor = useCallback(
    (x: number, y: number) => {
      if (!source) return;
      const i = (y * source.width + x) * 4;
      const d = source.data;
      update({ backgroundColor: rgbToHex([d[i], d[i + 1], d[i + 2]]) });
      setPicking(false);
    },
    [source, update],
  );

  return (
    <div className="grid h-full grid-cols-[340px_1fr_300px]">
      <StepsPanel onFile={loadFile} loading={loading} error={error} hasImage={!!source} />
      <CanvasView
        source={source}
        result={result}
        mode={mode}
        onModeChange={setMode}
        picking={picking}
        onPick={pickColor}
        onFile={loadFile}
      />
      <AdjustPanel
        character={character}
        onChange={update}
        onAutoDetect={() => source && update({ backgroundColor: rgbToHex(detectBackgroundColor(source)) })}
        picking={picking}
        onPickingChange={setPicking}
      />
    </div>
  );
}
