import type { ReactNode } from "react";
import type { LayerVisibility } from "../types";
import styles from "./MapLegend.module.css";

interface MapLegendProps {
  layers: LayerVisibility;
  reportsShown: boolean;
  routesShown: boolean;
  /** The recommended route is different from the shortest one. */
  twoRoutes: boolean;
  warningsShown: boolean;
}

/** Explains only what is on the map at the moment. */
export default function MapLegend({
  layers,
  reportsShown,
  routesShown,
  twoRoutes,
  warningsShown,
}: MapLegendProps) {
  return (
    <ul className={styles.legend} aria-label="Map legend">
      {layers.streets && (
        <Entry sign={<i className={styles.highway} />}>Highway</Entry>
      )}
      <Entry sign={<i className={styles.water} />}>Water</Entry>

      {reportsShown && layers.reports && (
        <>
          <Entry sign={<i className={styles.flood} />}>Flood rule</Entry>
          <Entry sign={<i className={styles.blockage} />}>Road blockage</Entry>
          <Entry sign={<i className={styles.other} />}>Other report</Entry>
        </>
      )}
      {routesShown && layers.routes && (
        <>
          <Entry sign={<i className={styles.recommended} />}>
            Recommended route
          </Entry>
          {twoRoutes && (
            <Entry sign={<i className={styles.shortest} />}>
              Shortest route
            </Entry>
          )}
        </>
      )}
      {warningsShown && layers.warnings && (
        <Entry sign={<i className={styles.warning} />}>Road warning</Entry>
      )}
    </ul>
  );
}

function Entry({ sign, children }: { sign: ReactNode; children: ReactNode }) {
  return (
    <li>
      <span aria-hidden="true">{sign}</span>
      {children}
    </li>
  );
}
