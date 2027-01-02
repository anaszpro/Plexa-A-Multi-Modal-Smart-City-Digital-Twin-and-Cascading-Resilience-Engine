import type { IconName } from "@/components/common/PlatformIcon";

/*
 * The story told by the Overview animation: one domain sends a signal to the
 * Cascading Engine, and the engine passes it on to another domain.
 * This is a picture of the architecture. It uses no live or modelled data.
 */

export type DomainId =
  "environment" | "mobility" | "citizen-signals" | "infrastructure";

interface Point {
  /** Position in the picture, as a percentage of its width and height. */
  x: number;
  y: number;
}

export interface Domain extends Point {
  id: DomainId;
  label: string;
  detail: string;
  icon: IconName;
}

export const ENGINE: Point = { x: 50, y: 50 };

export const DOMAINS: Domain[] = [
  {
    id: "environment",
    label: "Environment",
    detail: "Hazard signals",
    icon: "cloud-rain",
    x: 22,
    y: 28,
  },
  {
    id: "mobility",
    label: "Mobility",
    detail: "Road networks",
    icon: "route",
    x: 78,
    y: 28,
  },
  {
    id: "citizen-signals",
    label: "Citizen signals",
    detail: "Incident evidence",
    icon: "report",
    x: 22,
    y: 72,
  },
  {
    id: "infrastructure",
    label: "Infrastructure",
    detail: "Utility dependencies",
    icon: "bolt",
    x: 78,
    y: 72,
  },
];

/** Who signals whom, in order. The list repeats for as long as the page is open. */
const SIGNALS: { from: DomainId; to: DomainId }[] = [
  { from: "environment", to: "mobility" },
  { from: "mobility", to: "infrastructure" },
  { from: "infrastructure", to: "citizen-signals" },
  { from: "citizen-signals", to: "environment" },
];

/** Every signal goes through these four phases. Durations are in milliseconds. */
const PHASES = [
  { name: "to-engine", duration: 1350 },
  { name: "in-engine", duration: 450 },
  { name: "to-domain", duration: 1350 },
  { name: "arrived", duration: 450 },
] as const;

export const STEP_COUNT = SIGNALS.length * PHASES.length;

export interface SignalStep {
  duration: number;
  /** Boxes to light up. */
  activeDomain: DomainId | null;
  engineActive: boolean;
  /** The line the signal travels along, or null while it waits. */
  travel: { from: Point; to: Point } | null;
}

function findDomain(id: DomainId) {
  return DOMAINS.find((domain) => domain.id === id)!;
}

/** A point on the line from a domain (progress 0) to the engine (progress 1). */
function pointOnLine(domain: Domain, progress: number): Point {
  return {
    x: domain.x + (ENGINE.x - domain.x) * progress,
    y: domain.y + (ENGINE.y - domain.y) * progress,
  };
}

/*
 * The boxes cover both ends of each line. Starting and stopping near their edges
 * keeps the moving signal visible for almost the whole trip.
 */
const DOMAIN_EDGE = 0.38;
const ENGINE_EDGE = 0.74;

/** Turns a step number (0 to STEP_COUNT - 1) into what the picture should show. */
export function getSignalStep(step: number): SignalStep {
  const signal = SIGNALS[Math.floor(step / PHASES.length) % SIGNALS.length];
  const { name, duration } = PHASES[step % PHASES.length];
  const from = findDomain(signal.from);
  const to = findDomain(signal.to);

  switch (name) {
    case "to-engine":
      return {
        duration,
        activeDomain: from.id,
        engineActive: false,
        travel: {
          from: pointOnLine(from, DOMAIN_EDGE),
          to: pointOnLine(from, ENGINE_EDGE),
        },
      };
    case "in-engine":
      return { duration, activeDomain: null, engineActive: true, travel: null };
    case "to-domain":
      return {
        duration,
        activeDomain: to.id,
        engineActive: true,
        travel: {
          from: pointOnLine(to, ENGINE_EDGE),
          to: pointOnLine(to, DOMAIN_EDGE),
        },
      };
    case "arrived":
      return {
        duration,
        activeDomain: to.id,
        engineActive: false,
        travel: null,
      };
  }
}
