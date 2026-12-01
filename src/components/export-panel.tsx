"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { MAX_EXPORT_STAGES, MIN_EXPORT_STAGES } from "@/lib/config";
import { GAZE_POSITIONS } from "@/lib/expression";
import { parseAngles, planYmm4Export, validateSettings, type ExportSettings } from "@/lib/ymm4-export";

type Props = {
  settings: ExportSettings;
  onChange: (settings: ExportSettings) => void;
  characterName: string;
  /** 画像とパーツがそろっていて、書き出せる状態か */
  ready: boolean;
  /** 書き出し中の進み具合（書き出していないときは null） */
  progress: { done: number; total: number } | null;
  onExport: () => void;
};

/** 書き出し（要件定義書 6章）：段階の数の設定と、YMM4「動く立ち絵」向け ZIP のダウンロード */
export function ExportPanel({ settings, onChange, characterName, ready, progress, onExport }: Props) {
  const [anglesText, setAnglesText] = useState(settings.eyebrowAngles.join(", "));
  const [anglesError, setAnglesError] = useState(false);
  const errors = validateSettings(settings);
  const count = errors.length === 0 ? planYmm4Export(characterName, settings).length : 0;
  const exporting = progress !== null;

  const toggleGaze = (id: string) => {
    const on = settings.gazePositions.some((g) => g.id === id);
    // 並び順は GAZE_POSITIONS の順にそろえる
    const gazePositions = GAZE_POSITIONS.filter((g) => (g.id === id ? !on : settings.gazePositions.some((s) => s.id === g.id)));
    onChange({ ...settings, gazePositions });
  };

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-bold">5. 素材を書き出す</h2>
      <p className="text-xs leading-relaxed text-zinc-600">
        ゆっくりMovieMaker4 の「動く立ち絵」の形式で、透過 PNG を ZIP にまとめます。展開したフォルダを YMM4 の立ち絵のフォルダに指定してください。
      </p>

      <div className="flex flex-col gap-2 rounded-md border border-zinc-200 p-3 text-xs">
        <div className="flex flex-col gap-1">
          <span className="text-zinc-600">黒目の位置（位置ごとに目の組を書き出す）</span>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {GAZE_POSITIONS.map((g) => (
              <label key={g.id} className="flex cursor-pointer items-center gap-1">
                <input type="checkbox" checked={settings.gazePositions.some((s) => s.id === g.id)} onChange={() => toggleGaze(g.id)} disabled={exporting} />
                {g.label}
              </label>
            ))}
          </div>
        </div>

        <StageInput label="まぶたの段階（開・閉を含む）" value={settings.eyelidStages} onChange={(eyelidStages) => onChange({ ...settings, eyelidStages })} disabled={exporting} />
        <StageInput label="口の段階（閉・全開を含む）" value={settings.mouthStages} onChange={(mouthStages) => onChange({ ...settings, mouthStages })} disabled={exporting} />

        <label className="flex flex-col gap-1">
          <span className="text-zinc-600">眉の角度（度、カンマ区切り）</span>
          <input
            type="text"
            value={anglesText}
            disabled={exporting}
            onChange={(e) => {
              setAnglesText(e.target.value);
              const angles = parseAngles(e.target.value);
              setAnglesError(angles === null);
              if (angles) onChange({ ...settings, eyebrowAngles: angles });
            }}
            className="rounded-md border border-zinc-300 px-2 py-1"
          />
          {anglesError && <span className="text-red-600">数をカンマで区切って入れてください。</span>}
        </label>
      </div>

      {errors.length > 0 && (
        <ul role="alert" className="rounded-md bg-red-50 p-2 text-xs text-red-700">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <Button onClick={onExport} disabled={!ready || exporting || errors.length > 0 || anglesError}>
        {exporting ? `書き出し中… ${progress.done} / ${progress.total}` : "YMM4 用の ZIP を書き出す"}
      </Button>
      {ready && errors.length === 0 && <p className="text-[11px] text-zinc-500">{count} 枚の PNG を書き出します。</p>}
      <p className="text-[11px] leading-relaxed text-zinc-500">
        目（「目_中央.png」など）は、番号なしが開、「.0」が閉、「.1」… が中間です。口は番号なしが全開、「.0」が閉です。中間の番号の向きは YMM4 で確認中です。
      </p>
    </section>
  );
}

function StageInput({ label, value, onChange, disabled }: { label: string; value: number; onChange: (v: number) => void; disabled: boolean }) {
  return (
    <label className="flex items-center justify-between gap-2">
      <span className="text-zinc-600">{label}</span>
      <input
        type="number"
        min={MIN_EXPORT_STAGES}
        max={MAX_EXPORT_STAGES}
        step={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-16 rounded-md border border-zinc-300 px-2 py-1 text-right"
      />
    </label>
  );
}
