import Card from "@/components/common/Card";
import styles from "./EvidenceNotes.module.css";

const NOTES = [
  {
    title: "Climate",
    text: "Next-hour scores and alert flags of the model for flood reports on streets and highways. They are not water depths or calibrated flood probabilities.",
  },
  {
    title: "Incident evidence",
    text: "Classified, unverified reports, with linked road warnings where available. Reports are not confirmed road closures.",
  },
  {
    title: "Mobility & routing",
    text: "Estimated hourly traffic volumes, with every gap in the traffic data shown. The route cost is not a travel time.",
  },
];

/** What the other evidence in PLEXA means. These texts contain no figures. */
export default function EvidenceNotes() {
  return (
    <ul className={styles.notes}>
      {NOTES.map(({ title, text }) => (
        <Card key={title} as="li" className={styles.note}>
          <h2>{title}</h2>
          <p>{text}</p>
        </Card>
      ))}
    </ul>
  );
}
