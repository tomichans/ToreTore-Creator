"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { AdjustPanel } from "./adjust-panel";
import { CanvasView, type CanvasMode } from "./canvas-view";
import type { Selection } from "./parts-overlay";
import { StepsPanel } from "./steps-panel";
import { detectBackgroundColor, hexToRgb, removeBackground, rgbToHex } from "@/lib/background";
import { nameFromFileName, type Character } from "@/lib/character";
import { DEFAULT_BACKGROUND_TOLERANCE, DEFAULT_STAGE_COUNTS, NUDGE_STEP, NUDGE_STEP_LARGE } from "@/lib/config";
import { animatedExpression, DEFAULT_EXPRESSION, type Expression } from "@/lib/expression";
import { checkImageFile, decodeImageFile } from "@/lib/image-file";
import { copyGeometry, createDefaultParts, moveAll, movePart, setShape, updatePart, type Parts } from "@/lib/parts";

/** 1画面のエディタ（要件定義書 5章）。左に手順、中央にキャンバス、右に調整パネル。 */
export function Editor() {
  const [source, setSource] = useState<ImageData | null>(null);
  const [character, setCharacter] = useState<Character | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<CanvasMode>("result");
  const [picking, setPicking] = useState(false);
  const [parts, setParts] = useState<Parts | null>(null);
  const [selection, setSelection] = useState<Selection>(null);
  const [linkEyelids, setLinkEyelids] = useState(true);
  const [showParts, setShowParts] = useState(true);
  const [expression, setExpression] = useState<Expression>(DEFAULT_EXPRESSION);
  const [playing, setPlaying] = useState(false);
  const [playTime, setPlayTime] = useState(0);

  // 「動かしてみる」の間は、毎フレーム時間を進めて、まばたきと口パクを足す
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setPlayTime(now - start);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  const shownExpression = useMemo(
    () => (playing ? animatedExpression(expression, playTime, DEFAULT_STAGE_COUNTS.mouthStages) : expression),
    [playing, expression, playTime],
  );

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
      setParts(createDefaultParts(pixels.width, pixels.height));
      setSelection(null);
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

  // 矢印キーで、選んでいるパーツを少しずつ動かす（Shift で大きく）。Esc で選択を外す。
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selection || !showParts) return;
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.key === "Escape") {
        setSelection(null);
        return;
      }
      const step = e.shiftKey ? NUDGE_STEP_LARGE : NUDGE_STEP;
      const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!delta) return;
      e.preventDefault();
      const [dx, dy] = delta;
      setParts((p) =>
        !p ? p : selection === "all" ? moveAll(p, dx, dy) : updatePart(p, selection, (part) => movePart(part, dx, dy), linkEyelids),
      );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selection, showParts, linkEyelids]);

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
        parts={parts}
        expression={shownExpression}
        showParts={showParts}
        onShowPartsChange={setShowParts}
        selection={selection}
        onSelect={setSelection}
        linkEyelids={linkEyelids}
        onPartsChange={setParts}
      />
      <AdjustPanel
        character={character}
        onChange={update}
        onAutoDetect={() => source && update({ backgroundColor: rgbToHex(detectBackgroundColor(source)) })}
        picking={picking}
        onPickingChange={setPicking}
        parts={parts}
        onPartsChange={setParts}
        selection={selection}
        onSelect={(s) => {
          setSelection(s);
          setShowParts(true);
        }}
        linkEyelids={linkEyelids}
        onLinkEyelidsChange={(link) => {
          setLinkEyelids(link);
          // 連動に戻したら、まぶたを目の位置にそろえる
          if (link) setParts((p) => (p ? { ...p, eyelids: copyGeometry(p.eyelids, p.eyes) } : p));
        }}
        onResetParts={() =>
          character &&
          setParts((p) => {
            // 位置と大きさだけを戻し、選んだ形と黒目の色は残す
            let next = createDefaultParts(character.imageWidth, character.imageHeight);
            if (!p) return next;
            for (const type of ["eyes", "eyebrows", "mouth"] as const) {
              if (p[type].style.shape) next = setShape(next, type, p[type].style.shape, true);
            }
            return { ...next, eyes: { ...next.eyes, style: { ...next.eyes.style, irisColor: p.eyes.style.irisColor } } };
          })
        }
        onShapeChange={(type, shapeId) => setParts((p) => (p ? setShape(p, type, shapeId, linkEyelids) : p))}
        onIrisColorChange={(irisColor) =>
          setParts((p) => (p ? { ...p, eyes: { ...p.eyes, style: { ...p.eyes.style, irisColor } } } : p))
        }
        expression={expression}
        onExpressionChange={setExpression}
        playing={playing}
        onPlayingChange={setPlaying}
      />
    </div>
  );
}
