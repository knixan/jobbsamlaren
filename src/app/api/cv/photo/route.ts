import { getCvPhoto } from "@/data/cv-photo";
import { getCurrentUserForMutation } from "@/lib/session";

const noStore = { "Cache-Control": "private, no-store" };

/** Den inloggades egen profilbild. Det går inte att be om någon annans. */
export async function GET() {
  const user = await getCurrentUserForMutation();
  if (!user) {
    return Response.json(
      { error: "Du måste vara inloggad." },
      { status: 401, headers: noStore },
    );
  }

  try {
    const photo = await getCvPhoto(user.id);
    if (!photo) {
      return Response.json(
        { error: "Du har ingen profilbild." },
        { status: 404, headers: noStore },
      );
    }
    return new Response(photo.data, {
      headers: { ...noStore, "Content-Type": "image/jpeg" },
    });
  } catch {
    console.error("Profilbilden kunde inte läsas.");
    return Response.json(
      { error: "Bilden kunde inte hämtas. Försök igen." },
      { status: 500, headers: noStore },
    );
  }
}
