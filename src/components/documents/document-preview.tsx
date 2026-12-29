"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** 210 mm i CSS-pixlar (96 per tum). Samma bredd som .doc i document.css. */
const PAPER_WIDTH = (210 / 25.4) * 96;

/** Visar ett dokument i A4-bredd, förminskat så att det får plats. */
export function DocumentPreview({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      // Bredden är 0 när förhandsvisningen är dold på mobil.
      const width = entry.contentRect.width;
      if (width > 0) setZoom(width / PAPER_WIDTH);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={cn("w-full overflow-hidden bg-white", className)}>
      <div style={{ zoom: zoom ?? 0.1 }} className={cn(!zoom && "invisible")}>
        {children}
      </div>
    </div>
  );
}
