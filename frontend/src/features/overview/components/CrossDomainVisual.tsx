"use client";

import type { CSSProperties } from "react";
import PlatformIcon from "@/components/common/PlatformIcon";
import BrandMark from "@/components/layout/BrandMark";
import { useSignalFlow } from "../hooks/useSignalFlow";
import { DOMAINS, ENGINE } from "../signal-flow";
import styles from "./CrossDomainVisual.module.css";

const DESCRIPTION =
  "Diagram of the planned PLEXA architecture. Environment, mobility, citizen signals " +
  "and infrastructure each connect to the Cascading Engine in the centre.";

/**
 * The animated diagram in the hero. useSignalFlow decides what is active;
 * the CSS file next to this one does the movement.
 */
export default function CrossDomainVisual() {
  const signal = useSignalFlow();
  const travel = signal?.travel;

  return (
    <figure className={styles.visual}>
      <p className={styles.label}>Conceptual cross-domain network</p>

      <div className={styles.diagram} role="img" aria-label={DESCRIPTION}>
        <div className={styles.basemap} />

        <svg className={styles.lines}>
          {DOMAINS.map(({ id, x, y }) => (
            <line
              key={id}
              className={styles.connection}
              x1={`${x}%`}
              y1={`${y}%`}
              x2={`${ENGINE.x}%`}
              y2={`${ENGINE.y}%`}
            />
          ))}
        </svg>

        {/* A new key makes React replace the element, which restarts its CSS animation. */}
        {signal && travel && (
          <div
            key={signal.step}
            className={styles.signal}
            style={
              {
                "--from-x": `${travel.from.x}%`,
                "--from-y": `${travel.from.y}%`,
                "--to-x": `${travel.to.x}%`,
                "--to-y": `${travel.to.y}%`,
                "--duration": `${signal.duration}ms`,
              } as CSSProperties
            }
          >
            <svg className={styles.lines}>
              <line
                className={styles.trail}
                pathLength={1}
                x1={`${travel.from.x}%`}
                y1={`${travel.from.y}%`}
                x2={`${travel.to.x}%`}
                y2={`${travel.to.y}%`}
              />
            </svg>
            <span className={styles.pulse} />
          </div>
        )}

        {DOMAINS.map(({ id, label, detail, icon, x, y }) => (
          <div
            key={id}
            className={`${styles.node} ${styles[id]}`}
            style={{ "--x": `${x}%`, "--y": `${y}%` } as CSSProperties}
            data-active={signal?.activeDomain === id}
          >
            <span className={styles.nodeIcon}>
              <PlatformIcon name={icon} />
            </span>
            <span>
              <strong>{label}</strong>
              <small>{detail}</small>
            </span>
          </div>
        ))}

        <div
          className={styles.engine}
          data-active={signal?.engineActive ?? false}
        >
          <BrandMark />
          <strong>
            Cascading
            <br />
            Engine
          </strong>
        </div>
      </div>

      <figcaption className={styles.caption}>
        Illustrative signal flow · not live infrastructure
      </figcaption>
    </figure>
  );
}
