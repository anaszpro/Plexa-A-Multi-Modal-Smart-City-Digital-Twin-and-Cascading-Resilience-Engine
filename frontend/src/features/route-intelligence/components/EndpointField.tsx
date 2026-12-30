import type { Ref } from "react";
import IconButton from "@/components/common/IconButton";
import type { RouteEndpoint } from "@/features/scenarios/scenarios";
import styles from "./EndpointField.module.css";

interface EndpointFieldProps {
  letter: "A" | "B";
  label: string;
  endpoint: RouteEndpoint | null;
  /** The next click on the map sets this point. */
  picking: boolean;
  onPick: () => void;
  onLocate: (endpoint: RouteEndpoint) => void;
  /** The button that starts picking. */
  ref?: Ref<HTMLButtonElement>;
}

/** One end of the route: a button to choose it on the map, and one to zoom to it. */
export default function EndpointField({
  letter,
  label,
  endpoint,
  picking,
  onPick,
  onLocate,
  ref,
}: EndpointFieldProps) {
  return (
    <div className={`${styles.field} ${picking ? styles.picking : ""}`}>
      <button
        ref={ref}
        type="button"
        className={styles.choose}
        aria-pressed={picking}
        onClick={onPick}
      >
        <span className={styles.letter} aria-hidden="true">
          {letter}
        </span>
        <span>
          <small>{label}</small>
          <strong>
            {picking ? "Click a road…" : (endpoint?.label ?? "Choose on map")}
          </strong>
        </span>
      </button>

      {endpoint && (
        <IconButton
          icon="locate"
          label={`Zoom to ${label.toLowerCase()}`}
          onClick={() => onLocate(endpoint)}
        />
      )}
    </div>
  );
}
