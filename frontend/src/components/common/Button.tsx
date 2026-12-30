import type { ReactNode } from "react";
import styles from "./Button.module.css";

interface ButtonProps {
  onClick: () => void;
  children: ReactNode;
}

/** A button for actions on the same page. To open another page, use LinkButton. */
export default function Button({ onClick, children }: ButtonProps) {
  return (
    <button
      type="button"
      className={`${styles.button} ${styles.primary}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
