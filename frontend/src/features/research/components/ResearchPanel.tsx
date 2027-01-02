import { type ReactNode, useId } from "react";
import Card from "@/components/common/Card";
import styles from "./ResearchPanel.module.css";

interface ResearchPanelProps {
  title: string;
  /** What the numbers in this panel mean. */
  description: string;
  className?: string;
  children: ReactNode;
}

/** A white panel with a title. The two charts and the tables use it. */
export default function ResearchPanel({
  title,
  description,
  className = "",
  children,
}: ResearchPanelProps) {
  const titleId = useId();

  return (
    <Card
      as="section"
      aria-labelledby={titleId}
      className={`${styles.panel} ${className}`}
    >
      <h2 id={titleId}>{title}</h2>
      <p className={styles.description}>{description}</p>
      {children}
    </Card>
  );
}
