"use client";

import { Button } from "./ui/button";
import { DEFAULT_STAGE_COUNTS } from "@/lib/config";
import {
  DEFAULT_EXPRESSION,
  eyelidStages,
  GAZE_POSITIONS,
  mouthStages,
  normalizeAngle,
  type Expression,
} from "@/lib/expression";

type Props = {
  expression: Expression;
  onChange: (expression: Expression) => void;
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
};

const EYELID_LABELS = ["開", "半目", "閉"];
const MOUTH_LABELS = ["閉", "小", "中", "全開"];

/** 表情のプレビュー（要件定義書 5章）：黒目の位置、まぶたの開き、眉の角度、口の開き */
export function ExpressionPanel({ expression, onChange, playing, onPlayingChange }: Props) {
  const set = (patch: Partial<Expression>) => onChange({ ...expression, ...patch });
  const eyelids = eyelidStages(DEFAULT_STAGE_COUNTS.eyelidStages);
  const mouths = mouthStages(DEFAULT_STAGE_COUNTS.mouthStages);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-zinc-700">表情のプレビュー</h3>
        <Button variant="ghost" className="text-xs" onClick={() => onChange(DEFAULT_EXPRESSION)}>
          元に戻す
        </Button>
      </div>

      <Field label="黒目の位置">
        <div className="grid w-28 grid-cols-3 gap-1">
          {GAZE_GRID.map((id, i) => {
            if (!id) return <span key={i} />;
            const g = GAZE_POSITIONS.find((p) => p.id === id)!;
            const active = expression.gazeX === g.x && expression.gazeY === g.y;
            return (
              <StageButton key={id} active={active} onClick={() => set({ gazeX: g.x, gazeY: g.y })}>
                {g.label}
              </StageButton>
            );
          })}
        </div>
      </Field>

      <Field label="まぶたの開き" value={`${Math.round(expression.eyelidOpen * 100)}%`}>
        <Slider min={0} max={100} value={expression.eyelidOpen * 100} onChange={(v) => set({ eyelidOpen: v / 100 })} disabled={playing} />
        <Stages
          values={eyelids}
          labels={EYELID_LABELS}
          current={expression.eyelidOpen}
          onPick={(v) => set({ eyelidOpen: v })}
          disabled={playing}
        />
      </Field>

      <Field label="眉の角度" value={`${expression.eyebrowAngle > 0 ? "+" : ""}${expression.eyebrowAngle}°`}>
        <Slider min={-180} max={180} value={expression.eyebrowAngle} onChange={(v) => set({ eyebrowAngle: normalizeAngle(v) })} />
        <Stages
          values={[...DEFAULT_STAGE_COUNTS.eyebrowAngles]}
          labels={DEFAULT_STAGE_COUNTS.eyebrowAngles.map((a) => `${a > 0 ? "+" : ""}${a}°`)}
          current={expression.eyebrowAngle}
          onPick={(v) => set({ eyebrowAngle: v })}
        />
        <p className="text-[11px] text-zinc-500">+ で外側が上がり（怒り顔）、- で下がります（困り顔）。</p>
      </Field>

      <Field label="口の開き" value={`${Math.round(expression.mouthOpen * 100)}%`}>
        <Slider min={0} max={100} value={expression.mouthOpen * 100} onChange={(v) => set({ mouthOpen: v / 100 })} disabled={playing} />
        <Stages values={mouths} labels={MOUTH_LABELS} current={expression.mouthOpen} onPick={(v) => set({ mouthOpen: v })} disabled={playing} />
      </Field>

      <Button variant={playing ? "primary" : "secondary"} onClick={() => onPlayingChange(!playing)}>
        {playing ? "止める" : "まばたきと口パクを動かしてみる"}
      </Button>
    </section>
  );
}

/** 黒目の位置のボタンの並び（3×3 の十字） */
const GAZE_GRID = [null, "up", null, "left", "center", "right", null, "down", null] as const;

function Field({ label, value, children }: { label: string; value?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-[11px] text-zinc-600">
        <span>{label}</span>
        {value && <span className="tabular-nums">{value}</span>}
      </div>
      {children}
    </div>
  );
}

function Slider({
  min,
  max,
  value,
  onChange,
  disabled,
}: {
  min: number;
  max: number;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      value={Math.round(value)}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
      className="disabled:opacity-40"
    />
  );
}

function Stages({
  values,
  labels,
  current,
  onPick,
  disabled,
}: {
  values: number[];
  labels: string[];
  current: number;
  onPick: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex gap-1">
      {values.map((v, i) => (
        <StageButton key={i} active={Math.abs(current - v) < 1e-6} onClick={() => onPick(v)} disabled={disabled}>
          {labels[i] ?? String(i)}
        </StageButton>
      ))}
    </div>
  );
}

function StageButton({
  active,
  onClick,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex-1 rounded-md border px-1 py-0.5 text-[11px] disabled:opacity-40 ${active ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 hover:bg-zinc-100"}`}
    >
      {children}
    </button>
  );
}
