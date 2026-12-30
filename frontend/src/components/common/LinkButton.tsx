import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import PlatformIcon from "./PlatformIcon";
import styles from "./Button.module.css";

interface LinkButtonProps {
  href: Route;
  /** "primary" is dark green for light pages. "light" is pale green for dark panels. */
  variant?: "primary" | "light";
  children: ReactNode;
}

/** A link that looks like a button, for the main action in a section. */
export default function LinkButton({
  href,
  variant = "primary",
  children,
}: LinkButtonProps) {
  return (
    <Link href={href} className={`${styles.button} ${styles[variant]}`}>
      {children}
      <PlatformIcon name="arrow-right" />
    </Link>
  );
}
