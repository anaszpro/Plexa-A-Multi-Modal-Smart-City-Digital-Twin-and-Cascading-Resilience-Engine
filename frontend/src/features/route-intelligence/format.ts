/** One decimal everywhere: 618 becomes "618.0" and 1153.39 becomes "1,153.4". */
export function formatMetres(value: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/** For example "15.9%". A tiny difference must not look like none at all. */
export function formatPercent(value: number) {
  if (value > 0 && value < 0.1) return "less than 0.1%";
  return `${value.toFixed(1)}%`;
}

/** For example "Sep 1, 9:12 PM", in the time zone of the scenario. */
export function formatReportTime(timestamp: string, timeZone: string) {
  return new Date(timestamp).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });
}
