import type { LatLngBoundsLiteral, Map as LeafletMap } from "leaflet";
import { type RefObject, useEffect, useEffectEvent, useRef } from "react";
import { CITY_BOUNDS } from "./places";
import type { MapPoint } from "./types";

interface View {
  subject: "city" | "route" | "place";
  /** Two corners. Everything between them becomes visible. */
  area: LatLngBoundsLiteral;
  maxZoom: number;
  /** Pixels between this area and the edge of the free area. */
  margin: number;
}

const WHOLE_CITY: View = {
  subject: "city",
  area: CITY_BOUNDS,
  maxZoom: 12,
  margin: 20,
};

/**
 * Moves the map. Panels cover a part of it, so everything is fitted into the free area:
 * an empty element in the page layout that marks the space between the panels.
 */
export function useMapView(
  map: LeafletMap | null,
  freeAreaRef: RefObject<HTMLElement | null>,
) {
  // What the map shows. Null after the user has moved it.
  const viewRef = useRef<View | null>(WHOLE_CITY);
  const movedByPageRef = useRef(false);

  function show(view: View) {
    const freeArea = freeAreaRef.current;
    if (!map || !freeArea) return;

    const mapBox = map.getContainer().getBoundingClientRect();
    const freeBox = freeArea.getBoundingClientRect();
    if (freeBox.width === 0 || freeBox.height === 0) return; // the page is hidden

    const margin = Math.min(view.margin, freeBox.width / 4, freeBox.height / 4);
    const left = freeBox.left - mapBox.left + margin;
    const top = freeBox.top - mapBox.top + margin;
    const right = mapBox.right - freeBox.right + margin;
    const bottom = mapBox.bottom - freeBox.bottom + margin;

    const covered = map.getSize(); // a copy that hands the two sums to Leaflet
    covered.x = left + right;
    covered.y = top + bottom;
    const zoom = Math.min(
      view.maxZoom,
      map.getBoundsZoom(view.area, false, covered),
    );

    movedByPageRef.current = true;
    map.fitBounds(view.area, {
      paddingTopLeft: [left, top],
      paddingBottomRight: [right, bottom],
      // Close up, street names are only sharp at whole zoom levels.
      maxZoom: zoom > 14 ? Math.floor(zoom) : zoom,
      animate: false,
    });
    movedByPageRef.current = false;
    viewRef.current = view;
  }

  // A new map starts with the last view. It is new after a visit to another page, too.
  const startMap = useEffectEvent(() => show(viewRef.current ?? WHOLE_CITY));
  useEffect(() => startMap(), [map]);

  // When the window or a panel changes its size, the same view is fitted again.
  const fitAgain = useEffectEvent(() => {
    map?.invalidateSize();
    if (viewRef.current) show(viewRef.current);
  });

  useEffect(() => {
    const freeArea = freeAreaRef.current;
    if (!map || !freeArea) return;

    const forgetView = () => {
      if (!movedByPageRef.current) viewRef.current = null;
    };
    const observer = new ResizeObserver(() => fitAgain());

    map.on("movestart", forgetView);
    observer.observe(map.getContainer());
    observer.observe(freeArea);
    return () => {
      map.off("movestart", forgetView);
      observer.disconnect();
    };
  }, [map, freeAreaRef]);

  return {
    isShowing: (subject: View["subject"]) =>
      viewRef.current?.subject === subject,
    showCity: () => show(WHOLE_CITY),
    showRoute: (area: LatLngBoundsLiteral) =>
      show({ subject: "route", area, maxZoom: 17, margin: 56 }),
    showBorough: (area: LatLngBoundsLiteral) =>
      show({ subject: "place", area, maxZoom: 17, margin: 56 }),
    showPoint: ({ latitude, longitude }: MapPoint) => {
      const point: [number, number] = [latitude, longitude];
      const area: LatLngBoundsLiteral = [point, point];
      show({ subject: "place", area, maxZoom: 17, margin: 0 });
    },
  };
}
