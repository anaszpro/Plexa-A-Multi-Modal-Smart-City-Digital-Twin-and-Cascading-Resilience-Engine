import StatusPill from "@/components/common/StatusPill";
import styles from "./PageHeader.module.css";

interface PageHeaderProps {
  title: string;
  description: string;
  status?: string;
}

/** Page title, one-line description and an optional status label. One per page. */
export default function PageHeader({
  title,
  description,
  status,
}: PageHeaderProps) {
  return (
    <div className={styles.header}>
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {status && <StatusPill>{status}</StatusPill>}
    </div>
  );
}
