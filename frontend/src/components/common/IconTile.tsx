import PlatformIcon, { type IconName } from "./PlatformIcon";
import styles from "./IconTile.module.css";

interface IconTileProps {
  icon: IconName;
  tone?: "green" | "blue" | "amber" | "indigo";
}

/** An icon on a small tinted square, used in card headings. */
export default function IconTile({ icon, tone = "green" }: IconTileProps) {
  return (
    <span className={`${styles.tile} ${styles[tone]}`}>
      <PlatformIcon name={icon} />
    </span>
  );
}
