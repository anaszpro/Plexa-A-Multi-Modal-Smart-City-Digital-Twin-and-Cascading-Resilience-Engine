import Image from "next/image";
import Card from "@/components/common/Card";
import IconTile from "@/components/common/IconTile";
import SectionHeading from "@/components/common/SectionHeading";
import TextLink from "@/components/common/TextLink";
import { ROUTES } from "@/config/navigation";
import { FEATURED_SCENARIO } from "@/features/scenarios/scenarios";
import styles from "./PrototypeAccess.module.css";

/** Ways into the working prototype: two workspaces and one featured demonstration. */
export default function PrototypeAccess() {
  return (
    <section aria-labelledby="prototype-heading">
      <SectionHeading
        id="prototype-heading"
        title="Explore the current prototype"
        description="A mobility-focused implementation with environmental context and incident evidence."
      />

      <div className={styles.grid}>
        <Card className={styles.workspace}>
          <div className={styles.title}>
            <IconTile icon="route" />
            <h3>Route Intelligence</h3>
          </div>
          <p>
            Explore road networks, inspect incident evidence and compare modeled
            route costs.
          </p>
          <TextLink href={ROUTES.routeIntelligence}>Open workspace</TextLink>
        </Card>

        <Card className={styles.workspace}>
          <div className={styles.title}>
            <IconTile icon="chart" tone="indigo" />
            <h3>Research &amp; Evaluation</h3>
          </div>
          <p>
            Review model benchmarks, prediction errors, uncertainty and
            limitations.
          </p>
          <TextLink href={ROUTES.research}>View model evidence</TextLink>
        </Card>

        <Card className={styles.demo}>
          <div className={styles.picture}>
            <Image
              src="/images/overview/hurricane-ida-scene.jpg"
              alt="Illustration of heavy rain over New York City"
              fill
              sizes="(max-width: 600px) 250px, 360px"
            />
          </div>
          <div className={styles.demoText}>
            <p className={styles.demoLabel}>Featured demonstration</p>
            <h3>{FEATURED_SCENARIO.name}</h3>
            <p>
              {FEATURED_SCENARIO.place} · {FEATURED_SCENARIO.dates}
            </p>
            <TextLink href={FEATURED_SCENARIO.href} icon="arrow-right">
              Launch replay
            </TextLink>
          </div>
        </Card>
      </div>

      <p className={styles.note}>
        Target architecture shown above. The current prototype demonstrates a
        mobility-focused slice; it is not a live multi-domain control system.
      </p>
    </section>
  );
}
