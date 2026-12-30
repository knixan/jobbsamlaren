"use client";

import { useEffect, useRef, useState } from "react";

import {
  createThread,
  type Point,
  type Thread,
} from "@/components/landing/thread-path";

type Box = { left: number; top: number; width: number; height: number };

/** Läget i layouten. Till skillnad från getBoundingClientRect påverkas det inte av animationer. */
function layoutBox(element: HTMLElement, root: HTMLElement): Box {
  let left = 0;
  let top = 0;
  let node: HTMLElement | null = element;
  while (node && node !== root) {
    left += node.offsetLeft;
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return {
    left,
    top,
    width: element.offsetWidth,
    height: element.offsetHeight,
  };
}

/**
 * Trådens väg genom sidan. Punkterna utgår från element med data-thread, så att
 * tråden går bredvid texterna och bakom korten oavsett skärmbredd.
 */
function route(root: HTMLElement): Point[] | null {
  const boxes = new Map<string, Box>();
  for (const element of root.querySelectorAll<HTMLElement>("[data-thread]")) {
    boxes.set(element.dataset.thread ?? "", layoutBox(element, root));
  }

  let complete = true;
  /** En punkt i elementets ruta (0–1), med förskjutning i pixlar. */
  const at = (name: string, x: number, y: number, dx = 0, dy = 0): Point => {
    const box = boxes.get(name);
    if (!box) {
      complete = false;
      return [0, 0];
    }
    return [box.left + box.width * x + dx, box.top + box.height * y + dy];
  };
  /** En punkt på höjd med elementet men på en fast plats i sidled. */
  const beside = (x: number, name: string, y: number, dy = 0): Point => [
    x,
    at(name, 0, y, 0, dy)[1],
  ];

  const width = root.clientWidth;
  const wide = window.matchMedia("(min-width: 64rem)").matches;
  const medium = window.matchMedia("(min-width: 48rem)").matches;
  const left = medium ? 14 : 8;
  const right = width - left;

  const steps: Point[] = [
    at("step-0", 0.5, 0.5),
    at("step-0", 0, 1, medium ? -26 : -11, 16),
    at("step-1", 0.5, 0.5),
    at("step-1", 0, 1, medium ? -34 : -15, 14),
    at("step-2", 0, 0.9, -8),
    // Under sista raden, även när texten bryts på två rader.
    beside(at("step-2", 1, 0)[0], "steps", 1, 10),
    beside(at("step-2", 1, 0, medium ? 150 : 110)[0], "steps", 1, 20),
  ];

  const points: Point[] = medium
    ? [
        at("hero-art", 0.45, 0.8),
        at("hero-art", 0.2, 1, 0, 24),
        at("how-title", 0, 0.5, -28),
        at("step-0", 0, 0, -24, -22),
        ...steps,
        beside(right, "sources", 0, -10),
        beside(right, "sources", 0.75),
        at("demo", 0.62, 0, 0, -44),
        at("map", 0.5, 0.6),
        ...(window.matchMedia("(min-width: 80rem)").matches
          ? [
              beside(left, "demo-title", 0.5),
              beside(left + 6, "demo-title", 1, 50),
              at("demo", 0, 0.82, -70),
              at("demo", 0.3, 1, 0, 40),
            ]
          : [at("demo", 0.5, 0.5), at("demo", 0.3, 1, 0, 20)]),
        at("documents-art", 0.5, 0.3),
        at("documents-art", 0.6, 0.85),
        // I luften mellan sektionerna, så att tråden inte korsar någon text.
        beside(width * 0.5, "documents", 1, wide ? 34 : 22),
        beside(width * 0.75, "documents", 1, wide ? 44 : 26),
        ...(wide
          ? [
              // En ögla i luften till höger om texten.
              at("dialogues-text", 0, 0, width * 0.79, -70),
              at("dialogues-text", 0, 0, width * 0.86, 10),
              at("dialogues-text", 0, 0, width * 0.79, 74),
              at("dialogues-text", 0, 0, width * 0.725, 8),
              at("dialogues-text", 0, 0, width * 0.79, -34),
              at("dialogues-text", 0, 0, width * 0.885, 70),
              at("book", 0.8, 0, 0, -60),
            ]
          : [
              beside(right, "dialogues-title", 0.5),
              beside(right, "dialogues-text", 0.8),
              beside(right - 100, "dialogues-text", 1, 60),
            ]),
        at("book", 0.55, 0.4),
        at("book", 0.16, 1, 0, 34),
        at("donate", 0.4, 0.5),
        at("donate", 0.78, 1, 0, 26),
        at("faq-title", 1, 0.5, 90),
        at("faq-list", 0.82, 0.4),
        at("faq-list", 0.76, 1, 0, 16),
        at("faq-end", 1, 0.5, 14),
      ]
    : [
        at("hero-art", 0.55, 0.8),
        beside(right, "how-title", 0, -150),
        beside(left, "how-title", 0.5),
        ...steps,
        beside(right, "sources", 0, -120),
        beside(left, "sources", 0.5),
        at("map", 0.5, 0.6),
        beside(right, "demo-title", 0.5),
        at("demo", 0.5, 0.4),
        beside(left, "demo", 0.8),
        at("demo", 0.4, 1, 0, 16),
        at("documents-art", 0.5, 0.4),
        beside(left, "documents-text", 0, -14),
        beside(left, "documents-text", 1),
        beside(width * 0.5, "documents", 1, 22),
        beside(width * 0.85, "documents", 1, 28),
        beside(right, "dialogues-title", 0.4),
        beside(right, "dialogues-text", 1),
        beside(right, "book", 0.12),
        at("book", 0.5, 0.5),
        at("book", 0.3, 1, 0, 24),
        at("donate", 0.6, 0.5),
        at("faq-title", 1, 0.2, 40),
        beside(right, "faq-list", 0.3),
        beside(left, "faq-list", 0.8),
        at("faq-end", 0.5, 0, 0, -12),
      ];

  return complete ? points : null;
}

/** Guldtråden bakom hela startsidan. Den följer med när man scrollar, både ner och upp. */
export function GoldenThread() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [thread, setThread] = useState<Thread | null>(null);

  useEffect(() => {
    const root = svgRef.current?.parentElement;
    if (!root) return;

    const observer = new ResizeObserver(() => {
      const points = route(root);
      // Tråden får gå ut i marginalen men inte utanför fönstret.
      const offset = root.getBoundingClientRect().left;
      const edge = document.documentElement.clientWidth - offset;
      setThread(points && createThread(points, [4 - offset, edge - 4]));
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !thread) return;

    let frame = 0;
    const draw = () => {
      frame = 0;
      const seen = window.innerHeight * 0.78 - svg.getBoundingClientRect().top;
      svg.style.setProperty("--thread-drawn", String(thread.progressAt(seen)));
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(draw);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [thread]);

  return (
    <svg ref={svgRef} className="landing-thread" aria-hidden="true">
      {thread && (
        <>
          <path className="landing-thread-glow" d={thread.d} pathLength={1} />
          <path d={thread.d} pathLength={1} />
        </>
      )}
    </svg>
  );
}
