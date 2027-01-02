import type { ReactNode } from "react";
import StatusPill from "@/components/common/StatusPill";
import styles from "./PageHeader.module.css";

interface PageHeaderProps {
  /** A small label above the title. */
  eyebrow?: string;
  title: string;
  description: string;
  /** A label on the right. */
  status?: string;
  /** A link or button on the right. */
  action?: ReactNode;
}

/** Page title and one-line description, with room for more on the right. One per page. */
export default function PageHeader({
  eyebrow,
  title,
  description,
  status,
  action,
}: PageHeaderProps) {
  return (
    <div className={styles.header}>
      <div>
        {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {status && <StatusPill>{status}</StatusPill>}
      {action}
    </div>
  );
}
