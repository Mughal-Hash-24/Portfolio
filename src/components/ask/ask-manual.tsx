"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsomorphicLayoutEffect } from "@/lib/ask/use-isomorphic-layout-effect";
import { ensureGsap } from "./ask-motion";
import { RollText } from "./roll-text";
import type { AskFaqItem } from "./types";
import { addWipeReveal, hideWipe } from "./wipe-reveal";
import styles from "./ask.module.css";

export function AskManual({ faqs }: { faqs: AskFaqItem[] }) {
  const bandRef = useRef<HTMLElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const edgeRef = useRef<HTMLSpanElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    const band = bandRef.current;
    const sheet = sheetRef.current;
    const edge = edgeRef.current;
    const title = titleRef.current;
    const list = listRef.current;

    if (!band || !sheet || !edge || !title || !list) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    ensureGsap();
    gsap.registerPlugin(ScrollTrigger);

    band.dataset.ready = "true";
    hideWipe(title);

    let blurTimer = 0;

    const context = gsap.context(() => {
      gsap.set(sheet, { yPercent: 100 });
      const bits = Array.from(band.querySelectorAll<HTMLElement>("[data-wipe-bit]"));

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: band,
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const velocity = Math.abs(self.getVelocity());
            const blur = Math.min(velocity / 900, 2.6);
            edge.style.filter = blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : "none";
            window.clearTimeout(blurTimer);
            blurTimer = window.setTimeout(() => {
              edge.style.filter = "none";
            }, 150);
          },
        },
      });

      timeline.to(sheet, { yPercent: 0, duration: 0.74, ease: "power2.inOut" }, 0);
      addWipeReveal(timeline, title, 0.36, { duration: 0.42 });

      gsap.set(bits, { y: 22, autoAlpha: 0 });
      timeline.to(
        bits,
        { y: 0, autoAlpha: 1, duration: 0.22, stagger: 0.04, ease: "expo.out" },
        0.5,
      );

      const numbers = Array.from(list.querySelectorAll<HTMLElement>("[data-faq-num]"));
      const toggles = Array.from(list.querySelectorAll<HTMLElement>("[data-faq-toggle]"));

      const reveal = gsap.timeline({
        scrollTrigger: {
          trigger: list,
          start: "top 82%",
          once: true,
        },
      });

      reveal
        .fromTo(
          numbers,
          { yPercent: 125 },
          {
            yPercent: 0,
            duration: 0.8,
            ease: "expo.out",
            stagger: 0.07,
          },
          0,
        )
        .fromTo(
          toggles,
          { scale: 0.55, autoAlpha: 0 },
          {
            scale: 1,
            autoAlpha: 1,
            duration: 0.6,
            ease: "expo.out",
            stagger: 0.05,
          },
          0,
        );
    });

    return () => {
      window.clearTimeout(blurTimer);
      delete band.dataset.ready;
      context.revert();
    };
  }, [faqs]);

  return (
    <>
      <section
        ref={bandRef}
        id="manual-intro"
        className={styles.wipeBand}
        aria-labelledby="manual-title"
      >
        <div className={styles.wipeSticky}>
          <div ref={sheetRef} className={styles.wipeSheet}>
            <span ref={edgeRef} className={styles.wipeEdge} aria-hidden="true" />
            <div className={styles.wipeSheetInner}>
              <p className={`${styles.micro} ${styles.manualLabel}`} data-wipe-bit>
                The manual — no AI required
              </p>
              <h2 ref={titleRef} id="manual-title" className={styles.manualTitle}>
                <span className={styles.wipeBar} aria-hidden="true" />
                <span className={styles.wipeText}>
                  The manual
                  <span className={styles.paperSquare} aria-hidden="true" />
                </span>
              </h2>
              <p className={styles.manualLede} data-wipe-bit>
                The questions that come up most, answered from the same public record. No API, no
                waiting.
              </p>
              <p className={styles.manualCount} data-wipe-bit>
                <span className={styles.manualCountNum}>
                  {String(faqs.length).padStart(2, "0")}
                </span>
                <span>answers on file</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="manual" className={styles.manual} aria-label="Manual questions">
        <div className={styles.manualInner}>
          <div className={styles.manualTop}>
            <span className={`${styles.micro} ${styles.manualTopLabel}`}>Choose a question</span>
            <span className={`${styles.micro} ${styles.manualTopLabel}`}>
              {faqs.length} answers
            </span>
          </div>
          <ol ref={listRef} className={styles.faqList}>
            {faqs.map((faq, index) => (
              <li key={faq.id} className={styles.faqItem}>
                <details className={styles.faqRow}>
                  <summary className={`${styles.faqSummary} ${styles.hoverRoll}`}>
                    <span className={styles.faqNumMask} aria-hidden="true">
                      <span className={styles.faqNum} data-faq-num>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </span>
                    <span className={styles.faqQuestion}>
                      <RollText text={faq.question} />
                    </span>
                    <span className={styles.faqToggle} data-faq-toggle aria-hidden="true">
                      <span />
                      <span />
                    </span>
                  </summary>
                  <div className={styles.faqBody}>
                    <div className={styles.faqBodyInner}>
                      <p>{faq.answer}</p>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
