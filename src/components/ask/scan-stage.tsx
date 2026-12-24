"use client";

import { useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsomorphicLayoutEffect } from "@/lib/ask/use-isomorphic-layout-effect";
import { ensureGsap } from "./ask-motion";
import type { AskCategory } from "./types";
import { WipeHeading } from "./wipe-heading";
import styles from "./ask.module.css";

const BARS_PER_GROUP = 24;
const INK = "#f5ebdd";
const MUTED = "#a39684";

function hash(index: number) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function staticHeight(barIndex: number) {
  return 0.14 + 0.68 * hash(barIndex * 2.17 + 3.1);
}

function signalHeight(group: number, index: number, count: number) {
  const t = count <= 1 ? 0 : index / (count - 1);
  let value: number;

  if (group === 0) {
    value = 0.2 + 0.68 * Math.pow(Math.abs(Math.sin(t * Math.PI * 2.45 + 0.35)), 0.75);
  } else if (group === 1) {
    const step = (Math.floor(t * 5) + 1) / 5;
    value = 0.18 + 0.62 * step * (0.72 + 0.28 * Math.pow(Math.sin(t * Math.PI * 3.1), 2));
  } else if (group === 2) {
    value =
      0.2 +
      0.46 * Math.abs(Math.sin(t * Math.PI * 4.1 + 0.7)) +
      0.12 * Math.abs(Math.sin(t * Math.PI * 11));
  } else {
    value = 0.14 + 0.72 * Math.pow(Math.abs(Math.sin(t * Math.PI * 1.75)), 3.2);
  }

  return Math.min(Math.max(value, 0.12), 0.95);
}

export function ScanStage({ categories }: { categories: AskCategory[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<HTMLDivElement | null>(null);
  const headInnerRef = useRef<HTMLDivElement | null>(null);
  const channelRowRef = useRef<HTMLUListElement | null>(null);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const bandRef = useRef<HTMLDivElement | null>(null);
  const needleRef = useRef<HTMLSpanElement | null>(null);
  const railRef = useRef<HTMLSpanElement | null>(null);
  const countRef = useRef<HTMLSpanElement | null>(null);
  const tagRef = useRef<HTMLSpanElement | null>(null);

  const shapes = useMemo(
    () =>
      categories.map((_, group) =>
        Array.from({ length: BARS_PER_GROUP }, (_, index) => ({
          sig: signalHeight(group, index, BARS_PER_GROUP),
          stat: staticHeight(group * BARS_PER_GROUP + index),
        })),
      ),
    [categories],
  );

  useIsomorphicLayoutEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    const head = headRef.current;
    const headInner = headInnerRef.current;
    const channelRowEl = channelRowRef.current;
    const field = fieldRef.current;
    const band = bandRef.current;
    const needle = needleRef.current;
    const rail = railRef.current;
    const countEl = countRef.current;
    const tagEl = tagRef.current;

    if (
      !section ||
      !pin ||
      !head ||
      !headInner ||
      !channelRowEl ||
      !field ||
      !band ||
      !needle ||
      !rail ||
      !countEl ||
      !tagEl
    ) {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    ensureGsap();
    gsap.registerPlugin(ScrollTrigger);

    let context: gsap.Context | null = null;
    let pinTrigger: ScrollTrigger | null = null;
    let introTrigger: ScrollTrigger | null = null;
    let observer: ResizeObserver | null = null;
    let frame = 0;
    let blurTimer = 0;
    let lastWidth = 0;
    let lastHeight = 0;

    const build = () => {
      context?.revert();
      pinTrigger?.kill();
      introTrigger?.kill();
      pinTrigger = null;
      introTrigger = null;

      const bandRect = band.getBoundingClientRect();
      const pinRect = pin.getBoundingClientRect();
      const groupEls = Array.from(band.querySelectorAll<HTMLElement>("[data-group]"));
      const centers = groupEls.map((group) => {
        const rect = group.getBoundingClientRect();
        return rect.left - bandRect.left + rect.width / 2;
      });
      const bandWidth = Math.max(bandRect.width, 200);
      const bandHeight = Math.max(bandRect.height, 120);
      const railY = bandRect.top - pinRect.top + bandHeight - 1;
      const pinHeight = Math.max(pinRect.height, 320);
      const sweepTarget = bandWidth * 0.985;

      lastWidth = bandRect.width;
      lastHeight = pinRect.height;

      const barEls = Array.from(band.querySelectorAll<HTMLElement>("[data-bar]"));
      const channelEls = Array.from(pin.querySelectorAll<HTMLElement>("[data-channel]"));
      const channelCounts = Array.from(pin.querySelectorAll<HTMLElement>("[data-channel-count]"));
      const channelNames = Array.from(pin.querySelectorAll<HTMLElement>("[data-channel-name]"));
      const channelRules = Array.from(pin.querySelectorAll<HTMLElement>("[data-channel-rule]"));
      const channelLocks = Array.from(pin.querySelectorAll<HTMLElement>("[data-channel-lock]"));
      const scanTop = pin.querySelector<HTMLElement>(`.${styles.scanTop}`);
      const scanFoot = pin.querySelector<HTMLElement>(`.${styles.scanFoot}`);

      const initialScale = barEls.map((_, index) => {
        const group = Math.floor(index / BARS_PER_GROUP);
        const slot = index % BARS_PER_GROUP;
        const shape = shapes[group]?.[slot];
        if (!shape) return 1;
        return shape.stat / shape.sig;
      });

      context = gsap.context(() => {
        gsap.set(barEls, {
          transformOrigin: "50% 100%",
          autoAlpha: 1,
          scaleY: (index: number) => initialScale[index] ?? 1,
        });
        gsap.set([...channelCounts, ...channelNames], { color: MUTED });
        gsap.set(channelRules, { scaleX: 0, transformOrigin: "0% 50%" });
        gsap.set(channelLocks, { autoAlpha: 0, scale: 0 });
        gsap.set(channelEls, { autoAlpha: 1, y: 0 });
        gsap.set(channelRowEl, { autoAlpha: 1, y: 0 });
        gsap.set(head, { y: 0, autoAlpha: 1 });
        gsap.set([headInner, scanTop, scanFoot], { clearProps: "opacity,visibility,transform" });
        gsap.set(needle, { x: 0, autoAlpha: 0 });
        gsap.set(rail, { y: railY, scaleX: 0, autoAlpha: 0 });
        countEl.textContent = "00";
        tagEl.textContent = "SCANNING";

        const intro = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        intro
          .fromTo(head, { y: 46, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9 }, 0)
          .fromTo(
            groupEls,
            {
              x: (index: number) => (index < 2 ? -1 : 1) * Math.min(window.innerWidth * 0.28, 340),
              z: -700,
              rotationY: (index: number) => (index < 2 ? -22 : 22),
              autoAlpha: 0,
            },
            {
              x: 0,
              z: 0,
              rotationY: 0,
              autoAlpha: 1,
              duration: 1.1,
              stagger: 0.09,
              ease: "power3.out",
            },
            0.04,
          )
          .fromTo(
            channelRowEl,
            { y: 26, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.8, ease: "expo.out" },
            0.3,
          );

        introTrigger = ScrollTrigger.create({
          trigger: section,
          start: "top 88%",
          end: "top top",
          scrub: 0.8,
          animation: intro,
        });

        const timeline = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        const sweepStart = 0.45;
        const sweepDuration = 3.75;
        const sweepEnd = sweepStart + sweepDuration;

        timeline
          .to(needle, { autoAlpha: 1, duration: 0.25, ease: "power2.out" }, 0)
          .to(needle, { x: sweepTarget, duration: sweepDuration, ease: "none" }, sweepStart);

        const lockTimes = centers.map(
          (center) => sweepStart + (center / sweepTarget) * sweepDuration,
        );

        groupEls.forEach((_, groupIndex) => {
          const lockTime = lockTimes[groupIndex];
          const groupBars = barEls.slice(
            groupIndex * BARS_PER_GROUP,
            groupIndex * BARS_PER_GROUP + BARS_PER_GROUP,
          );

          timeline
            .to(
              groupBars,
              {
                scaleY: 1,
                duration: 0.62,
                ease: "expo.out",
                stagger: { each: 0.012, from: "start" },
              },
              lockTime,
            )
            .to(channelCounts[groupIndex], { color: INK, duration: 0.32 }, lockTime)
            .to(channelNames[groupIndex], { color: INK, duration: 0.32 }, lockTime)
            .to(channelRules[groupIndex], { scaleX: 1, duration: 0.45 }, lockTime)
            .to(
              channelLocks[groupIndex],
              { scale: 1, autoAlpha: 1, duration: 0.45 },
              lockTime + 0.05,
            );
        });

        const flat = (lockTimes[lockTimes.length - 1] ?? sweepEnd) + 0.95;
        const fadeTargets = [headInner, scanTop, scanFoot].filter(
          (element): element is HTMLElement => Boolean(element),
        );

        timeline
          .to(
            barEls,
            {
              scaleY: 0.015,
              duration: 0.42,
              ease: "power2.inOut",
              stagger: { each: 0.004, from: "center" },
            },
            flat,
          )
          .to(barEls, { autoAlpha: 0, duration: 0.16, ease: "power1.in" }, flat + 0.16)
          .fromTo(
            rail,
            { scaleX: 0, autoAlpha: 1 },
            { scaleX: 1, autoAlpha: 1, duration: 0.5, ease: "expo.out" },
            flat + 0.06,
          )
          .to(needle, { autoAlpha: 0, duration: 0.25, ease: "power2.out" }, flat + 0.04)
          .to(channelEls, { autoAlpha: 0, y: 12, duration: 0.35, ease: "power2.out" }, flat)
          .to(
            channelRowEl,
            { borderTopColor: "rgba(245, 235, 221, 0)", duration: 0.3, ease: "power2.out" },
            flat,
          )
          .to(
            fadeTargets,
            { y: -30, autoAlpha: 0, duration: 0.5, ease: "power2.inOut" },
            flat + 0.02,
          )
          .to(rail, { y: pinHeight - 2, duration: 0.5, ease: "power2.inOut" }, flat + 0.62)
          .to({}, { duration: 0.45 }, flat + 1.18);

        const onUpdate = (self: ScrollTrigger) => {
          const time = self.progress * timeline.duration();
          let locked = 0;
          for (const lockTime of lockTimes) {
            if (time >= lockTime) locked += 1;
          }

          const nextCount = String(locked).padStart(2, "0");
          if (countEl.textContent !== nextCount) countEl.textContent = nextCount;

          let nextTag = "SCANNING";
          if (time >= flat) {
            nextTag = "SIGNAL LOCKED";
          } else if (locked > 0) {
            nextTag = categories[locked - 1]?.label.toUpperCase() ?? "SCANNING";
          }
          if (tagEl.textContent !== nextTag) tagEl.textContent = nextTag;

          const velocity = Math.abs(self.getVelocity());
          const blur = Math.min(velocity / 700, 3.4);
          needle.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "none";
          window.clearTimeout(blurTimer);
          blurTimer = window.setTimeout(() => {
            needle.style.filter = "none";
          }, 150);
        };

        pinTrigger = ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: () => `+=${Math.round(window.innerHeight * (window.innerWidth < 720 ? 2.4 : 3))}`,
          pin,
          anticipatePin: 1,
          scrub: 1.1,
          animation: timeline,
          onUpdate,
        });
      }, pin);
    };

    build();

    observer = new ResizeObserver(() => {
      const rect = band.getBoundingClientRect();
      const pinRect = pin.getBoundingClientRect();
      if (Math.abs(rect.width - lastWidth) < 1 && Math.abs(pinRect.height - lastHeight) < 1) {
        return;
      }
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        build();
        ScrollTrigger.refresh();
      });
    });
    observer.observe(field);
    observer.observe(pin);

    const onFonts = () => ScrollTrigger.refresh();
    if (document.fonts?.ready) {
      void document.fonts.ready.then(onFonts);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(blurTimer);
      observer?.disconnect();
      pinTrigger?.kill();
      introTrigger?.kill();
      context?.revert();
    };
  }, [categories, shapes]);

  const summary = categories
    .map((category) => `${category.count} ${category.label.toLowerCase()}`)
    .join(", ");

  return (
    <section ref={sectionRef} id="scan" className={styles.scan} aria-labelledby="scan-title">
      <div ref={pinRef} className={styles.scanPin}>
        <div className={styles.scanTop}>
          <p className={styles.scanLabel}>The scan — 04 channels</p>
          <p className={styles.scanTag} aria-hidden="true">
            <span ref={tagRef}>SIGNAL LOCKED</span>
          </p>
          <p className={styles.scanCount} aria-hidden="true">
            <span ref={countRef}>04</span> / 04 locked
          </p>
        </div>

        <div ref={headRef} className={styles.scanHead}>
          <div ref={headInnerRef} className={styles.scanHeadInner}>
            <WipeHeading
              text="His record, on the air."
              id="scan-title"
              className={styles.scanTitle}
            />
            <p className={styles.scanLede}>
              Projects, experience, skills and honors arrive on four channels. Scroll to sweep the
              band — each one settles from static into a clean signal.
            </p>
            <p className={styles.srOnly}>
              Ibtasaam&apos;s public record across four channels: {summary}.
            </p>
          </div>
        </div>

        <div ref={fieldRef} className={styles.scanField}>
          <div ref={bandRef} className={styles.band} aria-hidden="true">
            {shapes.map((group, groupIndex) => (
              <div
                key={categories[groupIndex]?.key ?? groupIndex}
                className={styles.bandGroup}
                data-group
              >
                {group.map((shape, index) => (
                  <span
                    key={index}
                    data-bar
                    className={styles.bar}
                    style={{ height: `${(shape.sig * 100).toFixed(4)}%` }}
                  />
                ))}
              </div>
            ))}
            <span ref={needleRef} className={styles.scanNeedle} />
          </div>

          <ul
            ref={channelRowRef}
            className={styles.channelRow}
            aria-label="Channels on Ibtasaam's public record"
          >
            {categories.map((category) => (
              <li key={category.key} className={styles.channel} data-channel>
                <span className={styles.channelCount} data-channel-count>
                  {String(category.count).padStart(3, "0")}
                </span>
                <span className={styles.channelName} data-channel-name>
                  {category.label}
                </span>
                <span className={styles.channelLock} data-channel-lock aria-hidden="true" />
                <span className={styles.channelRule} data-channel-rule aria-hidden="true" />
              </li>
            ))}
          </ul>

          <p className={styles.scanFoot} aria-hidden="true">
            Scroll to sweep the band <span>↓</span>
          </p>
        </div>

        <span ref={railRef} className={styles.scanRail} aria-hidden="true" />
      </div>
    </section>
  );
}
