"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const ROOT_CLASS = "doc-print-root";

/**
 * Lägger dokumentet i en egen rot direkt i body, dold på skärmen. När sidan
 * skrivs ut visar document.css bara den roten. Den ligger kvar så länge
 * komponenten visas, så att även Ctrl+P skriver ut dokumentet och så att
 * mobiler hinner läsa den (de väntar inte in utskriftsrutan).
 */
export function PrintDocument({ children }: { children: ReactNode }) {
  const [root, setRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    // Skapas i en effect och inte vid renderingen: Next behåller sidor man
    // lämnat i bakgrunden, och då ska roten bort så att nästa sida går att
    // skriva ut som vanligt.
    const element = document.createElement("div");
    element.className = ROOT_CLASS;
    document.body.append(element);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRoot(element);
    return () => element.remove();
  }, []);

  return root ? createPortal(children, root) : null;
}

/** Öppnar utskriftsrutan. title blir förslaget på filnamn. */
export async function printDocument(title: string) {
  const root = document.querySelector(`.${ROOT_CLASS}`);
  const paper = root?.querySelector(".doc");
  const fontFamily = paper ? getComputedStyle(paper).fontFamily : "serif";
  // Typsnitt och bilder i den dolda roten laddas annars först i utskriften.
  await Promise.allSettled([
    ...["400 16px", "700 16px", "italic 400 16px"].map((font) =>
      document.fonts.load(`${font} ${fontFamily}`),
    ),
    ...Array.from(root?.querySelectorAll("img") ?? [], (image) =>
      image.decode(),
    ),
  ]);

  const previousTitle = document.title;
  document.title = title;
  window.addEventListener(
    "afterprint",
    () => {
      document.title = previousTitle;
    },
    { once: true },
  );
  window.print();
}
