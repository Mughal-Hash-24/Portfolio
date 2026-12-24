"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { ASK_FOCUS_EVENT, requestAsk } from "./ask-events";

let lenisInstance: Lenis | null = null;
let registered = false;

export function ensureGsap() {
  if (!registered) {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }

  return gsap;
}

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function scrollToTarget(
  target: string | HTMLElement,
  options: { offset?: number; duration?: number } = {},
) {
  const element = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!element) return;

  const reduced = prefersReducedMotion();
  const offset = options.offset ?? -12;

  if (lenisInstance && !reduced) {
    lenisInstance.scrollTo(element, {
      offset,
      duration: options.duration ?? 1.2,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });
  } else {
    const top = Math.max(0, element.getBoundingClientRect().top + window.scrollY + offset);
    window.scrollTo({
      top,
      behavior: reduced ? "auto" : "smooth",
    });
  }
}

export function goToAsk(options: { prompt?: string; send?: boolean; focus?: boolean } = {}) {
  if (options.focus) {
    scrollToTarget("#ask-input", { offset: -Math.round(window.innerHeight * 0.62) });
  } else {
    scrollToTarget("#ask-record");
  }

  const delay = prefersReducedMotion() ? 40 : 700;

  window.setTimeout(() => {
    if (options.prompt) requestAsk(options.prompt, options.send ?? true);
    if (options.focus) window.dispatchEvent(new Event(ASK_FOCUS_EVENT));
  }, delay);
}

export function AskMotion() {
  useEffect(() => {
    ensureGsap();
    ScrollTrigger.config({ ignoreMobileResize: true });

    const reduced = prefersReducedMotion();
    let lenis: Lenis | null = null;
    let tick: ((time: number) => void) | null = null;

    if (!reduced) {
      lenis = new Lenis({
        lerp: 0.1,
        smoothWheel: true,
        wheelMultiplier: 1,
        anchors: false,
        autoRaf: false,
        respectReducedMotion: true,
      });
      lenisInstance = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      tick = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    const refresh = () => ScrollTrigger.refresh();
    const frame = window.requestAnimationFrame(refresh);

    if (document.fonts?.ready) {
      void document.fonts.ready.then(refresh);
    }
    window.addEventListener("load", refresh);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("load", refresh);
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      lenisInstance = null;
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, []);

  return null;
}
