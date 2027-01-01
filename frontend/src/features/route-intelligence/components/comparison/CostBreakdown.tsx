import type { Route } from "@/services/routes/schema";
import { formatMetres } from "../../format";
import RouteTable from "./RouteTable";
import styles from "./CostBreakdown.module.css";

interface CostPart {
  label: string;
  color: string;
  getCost: (route: Route) => number;
}

// In the order in which they add up to the modeled cost.
const COST_PARTS: CostPart[] = [
  {
    label: "Distance",
    color: "var(--color-cost-distance)",
    getCost: (route) => route.distance_m,
  },
  {
    label: "Traffic",
    color: "var(--color-cost-traffic)",
    getCost: (route) => route.penalties_m.traffic,
  },
  {
    label: "Missing traffic data",
    color: "var(--color-cost-missing)",
    getCost: (route) => route.penalties_m.missing_traffic,
  },
  {
    label: "Road warnings",
    color: "var(--color-cost-warning)",
    getCost: (route) => route.penalties_m.road_warning,
  },
];

const TABLE_ROWS = COST_PARTS.map(({ label, color, getCost }) => ({
  label,
  color,
  getValue: (route: Route) => formatMetres(getCost(route)),
}));

interface CostBreakdownProps {
  shortest: Route;
  recommended: Route;
}

/** What the cost of each route is made of: as two bars, and below them in numbers. */
export default function CostBreakdown({
  shortest,
  recommended,
}: CostBreakdownProps) {
  // Both bars use the same scale, so their lengths can be compared.
  const highestCost = Math.max(
    shortest.routing_cost_m,
    recommended.routing_cost_m,
  );

  return (
    <div className={styles.breakdown}>
      <div className={styles.title}>
        <h3>Routing cost breakdown</h3>
        <span>equivalent metres</span>
      </div>
      <CostBar name="Shortest" route={shortest} scale={highestCost} />
      <CostBar name="Recommended" route={recommended} scale={highestCost} />
      <RouteTable
        label="Routing cost breakdown in equivalent metres"
        rows={TABLE_ROWS}
        shortest={shortest}
        recommended={recommended}
      />
    </div>
  );
}

interface CostBarProps {
  name: string;
  route: Route;
  /** The cost that fills the whole width. */
  scale: number;
}

function CostBar({ name, route, scale }: CostBarProps) {
  return (
    <div>
      <p className={styles.total}>
        {name} <b>{formatMetres(route.routing_cost_m)}</b>
      </p>
      <div className={styles.bar} aria-hidden="true">
        {COST_PARTS.filter(({ getCost }) => getCost(route) > 0).map(
          ({ label, color, getCost }) => (
            <i
              key={label}
              style={{ flexGrow: getCost(route), background: color }}
            />
          ),
        )}
        {/* The empty rest */}
        <span style={{ flexGrow: scale - route.routing_cost_m }} />
      </div>
    </div>
  );
}
