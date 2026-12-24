import { Fragment, type CSSProperties } from "react";
import styles from "./ask.module.css";

const MAX_DELAY_INDEX = 16;
const STAGGER_MS = 13;

export function RollText({ text, className = "" }: { text: string; className?: string }) {
  const words = text.split(" ");
  let charIndex = 0;

  return (
    <span className={`${styles.rollText} ${className}`}>
      <span className={styles.srOnly}>{text}</span>
      <span aria-hidden="true" className={styles.rollVisual}>
        {words.map((word, wordIndex) => {
          const chars = Array.from(word);
          const wordNode = (
            <span key={`word-${wordIndex}`} className={styles.rollWord}>
              {chars.map((char, index) => {
                const delay = Math.min(charIndex++, MAX_DELAY_INDEX) * STAGGER_MS;
                return (
                  <span key={index} className={styles.rollChar}>
                    <span
                      className={styles.rollTrack}
                      style={{ "--d": `${delay}ms` } as CSSProperties}
                    >
                      <span className={styles.rollGlyph}>{char}</span>
                      <span className={styles.rollGlyph}>{char}</span>
                    </span>
                  </span>
                );
              })}
            </span>
          );

          return (
            <Fragment key={`part-${wordIndex}`}>
              {wordNode}
              {wordIndex < words.length - 1 ? " " : null}
            </Fragment>
          );
        })}
      </span>
    </span>
  );
}
