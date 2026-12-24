"use client";

import Link from "next/link";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useAudio } from "@/components/audio/audio-provider";
import {
  NextTrackIcon,
  PlayIcon,
  SpeakerIcon,
  SpeakerOffIcon,
} from "@/components/hero/music-icons";
import { useIsomorphicLayoutEffect } from "@/lib/ask/use-isomorphic-layout-effect";
import { ensureGsap, goToAsk } from "./ask-motion";
import { RollText } from "./roll-text";
import type { AskStation } from "./types";
import styles from "./ask.module.css";

const FOOTER_LINKS = [
  { href: "/", label: "Title screen" },
  { href: "/projects", label: "Projects" },
  { href: "/arcade", label: "Arcade" },
  { href: "/safar", label: "Safar" },
  { href: "/contact", label: "Contact" },
] as const;

const DIAL_TICKS = Array.from({ length: 61 }, (_, index) => index);

type AskFooterProps = {
  stations: AskStation[];
  email: string;
};

export function AskFooter({ stations, email }: AskFooterProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const shadeRef = useRef<HTMLSpanElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const needleRef = useRef<HTMLDivElement | null>(null);
  const dialCentersRef = useRef<number[]>([]);
  const dialWidthRef = useRef(1);
  const activeRef = useRef(0);
  const needleToRef = useRef<((offset: number) => void) | null>(null);

  const audio = useAudio();
  const isAudible = audio.enabled && audio.isPlaying;
  const currentLabel = audio.currentTrack?.title ?? "Portfolio soundtrack";
  const stateLabel = isAudible
    ? "Now playing"
    : audio.enabled
      ? audio.autoplayBlocked
        ? "Tap to play"
        : "Up next"
      : "Music off";
  const playLabel = isAudible ? "Mute music" : audio.enabled ? "Play music" : "Enable music";

  const station = stations[activeIndex] ?? stations[0];

  function togglePlayback() {
    audio.playClick();

    if (!audio.enabled) {
      audio.toggle();
      return;
    }

    if (audio.isPlaying) {
      audio.toggle();
      return;
    }

    audio.startBackground();
  }

  useIsomorphicLayoutEffect(() => {
    const section = sectionRef.current;
    const page = pageRef.current;
    const shade = shadeRef.current;
    const content = contentRef.current;

    if (!section || !page || !shade || !content) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    ensureGsap();
    gsap.registerPlugin(ScrollTrigger);

    section.dataset.ready = "true";
    content.setAttribute("inert", "");

    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const foldDone = self.progress > 0.55;
            page.toggleAttribute("inert", foldDone);
            content.toggleAttribute("inert", !foldDone);
          },
        },
      });

      timeline
        .to(page, { rotationX: 86, duration: 0.78, ease: "power2.inOut" }, 0)
        .to(shade, { opacity: 0.5, duration: 0.72, ease: "power1.in" }, 0)
        .fromTo(
          content,
          { autoAlpha: 0.3, y: 40 },
          { autoAlpha: 1, y: 0, duration: 0.46, ease: "power2.out" },
          0.38,
        )
        .to(page, { autoAlpha: 0, duration: 0.08, ease: "none" }, 0.72)
        .to({}, { duration: 0.2 }, 0.8);
    });

    return () => {
      content.removeAttribute("inert");
      page.removeAttribute("inert");
      delete section.dataset.ready;
      context.revert();
    };
  }, []);

  useIsomorphicLayoutEffect(() => {
    const dial = dialRef.current;
    const needle = needleRef.current;
    if (!dial || !needle) return;

    ensureGsap();

    const stationElements = Array.from(dial.querySelectorAll<HTMLElement>("[data-dial-station]"));

    const measure = () => {
      const dialRect = dial.getBoundingClientRect();
      dialWidthRef.current = Math.max(dialRect.width, 1);
      dialCentersRef.current = stationElements.map((element) => {
        const rect = element.getBoundingClientRect();
        return rect.left - dialRect.left + rect.width / 2;
      });
    };

    const offsetFor = (index: number) => {
      const center = dialCentersRef.current[index];
      if (center === undefined) return 0;
      return center - dialWidthRef.current * 0.1;
    };

    measure();

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      needleToRef.current = (offset: number) => gsap.set(needle, { x: offset });
    } else {
      const xTo = gsap.quickTo(needle, "x", { duration: 0.5, ease: "expo.out" });
      needleToRef.current = (offset: number) => xTo(offset);
    }

    needleToRef.current(offsetFor(activeRef.current));

    const onResize = () => {
      measure();
      needleToRef.current?.(offsetFor(activeRef.current));
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      needleToRef.current = null;
    };
  }, [stations]);

  function selectStation(index: number) {
    activeRef.current = index;
    setActiveIndex(index);

    const center = dialCentersRef.current[index];
    if (center !== undefined) {
      needleToRef.current?.(center - dialWidthRef.current * 0.1);
    }
  }

  function handleDialPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;

    const dial = dialRef.current;
    const centers = dialCentersRef.current;
    if (!dial || centers.length === 0) return;

    const rect = dial.getBoundingClientRect();
    const x = event.clientX - rect.left;
    needleToRef.current?.(x - dialWidthRef.current * 0.1);

    let nearest = 0;
    let best = Number.POSITIVE_INFINITY;
    centers.forEach((center, index) => {
      const distance = Math.abs(x - center);
      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });

    if (nearest !== activeRef.current) {
      activeRef.current = nearest;
      setActiveIndex(nearest);
    }
  }

  function handleDialPointerLeave() {
    const center = dialCentersRef.current[activeRef.current];
    if (center !== undefined) {
      needleToRef.current?.(center - dialWidthRef.current * 0.1);
    }
  }

  return (
    <footer
      ref={sectionRef}
      id="open-frequencies"
      className={styles.footerFold}
      aria-labelledby="footer-title"
    >
      <div className={styles.footerSticky}>
        <div ref={pageRef} className={styles.foldPage}>
          <div className={styles.foldPageInner}>
            <p className={`${styles.micro} ${styles.foldLabel}`}>End of the manual</p>
            <h2 id="fold-title" className={styles.foldTitle}>
              Still have a question?
            </h2>
            <a
              href="#ask-record"
              className={`${styles.foldCta} ${styles.hoverRoll} ${styles.press}`}
              onClick={(event) => {
                event.preventDefault();
                goToAsk({ focus: true });
              }}
            >
              <RollText text="Tune in to the chat" />
              <span aria-hidden="true">↑</span>
            </a>
            <p className={styles.foldHint}>Keep scrolling — the page turns.</p>
          </div>
          <span ref={shadeRef} className={styles.foldShade} aria-hidden="true" />
        </div>

        <div ref={contentRef} className={styles.footerContent}>
          <div className={styles.footerTop}>
            <div className={styles.footerIntro}>
              <p className={`${styles.micro} ${styles.footerLabel}`}>
                <span className={styles.lamp} aria-hidden="true" />
                Open frequencies
              </p>
              <h2 id="footer-title" className={styles.footerTitle}>
                One last tune
                <span className={styles.footerSquare} aria-hidden="true" />
              </h2>
              <p className={styles.footerLede}>
                Sweep the dial for a real answer from the manual, then send it to the AI yourself.
              </p>
            </div>

            <div className={styles.footerAudio} aria-label="Soundtrack">
              <button
                type="button"
                className={`${styles.audioBtn} ${styles.press}`}
                onClick={togglePlayback}
                aria-label={playLabel}
                aria-pressed={isAudible}
                title={playLabel}
              >
                {isAudible ? (
                  <SpeakerIcon className="h-4 w-4" />
                ) : audio.enabled ? (
                  <PlayIcon className="h-4 w-4" />
                ) : (
                  <SpeakerOffIcon className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                className={`${styles.audioBtn} ${styles.press}`}
                onClick={() => {
                  audio.playClick();
                  audio.next();
                }}
                aria-label="Next track"
                title="Next track"
              >
                <NextTrackIcon className="h-4 w-4" />
              </button>
              <div className={styles.audioText}>
                <p className={styles.audioState}>{stateLabel}</p>
                <p className={styles.audioTrack} aria-live="polite">
                  {currentLabel}
                </p>
              </div>
            </div>
          </div>

          <div className={styles.footerDialWrap}>
            <div
              ref={dialRef}
              className={styles.footerDial}
              onPointerMove={handleDialPointerMove}
              onPointerLeave={handleDialPointerLeave}
            >
              <div className={styles.dialTicks} aria-hidden="true">
                {DIAL_TICKS.map((index) => (
                  <span
                    key={index}
                    className={styles.dialTick}
                    data-major={index % 10 === 0 || undefined}
                  />
                ))}
              </div>
              <div ref={needleRef} className={styles.dialNeedle} aria-hidden="true">
                <span className={styles.dialNeedleCap} />
              </div>
              <div
                className={styles.dialStations}
                role="group"
                aria-label="Choose a question from the manual"
              >
                {stations.map((item, index) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`${styles.dialStation} ${styles.hoverRoll} ${styles.press}`}
                    data-dial-station
                    aria-pressed={activeIndex === index}
                    onClick={() => selectStation(index)}
                    onPointerEnter={() => selectStation(index)}
                    onFocus={() => selectStation(index)}
                  >
                    <span className={styles.dialStationNum}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className={styles.dialStationLabel}>
                      <RollText text={item.label} />
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.readout} aria-live="polite">
              <p className={styles.readoutLabel}>
                From the manual — {station?.label.toLowerCase()}
              </p>
              <div key={activeIndex} className={styles.readoutSwap}>
                <p className={styles.readoutQuestion}>{station?.question}</p>
                <p className={styles.readoutAnswer}>{station?.answer}</p>
              </div>
              <div className={styles.readoutActions}>
                <a
                  href="#ask-record"
                  className={`${styles.footerAsk} ${styles.hoverRoll} ${styles.press}`}
                  onClick={(event) => {
                    event.preventDefault();
                    if (station) goToAsk({ prompt: station.prompt, send: true });
                  }}
                >
                  <RollText text="Ask the AI this" />
                  <span aria-hidden="true">↑</span>
                </a>
                <p className={styles.readoutHint}>The console answers above.</p>
              </div>
            </div>
          </div>

          <div className={styles.footerFoot}>
            <nav className={styles.footerLinks} aria-label="Site">
              {FOOTER_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className={`${styles.footerLink} ${styles.hoverRoll}`}
                >
                  <RollText text={link.label} />
                </Link>
              ))}
            </nav>

            <a className={`${styles.footerMail} ${styles.hoverRoll}`} href={`mailto:${email}`}>
              <RollText text={email} />
            </a>

            <div className={styles.footerLegal}>
              <p>
                Ask my AI answers from Ibtasaam&apos;s public record and can make mistakes. For
                anything important, email <a href={`mailto:${email}`}>{email}</a>.
              </p>
              <p>Ibtasaam Amjad · Portfolio Edition</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
