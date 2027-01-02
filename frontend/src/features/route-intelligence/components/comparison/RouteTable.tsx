import type { Route } from "@/services/routes/schema";
import styles from "./RouteTable.module.css";

export interface RouteTableRow {
  label: string;
  unit?: string;
  /** Connects the row with its part of a bar. */
  color?: string;
  getValue: (route: Route) => string;
}

interface RouteTableProps {
  /** Names the table for screen readers. */
  label: string;
  rows: RouteTableRow[];
  shortest: Route;
  recommended: Route;
}

/** A table with one column for each of the two routes. */
export default function RouteTable({
  label,
  rows,
  shortest,
  recommended,
}: RouteTableProps) {
  return (
    <table className={styles.table} aria-label={label}>
      <thead>
        <tr>
          <td />
          <th scope="col">Shortest</th>
          <th scope="col">Recommended</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, unit, color, getValue }) => (
          <tr key={label}>
            <th scope="row">
              {color && <i style={{ background: color }} aria-hidden="true" />}
              {label}
              {unit && <small> ({unit})</small>}
            </th>
            <td>{getValue(shortest)}</td>
            <td>{getValue(recommended)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
