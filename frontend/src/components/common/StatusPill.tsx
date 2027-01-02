import type { ReactNode } from "react";
import styles from "./StatusPill.module.css";

interface StatusPillProps {
  /** Amber dot, for states that need attention. */
  warning?: boolean;
  onDark?: boolean;
  children: ReactNode;
}

/** A dot with a short label. The label carries the meaning; the dot only adds colour. */
export default function StatusPill({
  warning = false,
  onDark = false,
  children,
}: StatusPillProps) {
  return (
    <span
      className={`${styles.pill} ${onDark ? styles.onDark : ""} ${warning ? styles.warning : ""}`}
    >
      {children}
    </span>
  );
}
