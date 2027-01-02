import { type KeyboardEvent, type ReactNode, useId } from "react";
import styles from "./Tabs.module.css";

interface TabsProps<Id extends string> {
  /** Names the group for screen readers. */
  label: string;
  tabs: { id: Id; label: string }[];
  active: Id;
  onChange: (id: Id) => void;
  /** The content of the active tab. */
  children: ReactNode;
}

/** A row of tabs with the content of the active one below it. */
export default function Tabs<Id extends string>({
  label,
  tabs,
  active,
  onChange,
  children,
}: TabsProps<Id>) {
  const groupId = useId();

  // The usual keyboard pattern: Tab enters the row, the arrow keys move inside it.
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();

    const index = tabs.findIndex(({ id }) => id === active);
    const next = (index + step + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    event.currentTarget.querySelectorAll("button")[next].focus();
  }

  return (
    <>
      <div
        role="tablist"
        aria-label={label}
        className={styles.list}
        onKeyDown={handleKeyDown}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${groupId}-${tab.id}`}
            aria-selected={tab.id === active}
            aria-controls={`${groupId}-content`}
            tabIndex={tab.id === active ? 0 : -1}
            className={styles.tab}
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        id={`${groupId}-content`}
        role="tabpanel"
        aria-labelledby={`${groupId}-${active}`}
      >
        {children}
      </div>
    </>
  );
}
