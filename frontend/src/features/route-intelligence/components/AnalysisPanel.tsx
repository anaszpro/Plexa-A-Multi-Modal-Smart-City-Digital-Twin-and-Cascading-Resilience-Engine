import type { Ref } from "react";
import CollapsibleCard from "@/components/common/CollapsibleCard";
import LinkButton from "@/components/common/LinkButton";
import Tabs from "@/components/common/Tabs";
import type { MapPoint } from "@/components/maps/types";
import {
  FEATURED_SCENARIO,
  type Scenario,
} from "@/features/scenarios/scenarios";
import type { ReplayState } from "../hooks/useReplay";
import type { RoutePlannerState } from "../hooks/useRoutePlanner";
import ReportEvidence from "./ReportEvidence";
import RouteComparison from "./RouteComparison";
import styles from "./AnalysisPanel.module.css";

export type AnalysisTab = "comparison" | "evidence";

const TABS: { id: AnalysisTab; label: string }[] = [
  { id: "comparison", label: "Comparison" },
  { id: "evidence", label: "Evidence" },
];

interface AnalysisPanelProps {
  /** Null in the city overview. */
  scenario: Scenario | null;
  replay: ReplayState;
  planner: RoutePlannerState;
  open: boolean;
  onToggle: () => void;
  tab: AnalysisTab;
  onChangeTab: (tab: AnalysisTab) => void;
  onSelectReport: (incidentId: string) => void;
  onLocate: (point: MapPoint) => void;
  reportHeadingRef: Ref<HTMLHeadingElement>;
}

/** The panel on the right: the route comparison, and the reports behind it. */
export default function AnalysisPanel({
  scenario,
  replay,
  planner,
  open,
  onToggle,
  tab,
  onChangeTab,
  onSelectReport,
  onLocate,
  reportHeadingRef,
}: AnalysisPanelProps) {
  const { clock, comparison } = replay;

  return (
    <CollapsibleCard
      title="Route Intelligence"
      subtitle={
        scenario
          ? `${scenario.name} · hour ${clock.hour} of ${scenario.replay.hours}`
          : "No active route comparison"
      }
      open={open}
      onToggle={onToggle}
    >
      {scenario ? (
        <Tabs
          label="Route Intelligence"
          tabs={TABS}
          active={tab}
          onChange={onChangeTab}
        >
          {tab === "evidence" ? (
            <ReportEvidence
              replay={replay}
              timeZone={scenario.replay.timeZone}
              onSelect={onSelectReport}
              onLocate={onLocate}
              reportHeadingRef={reportHeadingRef}
            />
          ) : comparison.response ? (
            <RouteComparison
              response={comparison.response}
              onSelectIncident={onSelectReport}
            />
          ) : (
            <p role="status" className={styles.hint}>
              {comparison.loading
                ? "Comparing routes for this hour…"
                : getNextStep(planner)}
            </p>
          )}
        </Tabs>
      ) : (
        <div className={styles.introduction}>
          <p>
            Route costs and reports belong to a scenario. Open one to compare
            routes and to see the evidence.
          </p>
          <LinkButton href={FEATURED_SCENARIO.href}>
            Open {FEATURED_SCENARIO.name}
          </LinkButton>
        </div>
      )}
    </CollapsibleCard>
  );
}

/** What the user can do while there is no comparison to show. */
function getNextStep({ comparedRoute, canCompare }: RoutePlannerState) {
  if (comparedRoute) return "There is no comparison for this hour yet.";
  if (canCompare) return "Press “Compare routes” to compare these two points.";
  return "Choose a start point and a destination, then press “Compare routes”.";
}
