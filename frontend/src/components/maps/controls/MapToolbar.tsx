import IconButton from "@/components/common/IconButton";
import styles from "./MapToolbar.module.css";

export type MapPopup = "layers" | "search";

interface MapToolbarProps {
  /** The popup that is open now. */
  popup: MapPopup | null;
  onTogglePopup: (popup: MapPopup) => void;
  onShowCity: () => void;
  /** Left out while there is no route to show. */
  onShowRoute?: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  namesVisible: boolean;
  onToggleNames: () => void;
  isFullscreen: boolean;
  /** Left out when the browser has no fullscreen mode, for example on an iPhone. */
  onToggleFullscreen?: () => void;
}

/** The buttons at the left edge of the map. */
export default function MapToolbar({
  popup,
  onTogglePopup,
  onShowCity,
  onShowRoute,
  onZoomIn,
  onZoomOut,
  namesVisible,
  onToggleNames,
  isFullscreen,
  onToggleFullscreen,
}: MapToolbarProps) {
  return (
    <div className={styles.toolbar} role="group" aria-label="Map controls">
      <div className={styles.group}>
        <IconButton
          icon="north"
          label="Show the whole city"
          onClick={onShowCity}
        />
      </div>

      <div className={styles.group}>
        <IconButton
          icon="layers"
          label="Map layers"
          aria-expanded={popup === "layers"}
          onClick={() => onTogglePopup("layers")}
        />
        <IconButton
          icon="search"
          label="Find a borough"
          aria-expanded={popup === "search"}
          onClick={() => onTogglePopup("search")}
        />
        <IconButton
          icon="fit-route"
          label="Show the route"
          disabled={!onShowRoute}
          onClick={onShowRoute}
        />
      </div>

      <div className={styles.group}>
        <IconButton icon="plus" label="Zoom in" onClick={onZoomIn} />
        <IconButton icon="minus" label="Zoom out" onClick={onZoomOut} />
      </div>

      <div className={styles.group}>
        <IconButton
          icon="names"
          label="Place names"
          aria-pressed={namesVisible}
          onClick={onToggleNames}
        />
        {onToggleFullscreen && (
          <IconButton
            icon={isFullscreen ? "shrink" : "enlarge"}
            label={isFullscreen ? "Leave fullscreen" : "Fullscreen"}
            onClick={onToggleFullscreen}
          />
        )}
      </div>
    </div>
  );
}
