import type { CSSProperties } from "react";
import styles from "./ask.module.css";

const LOADING_BARS = [0.42, 0.78, 0.54, 0.94, 0.36, 0.68, 0.5];

export function AskLoading() {
  return (
    <div
      className={styles.loadingRoot}
      role="status"
      aria-live="polite"
      aria-label="Loading Ask my AI"
    >
      <div className={styles.loadingInner}>
        <p className={styles.loadingLabel}>TUNING</p>
        <p className={styles.loadingTitle}>Ask my AI</p>
        <div className={styles.loadingBars} aria-hidden="true">
          {LOADING_BARS.map((height, index) => (
            <span
              key={index}
              className={styles.loadingBar}
              style={{ "--i": index, "--h": height } as CSSProperties}
            />
          ))}
        </div>
        <p className={styles.loadingHint}>Locking the record…</p>
      </div>
    </div>
  );
}
