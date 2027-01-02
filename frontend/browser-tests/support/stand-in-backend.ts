import type { Route } from "@playwright/test";
import { FEATURED_SCENARIO } from "@/features/scenarios/scenarios";
import type {
  EndpointCandidatesResponse,
  RoadPoint,
} from "@/services/routes/schema";
import {
  compareRoutes,
  getHealth,
  getReplayHour,
  getReportPage,
} from "./made-up-answers";
import { getMadeUpEvaluations } from "./made-up-evaluations";

/** The addresses of the backend that the pages use. */
type Address =
  | "/health"
  | "/incidents"
  | "/endpoint-candidates"
  | "/routes"
  | "/evaluations";

/** What can go wrong. A number is an error code of the backend itself. */
export type Problem =
  | "switched off"
  | "no connection"
  | "never answers"
  | "unreadable answer"
  | 404
  | 422
  | 500
  | 503;

/**
 * Answers the requests of a page in place of the real backend. The tests therefore need
 * neither the backend nor the private Ida data, and each test decides what goes wrong.
 */
export class StandInBackend {
  /** Every request so far, for example "/routes hour 23". */
  readonly requests: string[] = [];
  /** The names of the data files that the backend says it cannot find. */
  missingData: string[] = [];
  /** How far a click on the map is away from the nearest road. */
  metresToRoad = 12;
  /** False: there is no way from the start to the destination. */
  routeExists = true;
  /** The results on the page Research & Evaluation. */
  evaluations = getMadeUpEvaluations();

  private readonly problems = new Map<Address, Problem>();
  private readonly heldBack = new Map<string, Promise<void>>();
  private readonly roadPoints: RoadPoint[] = FEATURED_SCENARIO.examples.flatMap(
    ({ origin, destination }) => [origin, destination],
  );

  /** From now on, every request to this address fails. */
  fail(address: Address, problem: Problem) {
    this.problems.set(address, problem);
  }

  repair(address: Address) {
    this.problems.delete(address);
  }

  /**
   * Keeps the answer to one request back, for example to "/routes hour 23".
   * The answer leaves when the test calls the function that it gets here.
   */
  holdBack(request: string) {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.heldBack.set(request, promise);
    return resolve;
  }

  async answer(route: Route) {
    const { pathname, searchParams } = new URL(route.request().url());
    const address = pathname.replace("/api/v1", "") as Address;
    const body = route.request().postDataJSON();
    const asOfUtc = body?.as_of_utc ?? searchParams.get("as_of_utc");

    const name = asOfUtc
      ? `${address} hour ${getReplayHour(asOfUtc)}`
      : address;
    this.requests.push(name);
    await this.heldBack.get(name);

    const problem = this.problems.get(address);
    if (problem) return sendProblem(route, problem);

    switch (address) {
      case "/health":
        return route.fulfill({
          status: this.missingData.length > 0 ? 503 : 200,
          json: getHealth(this.missingData),
        });
      case "/incidents":
        return route.fulfill({ json: getReportPage(searchParams) });
      case "/endpoint-candidates":
        return route.fulfill({ json: this.findRoadPoints(searchParams) });
      case "/routes":
        return route.fulfill({
          json: compareRoutes(
            asOfUtc,
            this.getRoadPoint(body.origin.node_id),
            this.getRoadPoint(body.destination.node_id),
            this.routeExists,
          ),
        });
      case "/evaluations":
        return route.fulfill({ json: this.evaluations });
    }
  }

  /** Two road points north of the click. */
  private findRoadPoints(query: URLSearchParams): EndpointCandidatesResponse {
    const pin = {
      latitude: Number(query.get("latitude")),
      longitude: Number(query.get("longitude")),
    };
    const candidates = [this.metresToRoad, this.metresToRoad + 36].map(
      (metres) => {
        const point = {
          node_id: `made-up-${this.roadPoints.length}`,
          node_level: "M",
          latitude: pin.latitude + metres / 111_000,
          longitude: pin.longitude,
        };
        this.roadPoints.push(point);
        return {
          ...point,
          distance_from_pin_m: metres,
          outgoing_connections: 2,
          incoming_connections: 2,
        };
      },
    );

    return {
      schema_id: "plexa.endpoint_candidates.response.v0.1.0",
      role: query.get("role") === "origin" ? "origin" : "destination",
      pin,
      candidates,
    };
  }

  private getRoadPoint(nodeId: string) {
    const point = this.roadPoints.find(({ node_id }) => node_id === nodeId);
    if (!point) throw new Error(`Nobody asked for road point ${nodeId}.`);
    return point;
  }
}

function sendProblem(route: Route, problem: Problem) {
  switch (problem) {
    case "switched off":
      // This is what Next.js answers when it cannot reach the backend.
      return route.fulfill({ status: 500, body: "Internal Server Error" });
    case "no connection":
      return route.abort();
    case "never answers":
      return;
    case "unreadable answer":
      return route.fulfill({ json: { something: "else" } });
    default:
      return route.fulfill({
        status: problem,
        json: { error: { code: "made_up", message: "Made up for a test." } },
      });
  }
}
