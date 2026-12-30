import { useMemo, useState } from "react";
import { type PlannedRequest, useRequests } from "@/hooks/useRequests";
import type { ApiIncidentPage } from "@/services/incidents/api-schema";
import { fetchIncidents, REPORTS_PER_PAGE } from "@/services/incidents/api";
import type { ReplayMoment } from "./useReplayClock";

/** The requests for the first pages of one hour. */
function planPages({ scenarioId, hour, asOfUtc }: ReplayMoment, count: number) {
  return Array.from(
    { length: count },
    (_, page): PlannedRequest<ApiIncidentPage> => ({
      key: `${scenarioId} hour ${hour} page ${page}`,
      load: (signal) =>
        fetchIncidents(scenarioId, asOfUtc, page * REPORTS_PER_PAGE, signal),
      whatFailed: "Could not load the incident reports.",
    }),
  );
}

/** The reports known at the hour of the replay: the newest 200, and more on request. */
export function useIncidentReports(
  moment: ReplayMoment | null,
  nextMoment: ReplayMoment | null,
) {
  // "Load more" counts for one hour. Every other hour starts with one page again.
  const [more, setMore] = useState({ hour: 0, pages: 1 });
  const pageCount = more.hour === moment?.hour ? more.pages : 1;

  const pages = useMemo(
    () => (moment ? planPages(moment, pageCount) : []),
    [moment, pageCount],
  );
  const nextPages = nextMoment ? planPages(nextMoment, 1) : [];
  const { answers, failure, retry } = useRequests([...pages, ...nextPages]);

  // The same list as long as nothing new arrives, so the map keeps its markers.
  const incidents = useMemo(
    () => pages.flatMap(({ key }) => answers[key]?.incidents ?? []),
    [pages, answers],
  );
  const failed = pages.some(({ key }) => key === failure?.key);

  // A failed request also counts as answered: the replay moves on and shows the message.
  const isAnswered = ({ key }: { key: string }) =>
    key in answers || key === failure?.key;

  return {
    incidents,
    /** All reports known at this hour. Null until the first page has arrived. */
    total: pages[0] ? (answers[pages[0].key]?.pagination.total ?? null) : null,
    loading: !failed && pages.some(({ key }) => !(key in answers)),
    error: failed && failure ? failure.message : null,
    retry,
    /** True once the newest reports of this hour, or of the next one, were answered. */
    thisHourReady: pages.slice(0, 1).every(isAnswered),
    nextHourReady: nextPages.every(isAnswered),
    loadMore() {
      if (moment) setMore({ hour: moment.hour, pages: pageCount + 1 });
    },
  };
}
