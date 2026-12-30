export type GeneratedLetter =
  { ok: true; body: string } | { ok: false; message: string };

/** Ber AI skriva ett brev till annonsen. Sparar inget och kastar aldrig fel. */
export async function generateLetter(
  jobId: string,
  searchProfileId: string,
): Promise<GeneratedLetter> {
  try {
    const response = await fetch("/api/ai/cover-letter", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId, searchProfileId }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
      result?: { coverLetter: string };
    };
    if (response.ok && data.result) {
      return { ok: true, body: data.result.coverLetter };
    }
    return {
      ok: false,
      message: data.error ?? "Personligt brev kunde inte skapas.",
    };
  } catch {
    return {
      ok: false,
      message: "Kunde inte nå servern. Kontrollera din internetanslutning.",
    };
  }
}
