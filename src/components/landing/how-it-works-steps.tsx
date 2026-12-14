"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { CircleCheckIcon, SearchIcon, SparklesIcon } from "lucide-react";

const steps = [
  {
    title: "Berätta vad du söker",
    description:
      "Skapa en sökprofil med roller, orter och arbetsformer som passar dig.",
    icon: SearchIcon,
  },
  {
    title: "Hitta matchande jobb",
    description:
      "Jobbsamlaren söker på flera jobbsidor och samlar träffarna i en lista per sökprofil.",
    icon: SparklesIcon,
  },
  {
    title: "Håll koll på dina jobb",
    description: "Spara intressanta jobb och markera vilka du har sökt.",
    icon: CircleCheckIcon,
  },
];

export function HowItWorksSteps() {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (
      !list ||
      typeof IntersectionObserver !== "function" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      list.dataset.visible = "true";
      observer.disconnect();
    });
    observer.observe(list);

    return () => observer.disconnect();
  }, []);

  return (
    <ol
      data-thread="steps"
      ref={listRef}
      role="list"
      className="landing-steps list-none"
    >
      {steps.map((step, index) => {
        const Icon = step.icon;

        return (
          <li
            key={step.title}
            className="landing-step"
            style={{ "--step-index": index } as CSSProperties}
          >
            <span className="landing-step-icon" data-thread={`step-${index}`}>
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <strong className="text-base font-semibold leading-snug sm:text-lg">
                {step.title}
              </strong>
              <span className="text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
