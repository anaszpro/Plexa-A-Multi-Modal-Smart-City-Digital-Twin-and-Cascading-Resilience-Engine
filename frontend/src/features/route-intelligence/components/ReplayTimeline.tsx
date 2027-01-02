import Card from "@/components/common/Card";
import IconButton from "@/components/common/IconButton";
import { formatHour, formatHourShort } from "@/features/scenarios/replay-time";
import type { Scenario } from "@/features/scenarios/scenarios";
import styles from "./ReplayTimeline.module.css";

interface ReplayTimelineProps {
  scenario: Scenario;
  hour: number;
  playing: boolean;
  /** False while the replay cannot go on, for example after an error. */
  canPlay: boolean;
  /** One entry per hour: true if the compared routes are known to have a road warning. */
  warningHours: boolean[];
  /** Adds links to the hours around the first warning. Only for a prepared example. */
  firstWarning: number | null;
  onChange: (hour: number) => void;
  onTogglePlaying: () => void;
}

/** Moves through the hours of a scenario. Map, reports and routes follow this hour. */
export default function ReplayTimeline({
  scenario: { name, kind, replay },
  hour,
  playing,
  canPlay,
  warningHours,
  firstWarning,
  onChange,
  onTogglePlaying,
}: ReplayTimelineProps) {
  const hours = Array.from({ length: replay.hours }, (_, index) => index + 1);
  const warningFound = warningHours.includes(true);

  return (
    <Card
      as="section"
      floating
      className={styles.timeline}
      aria-label={`${kind} of ${name}`}
    >
      <p className={styles.time}>
        <strong>
          Hour {hour} / {replay.hours}
        </strong>
        <span>{formatHour(replay, hour)}</span>
      </p>

      <div className={styles.controls}>
        <IconButton
          icon="previous"
          label="Previous hour"
          disabled={hour === 1}
          onClick={() => onChange(hour - 1)}
        />
        <IconButton
          icon={playing ? "pause" : "play"}
          label={playing ? "Pause replay" : "Play replay"}
          className={styles.play}
          disabled={!canPlay}
          onClick={onTogglePlaying}
        />
        <IconButton
          icon="next"
          label="Next hour"
          disabled={hour === replay.hours}
          onClick={() => onChange(hour + 1)}
        />

        <div className={styles.track}>
          <div className={styles.ticks} aria-hidden="true">
            {hours.map((tick) => (
              <i
                key={tick}
                data-past={tick <= hour}
                data-warning={warningHours[tick - 1] === true}
              />
            ))}
          </div>
          <input
            type="range"
            min={1}
            max={replay.hours}
            value={hour}
            aria-label="Replay hour"
            aria-valuetext={`Hour ${hour} of ${replay.hours}, ${formatHour(replay, hour)}`}
            onChange={(event) => onChange(Number(event.target.value))}
          />
          <div className={styles.ends} aria-hidden="true">
            <span>{formatHourShort(replay, 1)}</span>
            <span>{formatHourShort(replay, replay.hours)}</span>
          </div>
        </div>
      </div>

      {(warningFound || firstWarning !== null) && (
        <p className={styles.warnings}>
          <span>
            {warningFound && "Amber: road warning, in the hours opened so far"}
          </span>
          {firstWarning !== null && (
            <span>
              <button type="button" onClick={() => onChange(firstWarning - 1)}>
                Before the warning
              </button>
              <button type="button" onClick={() => onChange(firstWarning)}>
                First warning →
              </button>
            </span>
          )}
        </p>
      )}
    </Card>
  );
}
