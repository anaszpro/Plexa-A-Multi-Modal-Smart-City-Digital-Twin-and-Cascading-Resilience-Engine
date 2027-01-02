import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { getHourStart, limitHour } from "@/features/scenarios/replay-time";
import type { Scenario } from "@/features/scenarios/scenarios";

/** One hour of a scenario. Every request to the backend asks for such a moment. */
export interface ReplayMoment {
  scenarioId: string;
  hour: number;
  asOfUtc: string;
}

function createMoment(scenario: Scenario, hour: number): ReplayMoment {
  return {
    scenarioId: scenario.id,
    hour,
    asOfUtc: getHourStart(scenario.replay, hour),
  };
}

/** Keeps the hour of a replay, and whether it is playing. */
export function useReplayClock(scenario: Scenario | null) {
  // Each scenario remembers its own hour while the user looks at something else.
  const [hours, setHours] = useState<Record<string, number>>({});
  const [playing, setPlaying] = useState(false);

  const hour = scenario
    ? (hours[scenario.id] ?? scenario.replay.openingHour)
    : 0;
  const isLastHour = scenario !== null && hour === scenario.replay.hours;

  const moment = useMemo(
    () => scenario && createMoment(scenario, hour),
    [scenario, hour],
  );
  const nextMoment = useMemo(
    () => (scenario && !isLastHour ? createMoment(scenario, hour + 1) : null),
    [scenario, hour, isLastHour],
  );

  function showHour(nextHour: number) {
    if (!scenario) return;
    const limited = limitHour(scenario.replay, nextHour);
    setHours((current) => ({ ...current, [scenario.id]: limited }));
  }

  // Leaving the scenario or the page pauses the replay.
  useEffect(() => () => setPlaying(false), [scenario]);

  return {
    hour,
    moment,
    /** The hour after this one. Its data is loaded ahead, so the next step is instant. */
    nextMoment,
    playing: playing && !isLastHour,

    /** The user picks an hour. This also pauses the replay. */
    goTo(nextHour: number) {
      setPlaying(false);
      showHour(nextHour);
    },
    advance: () => showHour(hour + 1),
    /** In the last hour, "play" starts again from the first one. */
    togglePlaying() {
      if (isLastHour) showHour(1);
      setPlaying(isLastHour || !playing);
    },
  };
}

// An hour stays on the screen for at least this long.
const HOUR_ON_SCREEN_MS = 1_200;

interface PlaybackOptions {
  playing: boolean;
  hour: number;
  /** False while the data for the next hour is still on its way. */
  nextHourReady: boolean;
  onNextHour: () => void;
}

/** Plays the replay: one hour after the other, but never faster than the data arrives. */
export function usePlayback({
  playing,
  hour,
  nextHourReady,
  onNextHour,
}: PlaybackOptions) {
  const moveOn = useEffectEvent(onNextHour);
  const shownSinceRef = useRef(0);

  useEffect(() => {
    shownSinceRef.current = performance.now();
  }, [hour]);

  useEffect(() => {
    if (!playing || !nextHourReady) return;
    const shownFor = performance.now() - shownSinceRef.current;
    const timer = setTimeout(
      () => moveOn(),
      Math.max(0, HOUR_ON_SCREEN_MS - shownFor),
    );
    return () => clearTimeout(timer);
  }, [playing, hour, nextHourReady]);
}
