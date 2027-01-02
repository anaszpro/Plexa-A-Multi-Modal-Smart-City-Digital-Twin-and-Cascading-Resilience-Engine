import { type ReactNode, useEffect, useRef } from "react";
import Card from "@/components/common/Card";
import IconButton from "@/components/common/IconButton";
import styles from "./MapPopupCard.module.css";

interface MapPopupCardProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** The small window that opens next to the toolbar, used for the layers and the search. */
export default function MapPopupCard({
  title,
  onClose,
  children,
}: MapPopupCardProps) {
  // The keyboard goes into the popup, and back to where it was when the popup closes.
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    return () => {
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    <Card as="section" floating className={styles.popup} aria-label={title}>
      <div className={styles.title}>
        <h2>{title}</h2>
        <IconButton
          ref={closeRef}
          icon="close"
          label="Close"
          onClick={onClose}
        />
      </div>
      {children}
    </Card>
  );
}
