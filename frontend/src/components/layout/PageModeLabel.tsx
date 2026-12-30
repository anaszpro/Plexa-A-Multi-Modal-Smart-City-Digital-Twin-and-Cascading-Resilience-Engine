"use client";

import { usePathname } from "next/navigation";
import StatusPill from "@/components/common/StatusPill";
import { PAGE_MODES } from "@/config/navigation";
import styles from "./PageModeLabel.module.css";

/** Tells the user what kind of view is open, such as the overview or a historical replay. */
export default function PageModeLabel() {
  const mode = PAGE_MODES[usePathname()];
  if (!mode) return null;

  return (
    <div className={styles.mode}>
      <span className={styles.place}>{mode.place}</span>
      <StatusPill onDark warning={mode.warning}>
        {mode.label}
      </StatusPill>
    </div>
  );
}
