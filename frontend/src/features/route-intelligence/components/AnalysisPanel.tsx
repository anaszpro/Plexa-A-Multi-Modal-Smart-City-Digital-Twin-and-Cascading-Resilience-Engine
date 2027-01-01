import type { Ref } from "react";
import CollapsibleCard from "@/components/common/CollapsibleCard";
import LinkButton from "@/components/common/LinkButton";
import Tabs from "@/components/common/Tabs";
import type { MapPoint } from "@/components/maps/types";
import {
  FEATURED_SCENARIO,
  type Replay,
  type Scenario,
} from "@/features/scenarios/scenarios";
import type { ReplayState } from "../hooks/useReplay";
import type { RoutePlannerState } from "../hooks/useRoutePlanner";
import RouteComparison from "./comparison/RouteComparison";
import ReportEvidence from "./evidence/ReportEvidence";
import ReplayTrend from "./trend/ReplayTrend";
import styles from "./AnalysisPanel.module.css";

export type AnalysisTab = "comparison" | "trend" | "evidence";

const TABS: { id: AnalysisTab; label: string }[] = [
  { id: "comparison", label: "Comparison" },
  { id: "trend", label: "Replay trend" },
  { id: "evidence", label: "Evidence" },
];

interface AnalysisPanelProps {
  /** Null in the city overview. */
  scenario: Scenario | null;
  state: ReplayState;
  planner: RoutePlannerState;
  open: boolean;
  onToggle: () => void;
  tab: AnalysisTab;
  onChangeTab: (tab: AnalysisTab) => void;
  /** Moves the map to the two routes. */
  onShowRoute: () => void;
  onSelectReport: (incidentId: string) => void;
  onLocate: (point: MapPoint) => void;
  reportHeadingRef: Ref<HTMLHeadingElement>;
}

/** The panel on the right: both routes at this hour, in all hours, and the reports. */
export default function AnalysisPanel({
  scenario,
  state,
  planner,
  open,
  onToggle,
  tab,
  onChangeTab,
  onShowRoute,
  onSelectReport,
  onLocate,
  reportHeadingRef,
}: AnalysisPanelProps) {
  const { clock, comparison } = state;

  function getContent(replay: Replay) {
    if (tab === "evidence") {
      return (
        <ReportEvidence
          state={state}
          replay={replay}
          onSelect={onSelectReport}
          onLocate={onLocate}
          reportHeadingRef={reportHeadingRef}
        />
      );
    }
    if (tab === "trend" && comparison.hasCosts) {
      return (
        <ReplayTrend
          comparison={comparison}
          replay={replay}
          hour={clock.hour}
          onChangeHour={clock.goTo}
        />
      );
    }
    if (tab === "comparison" && comparison.response?.route_found) {
      return (
        <RouteComparison
          response={comparison.response}
          onShowRoute={onShowRoute}
          onShowReports={() => onChangeTab("evidence")}
          onShowTrend={() => onChangeTab("trend")}
        />
      );
    }
    return (
      <p role="status" className={styles.hint}>
        {getHint(comparison, planner)}
      </p>
    );
  }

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
          {getContent(scenario.replay)}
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

/** Says why there are no costs to show, and what the user can do. */
function getHint(
  { loading, response }: ReplayState["comparison"],
  { comparedRoute, canCompare }: RoutePlannerState,
) {
  if (loading) return "Comparing routes for this hour…";
  if (response) return "There is no route between these two points.";
  if (comparedRoute) return "There is no comparison for this hour yet.";
  if (canCompare) return "Press “Compare routes” to compare these two points.";
  return "Choose a start point and a destination, then press “Compare routes”.";
}
