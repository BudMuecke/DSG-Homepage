"use client";

import { useEffect, useRef } from "react";

export type RevealVariant = "rise" | "fade" | "scale";

interface Props {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: keyof React.JSX.IntrinsicElements;
  variant?: RevealVariant;
}

export default function Reveal({
  children,
  className = "",
  delay = 0,
  as: Tag = "div",
  variant = "rise",
}: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const isInView = el.getBoundingClientRect().top < window.innerHeight - 60;
    if (isInView) return;

    if (variant === "rise") {
      el.style.opacity = "0";
      el.style.transform = "translateY(20px)";
    } else if (variant === "fade") {
      el.style.opacity = "0";
    } else if (variant === "scale") {
      el.style.opacity = "0";
      el.style.transform = "scale(0.97)";
    }

    // expo ease-out
    const easing = "cubic-bezier(0.16, 1, 0.3, 1)";
    el.style.transition = `opacity 0.85s ${easing} ${delay}ms, transform 0.85s ${easing} ${delay}ms`;

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.style.opacity = "1";
          el.style.transform = "none";
          obs.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );

    obs.observe(el);
    return () => obs.disconnect();
  }, [delay, variant]);

  return (
    // @ts-expect-error — dynamic tag with ref is fine here
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
