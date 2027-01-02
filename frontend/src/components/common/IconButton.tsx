import type { ComponentPropsWithRef } from "react";
import PlatformIcon, { type IconName } from "./PlatformIcon";
import styles from "./IconButton.module.css";

interface IconButtonProps extends Omit<
  ComponentPropsWithRef<"button">,
  "type" | "children"
> {
  icon: IconName;
  /** Says what the button does. Screen readers read it, and a mouse pointer shows it. */
  label: string;
}

/** A square button that only shows an icon. */
export default function IconButton({
  icon,
  label,
  className = "",
  ...buttonProps
}: IconButtonProps) {
  return (
    <button
      {...buttonProps}
      type="button"
      className={`${styles.button} ${className}`}
      aria-label={label}
      title={label}
    >
      <PlatformIcon name={icon} />
    </button>
  );
}
