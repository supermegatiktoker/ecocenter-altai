"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "article";
};

export default function Reveal({ children, className = "", delay = 0, as: Element = "div" }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.entered = "";
      observer.disconnect();
    }, { threshold: 0.02 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <Element ref={(node: HTMLElement | null) => { ref.current = node; }}
    style={delay ? { animationDelay: `${delay}ms` } : undefined} className={`ea-reveal ${className}`}>{children}</Element>;
}
