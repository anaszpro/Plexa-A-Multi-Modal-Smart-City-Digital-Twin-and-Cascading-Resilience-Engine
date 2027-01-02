import type { ComponentPropsWithRef } from "react";
import styles from "./Button.module.css";

interface ButtonProps extends Omit<
  ComponentPropsWithRef<"button">,
  "type" | "className"
> {
  /** "primary" is dark green, for the main action. "secondary" is pale, for the others. */
  variant?: "primary" | "secondary";
}

/** A button for actions on the same page. To open another page, use LinkButton. */
export default function Button({
  variant = "primary",
  children,
  ...buttonProps
}: ButtonProps) {
  return (
    <button
      {...buttonProps}
      type="button"
      className={`${styles.button} ${styles[variant]}`}
    >
      {children}
    </button>
  );
}
