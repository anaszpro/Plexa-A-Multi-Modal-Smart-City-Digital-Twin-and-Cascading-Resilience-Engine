import styles from "./SectionHeading.module.css";

interface SectionHeadingProps {
  id: string;
  title: string;
  description: string;
  badge?: string;
}

/** Title and one-line description above a section, with an optional label on the right. */
export default function SectionHeading({
  id,
  title,
  description,
  badge,
}: SectionHeadingProps) {
  return (
    <div className={styles.heading}>
      <div>
        <h2 id={id}>{title}</h2>
        <p>{description}</p>
      </div>
      {badge && <span className={styles.badge}>{badge}</span>}
    </div>
  );
}
