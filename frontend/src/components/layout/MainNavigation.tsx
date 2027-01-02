"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActivePage, MAIN_NAVIGATION } from "@/config/navigation";
import styles from "./MainNavigation.module.css";

/** Header links. <Link> swaps the page without a full reload, and Back/Forward still work. */
export default function MainNavigation() {
  const pathname = usePathname();

  return (
    <nav className={styles.nav} aria-label="Main navigation">
      {MAIN_NAVIGATION.map(({ label, href }) => (
        <Link
          key={href}
          href={href}
          className={styles.link}
          aria-current={isActivePage(pathname, href) ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
