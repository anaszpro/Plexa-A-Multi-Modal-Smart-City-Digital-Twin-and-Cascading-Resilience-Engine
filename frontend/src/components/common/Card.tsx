import type { ReactNode } from "react";
import styles from "./Card.module.css";

interface CardProps {
  as?: "article" | "li" | "section";
  highlighted?: boolean;
  className?: string;
  children: ReactNode;
}

/** White panel with the shared border, corners and shadow. */
export default function Card({
  as: Element = "article",
  highlighted = false,
  className = "",
  children,
}: CardProps) {
  return (
    <Element
      className={`${styles.card} ${highlighted ? styles.highlighted : ""} ${className}`}
    >
      {children}
    </Element>
  );
}
