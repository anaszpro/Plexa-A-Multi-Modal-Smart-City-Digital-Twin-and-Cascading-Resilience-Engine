import type { Replay } from "./scenarios";

const HOUR_MS = 60 * 60 * 1000;

/** The moment at which a replay hour begins, written the way the backend expects it. */
export function getHourStart({ startUtc }: Replay, hour: number) {
  return new Date(Date.parse(startUtc) + (hour - 1) * HOUR_MS)
    .toISOString()
    .replace(".000Z", "Z");
}

/** Keeps an hour inside the replay. */
export function limitHour({ hours }: Replay, hour: number) {
  return Math.min(hours, Math.max(1, Math.round(hour)));
}

/** For example "Sep 1, 2021, 10:00 PM EDT", in the time zone of the scenario. */
export function formatHour(replay: Replay, hour: number) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: replay.timeZone,
    timeZoneName: "short",
  }).format(new Date(getHourStart(replay, hour)));
}

/** For example "Sep 1 · 10 PM", for places with little room. */
export function formatHourShort(replay: Replay, hour: number) {
  const moment = new Date(getHourStart(replay, hour));
  const { timeZone } = replay;
  const day = moment.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone,
  });
  const time = moment.toLocaleTimeString("en-US", {
    hour: "numeric",
    timeZone,
  });
  return `${day} · ${time}`;
}
