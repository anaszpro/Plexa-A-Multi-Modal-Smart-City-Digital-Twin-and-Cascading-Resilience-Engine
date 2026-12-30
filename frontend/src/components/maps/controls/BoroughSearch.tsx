import { useState } from "react";
import Button from "@/components/common/Button";
import { BOROUGHS } from "../places";
import MapPopupCard from "./MapPopupCard";
import styles from "./BoroughSearch.module.css";

const WHOLE_CITY = "Whole city";

interface BoroughSearchProps {
  /** Gets null for the whole city. */
  onFind: (borough: (typeof BOROUGHS)[number] | null) => void;
  onClose: () => void;
}

/** Moves the map to a borough. */
export default function BoroughSearch({ onFind, onClose }: BoroughSearchProps) {
  const [name, setName] = useState(WHOLE_CITY);

  return (
    <MapPopupCard title="Find on map" onClose={onClose}>
      <div className={styles.fields}>
        <select
          aria-label="Borough"
          value={name}
          onChange={(event) => setName(event.target.value)}
        >
          <option>{WHOLE_CITY}</option>
          {BOROUGHS.map((borough) => (
            <option key={borough.name}>{borough.name}</option>
          ))}
        </select>
        <Button
          variant="secondary"
          onClick={() =>
            onFind(BOROUGHS.find((borough) => borough.name === name) ?? null)
          }
        >
          Zoom to selection
        </Button>
      </div>
    </MapPopupCard>
  );
}
