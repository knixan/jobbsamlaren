import { suggestPlace } from "@/integrations/shared/places";

/** Varningen när en sökprofil sparas med orter som inte känns igen. */
export function unknownLocationsMessage(locations: string[]) {
  const names = locations.map((location) => {
    const suggestion = suggestPlace(location);
    return suggestion
      ? `”${location}” (menade du ${suggestion}?)`
      : `”${location}”`;
  });
  return `Vi känner inte igen ${names.join(", ")}. Kontrollera stavningen under Platser, eller kryssa i att du vill spara ändå.`;
}
