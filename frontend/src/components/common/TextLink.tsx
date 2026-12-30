import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import PlatformIcon from "./PlatformIcon";
import styles from "./TextLink.module.css";

interface TextLinkProps {
  href: Route;
  icon?: "arrow-right" | "arrow-up-right";
  children: ReactNode;
}

/** A quiet link with an arrow, for cards. */
export default function TextLink({
  href,
  icon = "arrow-up-right",
  children,
}: TextLinkProps) {
  return (
    <Link href={href} className={styles.link}>
      {children}
      <PlatformIcon name={icon} className={styles.icon} />
    </Link>
  );
}
