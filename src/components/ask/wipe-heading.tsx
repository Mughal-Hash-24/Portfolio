"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsomorphicLayoutEffect } from "@/lib/ask/use-isomorphic-layout-effect";
import { ensureGsap } from "./ask-motion";
import { addWipeReveal, hideWipe } from "./wipe-reveal";
import styles from "./ask.module.css";

type WipeHeadingProps = {
  text: string;
  id?: string;
  className?: string;
  as?: "h1" | "h2" | "h3";
};

export function WipeHeading({ text, id, className = "", as = "h2" }: WipeHeadingProps) {
  const ref = useRef<HTMLHeadingElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const element = ref.current;
    if (!element) return;

    ensureGsap();
    gsap.registerPlugin(ScrollTrigger);

    hideWipe(element);

    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: element,
          start: "top 88%",
          once: true,
        },
      });

      addWipeReveal(timeline, element, 0.02, { duration: 1 });
    }, element);

    return () => context.revert();
  }, [text]);

  const Tag = as;

  return (
    <Tag ref={ref} id={id} className={`${styles.wipeHeading} ${className}`}>
      <span className={styles.wipeBar} aria-hidden="true" />
      <span className={styles.wipeText}>{text}</span>
    </Tag>
  );
}
