/**
 * Öppnar en sida med en riktig omladdning. Används när användaren byts, alltså
 * vid in- och utloggning: Next behåller annars lämnade sidor i bakgrunden, och
 * då kan nästa person i samma flik se den förras uppgifter.
 */
export function loadPage(path: string) {
  window.location.assign(path);
}
