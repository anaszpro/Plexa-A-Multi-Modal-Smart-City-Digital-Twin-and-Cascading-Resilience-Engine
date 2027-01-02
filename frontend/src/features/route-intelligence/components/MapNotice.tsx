import type { ReactNode } from "react";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import ErrorMessage from "@/components/common/ErrorMessage";
import type { ReplayState } from "../hooks/useReplay";
import type { RoutePlannerState } from "../hooks/useRoutePlanner";
import styles from "./MapNotice.module.css";

interface MapNoticeProps {
  planner: RoutePlannerState;
  /** Null in the city overview. */
  replay: ReplayState | null;
}

/** One message above the map at a time: what went wrong, or what the user can do now. */
export default function MapNotice({ planner, replay }: MapNoticeProps) {
  if (replay) {
    const { readiness, retry } = replay.backend;
    if (readiness.state === "not-ready") {
      return (
        <Notice>
          <ErrorMessage onRetry={retry}>{readiness.message}</ErrorMessage>
        </Notice>
      );
    }
    if (readiness.state === "connecting") {
      return (
        <Notice>
          <p role="status">{readiness.message}</p>
        </Notice>
      );
    }
    if (replay.error) {
      return (
        <Notice>
          <ErrorMessage onRetry={replay.retry}>{replay.error}</ErrorMessage>
        </Notice>
      );
    }
  }

  if (planner.pickingRole) {
    const point =
      planner.pickingRole === "origin" ? "start point" : "destination";
    return (
      <Notice>
        {planner.problem && (
          <p role="alert" className={styles.problem}>
            {planner.problem}
          </p>
        )}
        <div className={styles.task}>
          <p role="status">
            {planner.searching
              ? "Finding the nearest road…"
              : `Click a road on the map for your ${point}.`}
          </p>
          <Button variant="secondary" onClick={planner.stopPicking}>
            Cancel
          </Button>
        </div>
      </Notice>
    );
  }

  return null;
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <Card as="section" floating className={styles.notice}>
      {children}
    </Card>
  );
}
