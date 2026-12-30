import LinkButton from "@/components/common/LinkButton";
import { ROUTES } from "@/config/navigation";
import CrossDomainVisual from "./CrossDomainVisual";
import styles from "./PlatformHero.module.css";

/** The large dark panel: what PLEXA is, the main action, and the animated diagram. */
export default function PlatformHero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-heading">
      <div className={styles.intro}>
        <p className={styles.product}>
          <strong>PLEXA</strong>
          <span>Urban Resilience Intelligence</span>
        </p>
        <h2 id="hero-heading">
          One city.
          <br />
          Connected intelligence.
        </h2>
        <p className={styles.summary}>
          Beyond isolated monitoring, PLEXA is designed to connect domain
          intelligence, trace cascading disruptions and compare response options
          in one city digital twin.
        </p>
        <LinkButton href={ROUTES.routeIntelligence} variant="light">
          Open city intelligence workspace
        </LinkButton>
        <p className={styles.scope}>
          Read-only decision support · Human-in-the-loop
        </p>
      </div>

      <CrossDomainVisual />
    </section>
  );
}
