import { contrastRatio, mixColors } from "@/lib/color";

/** Mallarna för CV och personligt brev. Utseendet finns i document.css. */
export const DOCUMENT_TEMPLATES = [
  {
    id: "classic",
    label: "Klassisk",
    description: "Serif, centrerat namn och tydliga linjer.",
  },
  {
    id: "modern",
    label: "Modern",
    description: "Färgad rubrikyta och två kolumner.",
  },
  {
    id: "minimal",
    label: "Avskalad",
    description: "Ren och luftig, med rubrikerna i en egen kolumn.",
  },
  {
    id: "elegant",
    label: "Elegant",
    description: "Serif, stort namn och sparsam färg.",
  },
  {
    id: "nordic",
    label: "Nordisk",
    description: "Ljus ton av färgen och mjuka hörn.",
  },
] as const;

export type DocumentTemplate = (typeof DOCUMENT_TEMPLATES)[number]["id"];

export const DOCUMENT_TEMPLATE_IDS = DOCUMENT_TEMPLATES.map(({ id }) => id) as [
  DocumentTemplate,
  ...DocumentTemplate[],
];

export const ACCENT_COLORS = [
  { value: "#1f3a5f", label: "Marinblå" },
  { value: "#285b63", label: "Petrolblå" },
  { value: "#2f3437", label: "Grafit" },
  { value: "#315b4b", label: "Skogsgrön" },
  { value: "#6b3545", label: "Vinröd" },
  { value: "#9a4a2f", label: "Terrakotta" },
] as const;

export type DocumentDesign = {
  template: DocumentTemplate;
  /** Hexfärg med gemener, till exempel #1f3a5f. */
  accentColor: string;
};

export const DEFAULT_DOCUMENT_DESIGN: DocumentDesign = {
  template: "modern",
  accentColor: ACCENT_COLORS[0].value,
};

/** Minsta kontrast för vanlig text enligt WCAG AA. */
export const MIN_TEXT_CONTRAST = 4.5;

/**
 * Färgerna som en mall behöver, uträknade från den valda färgen så att texten
 * alltid går att läsa. Användaren får välja vilken färg som helst, även
 * ljusgul eller nästan svart.
 */
export function documentColors(accent: string) {
  const tint = mixColors(accent, "#ffffff", 0.12);

  // Vit text är förstahandsvalet på färgad yta. Räcker den inte blir texten
  // svart; en av dem klarar alltid gränsen.
  const onAccent =
    contrastRatio("#ffffff", accent) >= MIN_TEXT_CONTRAST
      ? "#ffffff"
      : "#000000";

  // Rubriker i färgen står på vitt eller på tint. Tint är mörkast av de två,
  // så det som går att läsa där går också att läsa på vitt.
  let accentText = accent;
  while (contrastRatio(accentText, tint) < MIN_TEXT_CONTRAST) {
    accentText = mixColors(accentText, "#000000", 0.92);
  }

  return { accent, onAccent, accentText, tint };
}
