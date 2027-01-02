import type { Limit } from "../texts";
import styles from "./Limitations.module.css";

/** What the main figure does not show. The last sentence is always true. */
export default function Limitations({ limits }: { limits: Limit[] }) {
  return (
    <aside className={styles.note} aria-labelledby="limitations-heading">
      <h3 id="limitations-heading">Important limitations</h3>
      <ul>
        {limits.map(({ topic, text }) => (
          <li key={text}>
            <b>{topic}:</b> {text}
          </li>
        ))}
        <li>These tests do not show how a deployed system would perform.</li>
      </ul>
    </aside>
  );
}
