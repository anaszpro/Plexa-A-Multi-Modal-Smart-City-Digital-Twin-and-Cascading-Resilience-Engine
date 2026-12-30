import type { LayerVisibility } from "../types";
import MapPopupCard from "./MapPopupCard";
import styles from "./LayerPanel.module.css";

interface LayerOption {
  /** Left out for layers that the backend cannot fill yet. */
  layer?: keyof LayerVisibility;
  label: string;
  color: string;
  /** Only filled while a scenario is open. */
  needsScenario?: boolean;
}

const LAYER_OPTIONS: LayerOption[] = [
  {
    layer: "streets",
    label: "Streets and highways",
    color: "var(--color-map-highway)",
  },
  {
    layer: "reports",
    label: "Incident reports",
    color: "var(--color-map-flood)",
    needsScenario: true,
  },
  {
    layer: "warnings",
    label: "Road warnings",
    color: "var(--color-warning)",
    needsScenario: true,
  },
  {
    layer: "routes",
    label: "Route comparison",
    color: "var(--color-route-recommended)",
    needsScenario: true,
  },
  { label: "Rainfall", color: "var(--color-map-other)" },
  { label: "Traffic estimates", color: "var(--color-map-other)" },
];

interface LayerPanelProps {
  layers: LayerVisibility;
  onChange: (layers: LayerVisibility) => void;
  scenarioOpen: boolean;
  onClose: () => void;
}

/** Turns the layers of the map on and off. Layers without data say so. */
export default function LayerPanel({
  layers,
  onChange,
  scenarioOpen,
  onClose,
}: LayerPanelProps) {
  return (
    <MapPopupCard title="Map layers" onClose={onClose}>
      <ul className={styles.list}>
        {LAYER_OPTIONS.map(({ layer, label, color, needsScenario }) => {
          const waitsForScenario = needsScenario && !scenarioOpen;
          const available = layer !== undefined && !waitsForScenario;

          return (
            <li key={label}>
              <label className={available ? "" : styles.unavailable}>
                <i style={{ background: color }} aria-hidden="true" />
                <span>
                  {label}
                  {!layer && <small>Not available yet</small>}
                  {waitsForScenario && <small>Open a scenario first</small>}
                </span>
                <input
                  type="checkbox"
                  disabled={!available}
                  checked={available && layers[layer]}
                  onChange={(event) =>
                    layer &&
                    onChange({ ...layers, [layer]: event.target.checked })
                  }
                />
              </label>
            </li>
          );
        })}
      </ul>
    </MapPopupCard>
  );
}
