import type { HTMLAttributes } from "react";
import styles from "./Card.module.css";

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: "article" | "aside" | "li" | "section";
  highlighted?: boolean;
  /** For panels that lie above the map: rounder corners and a deeper shadow. */
  floating?: boolean;
}

/** White panel with the shared border, corners and shadow. */
export default function Card({
  as: Element = "article",
  highlighted = false,
  floating = false,
  className = "",
  ...elementProps
}: CardProps) {
  return (
    <Element
      {...elementProps}
      className={`${styles.card} ${highlighted ? styles.highlighted : ""} ${floating ? styles.floating : ""} ${className}`}
    />
  );
}
