import type { PointerEvent, ReactNode } from "react";
import { formatHourShort, limitHour } from "@/features/scenarios/replay-time";
import type { Replay } from "@/features/scenarios/scenarios";
import styles from "./HourChart.module.css";

interface HourChartProps {
  replay: Replay;
  hour: number;
  /** Names the chart, and says in words what it shows for the hour. For screen readers. */
  label: string;
  valueText: string;
  onChange: (hour: number) => void;
  /** Tells which hour is under the mouse pointer. Null when the pointer has left. */
  onPoint: (hour: number | null) => void;
  /** The drawing. Every hour takes the same part of the width. */
  children: ReactNode;
}

/**
 * The frame of a chart that shows every hour of the replay. An invisible slider lies on top
 * of the drawing, so a click, a finger and the arrow keys can all choose an hour.
 */
export default function HourChart({
  replay,
  hour,
  label,
  valueText,
  onChange,
  onPoint,
  children,
}: HourChartProps) {
  function findHour({ clientX, currentTarget }: PointerEvent) {
    const { left, width } = currentTarget.getBoundingClientRect();
    const position = (clientX - left) / width;
    return limitHour(replay, Math.ceil(position * replay.hours));
  }

  return (
    <div>
      <div
        className={styles.plot}
        onPointerMove={(event) => onPoint(findHour(event))}
        onPointerLeave={() => onPoint(null)}
      >
        {children}
        <input
          type="range"
          min={1}
          max={replay.hours}
          value={hour}
          aria-label={label}
          aria-valuetext={valueText}
          // Half an hour of space on both sides. Every step of the slider then lies
          // exactly above its hour in the drawing.
          style={{ insetInline: `${50 / replay.hours}%` }}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </div>
      <div className={styles.ends} aria-hidden="true">
        <span>{formatHourShort(replay, 1)}</span>
        <span>{formatHourShort(replay, replay.hours)}</span>
      </div>
    </div>
  );
}
