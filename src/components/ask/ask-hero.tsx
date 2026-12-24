"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsomorphicLayoutEffect } from "@/lib/ask/use-isomorphic-layout-effect";
import { onBootReveal } from "./ask-events";
import { ensureGsap, goToAsk, scrollToTarget } from "./ask-motion";
import { RollText } from "./roll-text";
import type { AskCategory } from "./types";
import { addWipeReveal } from "./wipe-reveal";
import styles from "./ask.module.css";

const TICK_COUNT = 121;

const TICKS = Array.from({ length: TICK_COUNT }, (_, index) => index);

export function AskHero({
  categories,
  entryCount,
}: {
  categories: AskCategory[];
  entryCount: number;
}) {
  const rootRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const lampRef = useRef<HTMLSpanElement | null>(null);
  const scaleRef = useRef<HTMLDivElement | null>(null);
  const needleRef = useRef<HTMLDivElement | null>(null);
  const tagRef = useRef<HTMLSpanElement | null>(null);
  const moveToStationRef = useRef<((element: HTMLElement) => void) | null>(null);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    const inner = innerRef.current;
    const title = titleRef.current;
    const lamp = lampRef.current;
    const scale = scaleRef.current;
    const needle = needleRef.current;
    const tag = tagRef.current;

    if (!root || !inner || !title || !lamp || !scale || !needle || !tag) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    ensureGsap();
    gsap.registerPlugin(ScrollTrigger);

    const removers: Array<() => void> = [];
    const bits = Array.from(root.querySelectorAll<HTMLElement>("[data-hero-bit]"));
    const stations = Array.from(scale.querySelectorAll<HTMLElement>("[data-station]"));

    type Metrics = {
      width: number;
      centers: Array<{ cx: number; label: string }>;
    };

    let metrics: Metrics = { width: 1, centers: [] };
    const measure = () => {
      const scaleRect = scale.getBoundingClientRect();
      metrics = {
        width: Math.max(scaleRect.width, 1),
        centers: stations.map((station) => {
          const rect = station.getBoundingClientRect();
          return {
            cx: rect.left - scaleRect.left + rect.width / 2,
            label: station.dataset.label ?? "",
          };
        }),
      };
    };
    measure();

    let unsubscribeBoot = () => {};
    let currentTag = "TUNE IN";

    const context = gsap.context(() => {
      gsap.set(bits, { y: 26, autoAlpha: 0 });
      gsap.set(lamp, { scale: 0, transformOrigin: "50% 80%" });
      gsap.set(needle, { x: -metrics.width / 6, autoAlpha: 0 });

      let played = false;
      const play = () => {
        if (played) return;
        played = true;

        const timeline = gsap.timeline({ defaults: { ease: "expo.out" } });

        addWipeReveal(timeline, title, 0.04, { duration: 1.05 });
        timeline
          .to(bits, { y: 0, autoAlpha: 1, duration: 0.95, stagger: 0.08 }, 0.34)
          .to(lamp, { scale: 1, duration: 0.62 }, 0.72)
          .to(needle, { x: 0, autoAlpha: 1, duration: 1.05 }, 0.3);
      };

      unsubscribeBoot = onBootReveal(play);

      gsap.to(inner, {
        scale: 0.92,
        yPercent: -5,
        opacity: 0.12,
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom top",
          scrub: 0.7,
        },
      });

      const xTo = gsap.quickTo(needle, "x", { duration: 0.5, ease: "power3.out" });
      const lampX = gsap.quickTo(lamp, "x", { duration: 0.6, ease: "power3.out" });
      const lampY = gsap.quickTo(lamp, "y", { duration: 0.6, ease: "power3.out" });

      const setTag = (value: string) => {
        if (value === currentTag) return;
        currentTag = value;
        tag.textContent = value;
      };

      const highlight = (index: number) => {
        stations.forEach((station, stationIndex) => {
          station.toggleAttribute("data-active", stationIndex === index);
        });
      };

      const moveToStation = (element: HTMLElement) => {
        measure();
        const index = stations.indexOf(element);
        if (index === -1) return;
        xTo(metrics.centers[index].cx - metrics.width / 2);
        setTag(metrics.centers[index].label);
        highlight(index);
      };
      moveToStationRef.current = moveToStation;

      const onPointerMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;

        measure();

        const heroRect = root.getBoundingClientRect();
        const nx = (event.clientX - heroRect.left) / Math.max(heroRect.width, 1) - 0.5;
        const ny = (event.clientY - heroRect.top) / Math.max(heroRect.height, 1) - 0.5;
        lampX(nx * 9);
        lampY(ny * 6);

        const rect = scale.getBoundingClientRect();
        const x = Math.min(Math.max(event.clientX - rect.left, 0), rect.width);
        xTo(x - metrics.width / 2);

        let nearest = -1;
        let nearestDistance = Number.POSITIVE_INFINITY;
        metrics.centers.forEach((center, index) => {
          const distance = Math.abs(x - center.cx);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearest = index;
          }
        });

        if (nearest !== -1 && nearestDistance < metrics.width * 0.09) {
          setTag(metrics.centers[nearest].label);
          highlight(nearest);
        } else {
          setTag("TUNE IN");
          highlight(-1);
        }
      };

      const onPointerLeave = () => {
        xTo(0);
        lampX(0);
        lampY(0);
        setTag("TUNE IN");
        highlight(-1);
      };

      root.addEventListener("pointermove", onPointerMove);
      root.addEventListener("pointerleave", onPointerLeave);
      removers.push(() => {
        root.removeEventListener("pointermove", onPointerMove);
        root.removeEventListener("pointerleave", onPointerLeave);
      });
    }, root);

    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    removers.push(() => window.removeEventListener("resize", onResize));

    return () => {
      removers.forEach((remove) => remove());
      unsubscribeBoot();
      context.revert();
      moveToStationRef.current = null;
    };
  }, []);

  return (
    <section ref={rootRef} id="ask-top" className={styles.hero} aria-labelledby="ask-title">
      <div ref={innerRef} className={styles.heroInner}>
        <header className={styles.heroHeader}>
          <Link
            href="/"
            prefetch={false}
            className={styles.brand}
            aria-label="Ibtasaam — title screen"
          >
            <Image
              src="/brand/portfolio-edition.webp"
              alt="Portfolio Edition"
              width={1200}
              height={281}
              priority
              sizes="(min-width: 900px) 118px, 88px"
              className={styles.brandEdition}
            />
            <Image
              src="/brand/ibtasaam-wordmark.webp"
              alt="Ibtasaam"
              width={1800}
              height={527}
              priority
              sizes="(min-width: 900px) 146px, 112px"
              className={styles.brandWordmark}
            />
          </Link>

          <nav aria-label="Chapter" className={styles.heroNav}>
            <a
              href="#scan"
              className={`${styles.navLink} ${styles.hoverRoll}`}
              onClick={(event) => {
                event.preventDefault();
                scrollToTarget("#scan");
              }}
            >
              <RollText text="The scan" />
            </a>
            <a
              href="#manual"
              className={`${styles.navLink} ${styles.hoverRoll}`}
              onClick={(event) => {
                event.preventDefault();
                scrollToTarget("#manual");
              }}
            >
              <RollText text="Manual" />
            </a>
            <Link href="/" prefetch={false} className={`${styles.navLink} ${styles.hoverRoll}`}>
              <RollText text="Title screen" />
              <span aria-hidden="true" className={styles.navArrow}>
                ←
              </span>
            </Link>
          </nav>
        </header>

        <div className={styles.heroBody}>
          <p className={`${styles.heroLabel} ${styles.micro}`} data-hero-bit>
            <span className={styles.lamp} aria-hidden="true" />
            Chapter 03 — Ask my AI
          </p>

          <h1 ref={titleRef} id="ask-title" className={styles.heroTitle}>
            <span className={styles.wipeBar} aria-hidden="true" />
            <span className={styles.wipeText}>
              <span className={styles.heroLine}>Ask</span>
              <span className={styles.heroLine}>
                my AI
                <span ref={lampRef} className={styles.heroLamp} aria-hidden="true" />
              </span>
            </span>
          </h1>

          <div className={styles.heroRow} data-hero-bit>
            <p className={styles.heroLede}>
              Ask about Ibtasaam&apos;s projects, experience, skills and honors. It answers from his
              public record — and tells you when the record is silent.
            </p>
            <a
              href="#ask-record"
              className={`${styles.primaryCta} ${styles.hoverRoll} ${styles.press}`}
              onClick={(event) => {
                event.preventDefault();
                goToAsk({ focus: true });
              }}
            >
              <RollText text="Ask a question" />
              <span aria-hidden="true" className={styles.ctaArrow}>
                ↓
              </span>
            </a>
          </div>
        </div>

        <div className={styles.heroScaleWrap} data-hero-bit>
          <div className={styles.scaleMeta}>
            <span>
              The record — {entryCount} public entries across {categories.length} channels
            </span>
            <span className={styles.scaleReadout}>
              <span className={styles.scaleLamp} aria-hidden="true" />
              <span ref={tagRef}>TUNE IN</span>
            </span>
          </div>

          <div ref={scaleRef} className={styles.scale}>
            <div className={styles.scaleTicks} aria-hidden="true">
              {TICKS.map((index) => (
                <span
                  key={index}
                  className={styles.scaleTick}
                  data-major={index % 10 === 0 || undefined}
                />
              ))}
            </div>

            <div ref={needleRef} className={styles.scaleNeedle} aria-hidden="true">
              <span className={styles.needleCap} />
            </div>

            <div className={styles.stationRow} role="group" aria-label="Ask about a channel">
              {categories.map((category) => (
                <button
                  key={category.key}
                  type="button"
                  className={`${styles.station} ${styles.hoverRoll} ${styles.press}`}
                  data-station
                  data-label={category.label}
                  onClick={() => goToAsk({ prompt: category.prompt, send: true })}
                  onFocus={(event) => moveToStationRef.current?.(event.currentTarget)}
                >
                  <span className={styles.stationCount}>
                    {String(category.count).padStart(3, "0")}
                  </span>
                  <span className={styles.stationLabel}>
                    <RollText text={category.label} />
                  </span>
                  <span className={styles.stationRule} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
