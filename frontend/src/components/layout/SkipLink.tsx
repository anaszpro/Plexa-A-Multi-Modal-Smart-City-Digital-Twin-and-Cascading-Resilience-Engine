import styles from "./SkipLink.module.css";

/** Hidden until a keyboard user presses Tab. It jumps past the header. */
export default function SkipLink() {
  return (
    <a className={styles.link} href="#main-content">
      Skip to main content
    </a>
  );
}
