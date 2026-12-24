"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useIsomorphicLayoutEffect } from "@/lib/ask/use-isomorphic-layout-effect";
import { bootState, revealBoot } from "./ask-events";
import { ensureGsap } from "./ask-motion";
import styles from "./ask.module.css";

const BOOT_KEY = "ask-receiver-boot";

export function AskBoot({ pieceCount }: { pieceCount: number }) {
  const [phase, setPhase] = useState<"idle" | "show" | "done">("idle");
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const countRef = useRef<HTMLSpanElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;

    try {
      seen = window.sessionStorage.getItem(BOOT_KEY) === "1";
    } catch {
      seen = false;
    }

    if (reduced || seen) {
      bootState.playing = false;
      bootState.revealed = true;
      return;
    }

    try {
      window.sessionStorage.setItem(BOOT_KEY, "1");
    } catch {
      // Storage can be blocked; the intro still plays once per mount.
    }

    bootState.playing = true;
    bootState.revealed = false;
    setPhase("show");
  }, []);

  useEffect(() => {
    if (phase !== "show") return;

    const overlay = overlayRef.current;
    if (!overlay) return;

    ensureGsap();

    const rule = overlay.querySelector<HTMLElement>(`.${styles.bootRuleFill}`);
    const counter = { value: 0 };
    const timeline = gsap.timeline({
      defaults: { ease: "expo.out" },
      onComplete: () => setPhase("done"),
    });

    timeline
      .fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.92, ease: "power2.inOut" }, 0)
      .to(
        counter,
        {
          value: pieceCount,
          duration: 0.78,
          ease: "power2.out",
          onUpdate: () => {
            if (countRef.current) {
              countRef.current.textContent = String(Math.round(counter.value)).padStart(3, "0");
            }
          },
        },
        0,
      )
      .call(() => revealBoot(), [], 0.82)
      .to(overlay, { yPercent: -100, duration: 0.5, ease: "power3.inOut" }, 0.9);

    const skip = () => timeline.timeScale(5);
    window.addEventListener("keydown", skip, { once: true });
    overlay.addEventListener("pointerdown", skip, { once: true });

    return () => {
      window.removeEventListener("keydown", skip);
      timeline.kill();
      bootState.playing = false;
    };
  }, [phase, pieceCount]);

  if (phase !== "show") return null;

  return (
    <div ref={overlayRef} className={styles.boot} aria-hidden="true">
      <div className={styles.bootInner}>
        <p className={styles.bootLabel}>TUNING THE RECORD</p>
        <p className={styles.bootCount}>
          <span ref={countRef}>000</span>
          <span className={styles.bootOf}>/ {String(pieceCount).padStart(3, "0")}</span>
        </p>
        <div className={styles.bootRule}>
          <span className={styles.bootRuleFill} />
        </div>
        <p className={styles.bootHint}>public entries, four channels</p>
      </div>
    </div>
  );
}
