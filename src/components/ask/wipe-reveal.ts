import gsap from "gsap";
import styles from "./ask.module.css";

type Timeline = ReturnType<typeof gsap.timeline>;

export function addWipeReveal(
  timeline: Timeline,
  root: HTMLElement,
  position = 0,
  options: { duration?: number } = {},
) {
  const text = root.querySelector<HTMLElement>(`.${styles.wipeText}`);
  const bar = root.querySelector<HTMLElement>(`.${styles.wipeBar}`);
  const duration = options.duration ?? 1.05;

  if (!text) return timeline;

  timeline.fromTo(
    text,
    { clipPath: "inset(0 100% 0 0)" },
    { clipPath: "inset(0 0% 0 0)", duration, ease: "expo.out" },
    position,
  );

  if (bar) {
    timeline
      .fromTo(
        bar,
        { x: 0, autoAlpha: 1 },
        { x: () => text.offsetWidth, autoAlpha: 1, duration, ease: "expo.out" },
        position,
      )
      .to(bar, { autoAlpha: 0, duration: 0.16, ease: "power2.out" }, position + duration - 0.06);
  }

  return timeline;
}

export function hideWipe(root: HTMLElement) {
  const text = root.querySelector<HTMLElement>(`.${styles.wipeText}`);

  if (text) {
    gsap.set(text, { clipPath: "inset(0 100% 0 0)" });
  }
}
