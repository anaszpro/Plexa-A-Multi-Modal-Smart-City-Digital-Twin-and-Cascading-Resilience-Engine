import styles from "./BrandMark.module.css";

/** The four-tile PLEXA symbol. Decorative: the name is always written beside it. */
export default function BrandMark() {
  return (
    <span className={styles.mark} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
