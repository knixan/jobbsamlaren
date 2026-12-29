import { Gelasio, Playfair_Display } from "next/font/google";

/**
 * Rubriktypsnittet på de publika sidorna (.landing-surface). Ligger här och inte
 * i rotlayouten så att de inloggade sidorna slipper ladda det.
 */
export const landingFont = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

/**
 * Serifen i dokumentmallarna Klassisk och Elegant. Laddas inte i förväg,
 * eftersom de flesta sidor inte visar något dokument.
 */
export const documentSerifFont = Gelasio({
  variable: "--font-document-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  preload: false,
});
