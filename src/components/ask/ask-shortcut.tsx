"use client";

import { useEffect, useRef } from "react";
import { goToAsk } from "./ask-motion";
import { RollText } from "./roll-text";
import styles from "./ask.module.css";

export function AskShortcut() {
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;

    let pastHero = false;
    let consoleInView = false;
    let manualIntroInView = false;
    let manualInView = false;
    let footerInView = false;

    const update = () => {
      const hidden =
        !pastHero || consoleInView || manualIntroInView || manualInView || footerInView;
      button.setAttribute("data-visible", hidden ? "false" : "true");
    };

    const hero = document.getElementById("ask-top");
    const consoleSection = document.getElementById("ask-record");
    const manualIntro = document.getElementById("manual-intro");
    const manual = document.getElementById("manual");
    const footer = document.getElementById("open-frequencies");

    const heroObserver = new IntersectionObserver(
      ([entry]) => {
        pastHero = !entry.isIntersecting;
        update();
      },
      { threshold: 0 },
    );
    const consoleObserver = new IntersectionObserver(
      ([entry]) => {
        consoleInView = entry.isIntersecting;
        update();
      },
      { threshold: 0.04 },
    );
    const manualIntroObserver = new IntersectionObserver(
      ([entry]) => {
        manualIntroInView = entry.isIntersecting;
        update();
      },
      { threshold: 0.04 },
    );
    const manualObserver = new IntersectionObserver(
      ([entry]) => {
        manualInView = entry.isIntersecting;
        update();
      },
      { threshold: 0.04 },
    );
    const footerObserver = new IntersectionObserver(
      ([entry]) => {
        footerInView = entry.isIntersecting;
        update();
      },
      { threshold: 0.04 },
    );

    if (hero) heroObserver.observe(hero);
    if (consoleSection) consoleObserver.observe(consoleSection);
    if (manualIntro) manualIntroObserver.observe(manualIntro);
    if (manual) manualObserver.observe(manual);
    if (footer) footerObserver.observe(footer);

    return () => {
      heroObserver.disconnect();
      consoleObserver.disconnect();
      manualIntroObserver.disconnect();
      manualObserver.disconnect();
      footerObserver.disconnect();
    };
  }, []);

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`${styles.shortcut} ${styles.hoverRoll} ${styles.press}`}
      data-visible="false"
      onClick={() => goToAsk({ focus: true })}
      aria-label="Ask the record — jump to the question box"
    >
      <span className={styles.shortcutLamp} aria-hidden="true" />
      <RollText text="Ask the record" />
      <span aria-hidden="true">↑</span>
    </button>
  );
}
