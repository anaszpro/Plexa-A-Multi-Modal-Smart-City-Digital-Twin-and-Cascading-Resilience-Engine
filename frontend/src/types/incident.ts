import type { ApiIncident } from "@/services/incidents/api-schema";

/**
 * A report as the map, the list and the details show it. Reports from the backend
 * are historical. Only the test page at /integration-demo has made-up ones.
 */
export type Incident = Omit<
  ApiIncident,
  "source" | "road_association_status"
> & {
  source: Omit<ApiIncident["source"], "kind"> & {
    kind: "historical" | "synthetic";
  };
  road_association_status:
    ApiIncident["road_association_status"] | "not_assessed";
};
