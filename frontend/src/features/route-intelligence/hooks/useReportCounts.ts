import { useRequests } from "@/hooks/useRequests";
import { fetchReportCount } from "@/services/incidents/api";
import type { ReplayMoment } from "./useReplayClock";

const getKey = ({ scenarioId, hour }: ReplayMoment) =>
  `${scenarioId} hour ${hour}`;

/**
 * How many reports were known at every hour of the scenario. The backend answers this for
 * one hour at a time, so there is one small request per hour, and each is sent only once.
 */
export function useReportCounts(
  moments: ReplayMoment[],
  /** The hour that is shown. Null while nobody needs the numbers. */
  moment: ReplayMoment | null,
) {
  // From this hour back to the first one, and then the hours after it.
  const inOrder = moment
    ? [...moments.slice(0, moment.hour).reverse(), ...moments]
    : [];
  const { answers, failure, retry } = useRequests(
    inOrder.map((each) => ({
      key: getKey(each),
      load: (signal) => fetchReportCount(each.scenarioId, each.asOfUtc, signal),
      whatFailed: "Could not count the reports of every hour.",
    })),
  );

  return {
    /** One number per hour. Null for the hours that are still on their way. */
    totals: moments.map((each) => answers[getKey(each)] ?? null),
    error: failure?.message ?? null,
    retry,
  };
}
