import type { ReactNode } from "react";
import styles from "./PageContainer.module.css";

/** Centres a page and gives every page the same width and side margins. */
export default function PageContainer({ children }: { children: ReactNode }) {
  return <div className={styles.container}>{children}</div>;
}
