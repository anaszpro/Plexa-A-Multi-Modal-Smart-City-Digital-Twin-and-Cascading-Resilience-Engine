import Card from "@/components/common/Card";
import IconTile from "@/components/common/IconTile";
import PlatformIcon from "@/components/common/PlatformIcon";
import SectionHeading from "@/components/common/SectionHeading";
import styles from "./ArchitectureFlow.module.css";

/** The four layers of the planned system, in the order data moves through them. */
const LAYERS = [
  {
    layer: "Data & perception",
    title: "Data ingestion",
    description:
      "Combine city data, weather, incident reports and geographic networks.",
    icon: "database",
    tone: "green",
  },
  {
    layer: "Domain intelligence",
    title: "Specialized models",
    description:
      "Extract signals from mobility, environment, infrastructure and citizen reports.",
    icon: "layers",
    tone: "blue",
  },
  {
    layer: "Cross-domain engine",
    title: "Cascading analysis",
    description:
      "Link domain outputs and explore how failures can propagate across systems.",
    icon: "network",
    tone: "green",
    highlighted: true,
  },
  {
    layer: "Decision support",
    title: "Digital twin & action",
    description:
      "Visualize network impacts and compare interventions for human decision-making.",
    icon: "monitor",
    tone: "amber",
  },
] as const;

export default function ArchitectureFlow() {
  return (
    <section aria-labelledby="architecture-heading">
      <SectionHeading
        id="architecture-heading"
        title="Platform architecture"
        description="From urban data to connected decision support."
        badge="Target system design"
      />

      <ol className={styles.flow}>
        {LAYERS.map((item, index) => (
          <Card
            as="li"
            key={item.title}
            className={styles.step}
            highlighted={"highlighted" in item}
          >
            <p className={styles.layer}>
              <IconTile icon={item.icon} tone={item.tone} />
              {item.layer}
            </p>
            <h3>{item.title}</h3>
            <p className={styles.description}>{item.description}</p>

            {index < LAYERS.length - 1 && (
              <PlatformIcon name="arrow-right" className={styles.arrow} />
            )}
          </Card>
        ))}
      </ol>
    </section>
  );
}
