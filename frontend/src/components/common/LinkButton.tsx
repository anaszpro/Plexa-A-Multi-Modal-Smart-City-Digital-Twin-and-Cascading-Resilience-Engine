import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import PlatformIcon from "./PlatformIcon";
import styles from "./Button.module.css";

interface LinkButtonProps {
  href: Route;
  /** "primary" is dark green, "secondary" is pale. "light" is for dark panels. */
  variant?: "primary" | "secondary" | "light";
  /** For a link that leads back: the arrow stands in front and points to the left. */
  back?: boolean;
  children: ReactNode;
}

/** A link that looks like a button, for the main action in a section. */
export default function LinkButton({
  href,
  variant = "primary",
  back = false,
  children,
}: LinkButtonProps) {
  return (
    <Link
      href={href}
      className={`${styles.button} ${styles[variant]} ${back ? styles.back : ""}`}
    >
      {back && <PlatformIcon name="arrow-left" />}
      {children}
      {!back && <PlatformIcon name="arrow-right" />}
    </Link>
  );
}
