"use client";

import type { Map as LeafletMap } from "leaflet";
import { useSelectedLayoutSegment } from "next/navigation";
import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import CityMapLoader from "@/components/maps/CityMapLoader";
import BoroughSearch from "@/components/maps/controls/BoroughSearch";
import LayerPanel from "@/components/maps/controls/LayerPanel";
import MapLegend from "@/components/maps/controls/MapLegend";
import MapToolbar, {
  type MapPopup,
} from "@/components/maps/controls/MapToolbar";
import { useMapView } from "@/components/maps/useMapView";
import {
  type ExampleRoute,
  findScenario,
} from "@/features/scenarios/scenarios";
import { useFullscreen } from "@/hooks/useFullscreen";
import { hasRoadWarning } from "@/services/routes/costs";
import { getRouteCorners } from "@/services/routes/geometry";
import AnalysisPanel, { type AnalysisTab } from "./components/AnalysisPanel";
import ClimateMobilityCard from "./components/ClimateMobilityCard";
import MapNotice from "./components/MapNotice";
import MapStatus from "./components/MapStatus";
import ReplayTimeline from "./components/ReplayTimeline";
import RoutePlanner from "./components/planner/RoutePlanner";
import { useReplay } from "./hooks/useReplay";
import { useRoutePlanner } from "./hooks/useRoutePlanner";
import styles from "./RouteWorkspace.module.css";

const ALL_LAYERS = {
  streets: true,
  names: true,
  reports: true,
  warnings: true,
  routes: true,
};

/**
 * Route Intelligence: one map with panels on top of it. The address decides what it shows:
 * /route-intelligence is the city, and /route-intelligence/ida replays a scenario.
 *
 * This component only connects the parts. The hooks load and keep the data, and the
 * components in ./components and components/maps show it.
 */
export default function RouteWorkspace() {
  const scenario = findScenario(useSelectedLayoutSegment());
  const planner = useRoutePlanner(scenario?.examples ?? []);
  const [tab, setTab] = useState<AnalysisTab>("comparison");
  // Until the user opens or closes the panel, it is open in a scenario and closed in the city.
  const [panelChoice, setPanelChoice] = useState<boolean | null>(null);
  const panelOpen = panelChoice ?? scenario !== null;
  const [signalsOpen, setSignalsOpen] = useState(true);

  const replay = useReplay({
    scenario,
    route: planner.comparedRoute,
    evidenceOpen: panelOpen && tab === "evidence",
  });
  const { response } = replay.comparison;

  const [layers, setLayers] = useState(ALL_LAYERS);
  const [popup, setPopup] = useState<MapPopup | null>(null);

  const workspaceRef = useRef<HTMLDivElement>(null);
  const { isFullscreen, isSupported, toggleFullscreen } =
    useFullscreen(workspaceRef);

  // The map, and what it shows when the page moves it
  const [map, setMap] = useState<LeafletMap | null>(null);
  const freeAreaRef = useRef<HTMLDivElement>(null);
  const view = useMapView(map, freeAreaRef);

  const { origin, destination } = planner;
  const showRoute =
    origin && destination
      ? () => view.showRoute(getRouteCorners(origin, destination, response))
      : undefined;

  // A detour can reach further than the two points, so a new answer fits the route again.
  const fitNewAnswer = useEffectEvent(() => {
    if (response && view.isShowing("route")) showRoute?.();
  });
  useEffect(() => fitNewAnswer(), [response]);

  // Opening a scenario keeps the map. Going back to the city overview leaves the route.
  const leaveRoute = useEffectEvent(() => {
    if (!scenario && view.isShowing("route")) view.showCity();
  });
  useEffect(() => leaveRoute(), [scenario]);

  const reportHeadingRef = useRef<HTMLHeadingElement>(null);
  const selectReport = replay.selectedReport.select;
  const openReport = useCallback(
    (incidentId: string) => {
      // flushSync puts the report on the page at once, so that it can take the focus.
      flushSync(() => {
        selectReport(incidentId);
        setTab("evidence");
        setPanelChoice(true);
      });
      reportHeadingRef.current?.focus();
    },
    [selectReport],
  );

  function openRoute() {
    setTab("comparison");
    setPanelChoice(true);
    showRoute?.();
  }

  function compareRoutes() {
    planner.compare();
    openRoute();
  }

  function showExample(example: ExampleRoute) {
    planner.showExample(example);
    view.showRoute(getRouteCorners(example.origin, example.destination, null));
  }

  function closeOnEscape({ key }: KeyboardEvent) {
    if (key !== "Escape") return;
    setPopup(null);
    planner.stopPicking();
  }

  return (
    <div
      ref={workspaceRef}
      className={styles.workspace}
      onKeyDown={closeOnEscape}
    >
      <div className={styles.map}>
        <CityMapLoader
          mapRef={setMap}
          layers={layers}
          incidents={replay.reports.incidents}
          selectedIncident={replay.selectedReport.incident}
          onSelectIncident={openReport}
          start={origin}
          destination={destination}
          routes={response}
          routeName={planner.example?.name ?? "Your route"}
          onOpenRoute={openRoute}
          onPickPoint={planner.pickingRole ? planner.pickPoint : undefined}
        />
      </div>
      <div ref={freeAreaRef} className={styles.freeArea} />

      <div className={styles.tools}>
        <MapToolbar
          popup={popup}
          onTogglePopup={(next) => setPopup(popup === next ? null : next)}
          onShowCity={view.showCity}
          onShowRoute={showRoute}
          onZoomIn={() => map?.zoomIn()}
          onZoomOut={() => map?.zoomOut()}
          namesVisible={layers.names}
          onToggleNames={() => setLayers({ ...layers, names: !layers.names })}
          isFullscreen={isFullscreen}
          onToggleFullscreen={isSupported ? toggleFullscreen : undefined}
        />
      </div>
      {popup && (
        <div className={styles.popup}>
          {popup === "layers" ? (
            <LayerPanel
              layers={layers}
              onChange={setLayers}
              scenarioOpen={scenario !== null}
              onClose={() => setPopup(null)}
            />
          ) : (
            <BoroughSearch
              onFind={(borough) =>
                borough ? view.showBorough(borough.bounds) : view.showCity()
              }
              onClose={() => setPopup(null)}
            />
          )}
        </div>
      )}

      <div className={styles.status}>
        <MapStatus scenario={scenario} response={response} />
        <MapNotice planner={planner} replay={scenario && replay} />
      </div>

      <div className={styles.left}>
        <div className={styles.planner}>
          <RoutePlanner
            scenario={scenario}
            planner={planner}
            onLocate={view.showPoint}
            comparing={replay.comparison.loading}
            onCompare={compareRoutes}
            onShowExample={showExample}
          />
        </div>
        {scenario && (
          <div className={styles.signals}>
            <ClimateMobilityCard
              comparison={replay.comparison}
              timeZone={scenario.replay.timeZone}
              open={signalsOpen}
              onToggle={() => setSignalsOpen(!signalsOpen)}
            />
          </div>
        )}
      </div>

      <div className={styles.legend}>
        <MapLegend
          layers={layers}
          reportsShown={scenario !== null}
          routesShown={response?.route_found === true}
          twoRoutes={response?.changed_from_shortest === true}
          warningsShown={response !== null && hasRoadWarning(response)}
        />
      </div>

      {scenario && (
        <div className={styles.timeline}>
          <ReplayTimeline
            scenario={scenario}
            hour={replay.clock.hour}
            playing={replay.playing}
            canPlay={replay.canPlay}
            warningHours={replay.comparison.answersByHour.map(
              (answer) => answer !== null && hasRoadWarning(answer),
            )}
            firstWarning={planner.example?.warningHour ?? null}
            onChange={replay.clock.goTo}
            onTogglePlaying={replay.clock.togglePlaying}
          />
        </div>
      )}

      <div className={styles.panel}>
        <AnalysisPanel
          scenario={scenario}
          state={replay}
          planner={planner}
          open={panelOpen}
          onToggle={() => setPanelChoice(!panelOpen)}
          tab={tab}
          onChangeTab={setTab}
          onShowRoute={() => showRoute?.()}
          onSelectReport={openReport}
          onLocate={view.showPoint}
          reportHeadingRef={reportHeadingRef}
        />
      </div>
    </div>
  );
}
