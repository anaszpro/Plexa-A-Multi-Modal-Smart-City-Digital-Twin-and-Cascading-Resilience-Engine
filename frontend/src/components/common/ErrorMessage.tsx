import type { ReactNode } from "react";
import Button from "./Button";
import styles from "./ErrorMessage.module.css";

interface ErrorMessageProps {
  children: ReactNode;
  onRetry: () => void;
}

/** Says what went wrong and offers to try again. Screen readers announce it at once. */
export default function ErrorMessage({ children, onRetry }: ErrorMessageProps) {
  return (
    <div role="alert" className={styles.message}>
      <p>{children}</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
