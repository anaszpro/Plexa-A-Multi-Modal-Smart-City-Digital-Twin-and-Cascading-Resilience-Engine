import styles from "./Stats.module.css";

interface StatsProps {
  stats: { label: string; value: string }[];
}

/** Important numbers in boxes next to each other. */
export default function Stats({ stats }: StatsProps) {
  return (
    <dl className={styles.stats}>
      {stats.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
