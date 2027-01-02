import { type ReactNode, useId } from "react";
import Card from "./Card";
import IconButton from "./IconButton";
import styles from "./CollapsibleCard.module.css";

interface CollapsibleCardProps {
  title: string;
  /** One line below the title. It stays visible when the card is closed. */
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  /** For content without buttons or links: the keyboard can then reach and scroll it. */
  textOnly?: boolean;
  children: ReactNode;
}

/** A floating panel that the user can close to see more of the map. */
export default function CollapsibleCard({
  title,
  subtitle,
  open,
  onToggle,
  textOnly = false,
  children,
}: CollapsibleCardProps) {
  const id = useId();

  return (
    <Card
      as="section"
      floating
      className={styles.card}
      aria-labelledby={`${id}-title`}
    >
      <div className={styles.head}>
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <IconButton
          icon={open ? "minus" : "plus"}
          label={open ? `Close ${title}` : `Open ${title}`}
          aria-controls={`${id}-content`}
          aria-expanded={open}
          onClick={onToggle}
        />
      </div>
      <div
        id={`${id}-content`}
        className={styles.content}
        hidden={!open}
        tabIndex={textOnly ? 0 : undefined}
      >
        {children}
      </div>
    </Card>
  );
}
