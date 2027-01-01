import { getCostReduction } from "@/services/routes/costs";
import type { FoundRoutes } from "@/services/routes/schema";
import { formatMetres, formatPercent } from "../../format";
import styles from "./CostResult.module.css";

/** The main result in large figures: how much the recommended route lowers the cost. */
export default function CostResult({ response }: { response: FoundRoutes }) {
  const { shortest, recommended } = response.routes;
  const extraDistance = recommended.distance_m - shortest.distance_m;
  const savedCost = shortest.routing_cost_m - recommended.routing_cost_m;

  return (
    <div className={styles.result}>
      <p className={styles.label}>Lower modeled routing cost</p>
      <p className={styles.figure}>
        {formatPercent(getCostReduction(response))}
      </p>
      {response.changed_from_shortest ? (
        <>
          <p className={styles.headline}>Another route is recommended</p>
          <p>
            +{formatMetres(extraDistance)} m distance ·{" "}
            {formatMetres(savedCost)} eq. m lower cost
          </p>
        </>
      ) : (
        <>
          <p className={styles.headline}>The shortest route stays</p>
          <p>No other route has a lower modeled cost.</p>
        </>
      )}
    </div>
  );
}
