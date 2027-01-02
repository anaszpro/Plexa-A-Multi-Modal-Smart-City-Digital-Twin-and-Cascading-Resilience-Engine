import { useEffect, useState } from "react";
import { usePageVisible } from "@/hooks/usePageVisible";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getSignalStep, STEP_COUNT } from "../signal-flow";

/**
 * Runs the Overview animation. It starts by itself and repeats.
 * It returns null, and no timer runs, while the tab is hidden or the user prefers
 * reduced motion. Leaving the page also clears the timer (the cleanup function below).
 */
export function useSignalFlow() {
  const isVisible = usePageVisible();
  const prefersReducedMotion = usePrefersReducedMotion();
  const isRunning = isVisible && !prefersReducedMotion;
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isRunning) return;

    const timer = window.setTimeout(
      () => setStep((current) => (current + 1) % STEP_COUNT),
      getSignalStep(step).duration,
    );
    return () => window.clearTimeout(timer);
  }, [isRunning, step]);

  return isRunning ? { step, ...getSignalStep(step) } : null;
}
