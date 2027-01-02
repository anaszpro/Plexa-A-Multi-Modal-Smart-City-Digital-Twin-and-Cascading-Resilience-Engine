import Link from "next/link";
import { ROUTES } from "@/config/navigation";
import BrandMark from "./BrandMark";
import MainNavigation from "./MainNavigation";
import PageModeLabel from "./PageModeLabel";
import styles from "./AppHeader.module.css";

/** The dark bar at the top of every page. It is rendered once, in app/layout.tsx. */
export default function AppHeader() {
  return (
    <header className={styles.header}>
      <Link href={ROUTES.overview} className={styles.brand}>
        <BrandMark />
        PLEXA
      </Link>
      <MainNavigation />
      <PageModeLabel />
    </header>
  );
}
