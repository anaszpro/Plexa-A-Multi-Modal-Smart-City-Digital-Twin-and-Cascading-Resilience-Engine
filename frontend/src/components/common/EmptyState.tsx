import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";

interface EmptyStateProps {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

/** Says plainly that there is nothing to show, why, and what to do next. */
export default function EmptyState({
  title,
  children,
  action,
}: EmptyStateProps) {
  return (
    <section className={styles.panel}>
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </section>
  );
}
