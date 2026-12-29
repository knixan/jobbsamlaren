import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * All läsning och skrivning av profilbilden går via den här filen, så att
 * lagringen går att byta om databasen blir för liten.
 */

/** Adressen till bilden. Versionen gör att en ny bild visas direkt. */
function photoUrl(updatedAt: Date) {
  return `/api/cv/photo?v=${updatedAt.getTime()}`;
}

/** Adressen till användarens bild, eller null. Läser inte själva bilden. */
export async function getCvPhotoUrl(userId: string) {
  const photo = await prisma.cvPhoto.findUnique({
    where: { userId },
    select: { updatedAt: true },
  });
  return photo ? photoUrl(photo.updatedAt) : null;
}

export async function getCvPhoto(userId: string) {
  return prisma.cvPhoto.findUnique({
    where: { userId },
    select: { data: true, updatedAt: true },
  });
}

/** Sparar eller byter bilden och returnerar den nya adressen. */
export async function saveCvPhoto(
  userId: string,
  data: Uint8Array<ArrayBuffer>,
) {
  const photo = await prisma.cvPhoto.upsert({
    where: { userId },
    create: { userId, data },
    update: { data },
    select: { updatedAt: true },
  });
  return photoUrl(photo.updatedAt);
}

export async function deleteCvPhoto(userId: string) {
  await prisma.cvPhoto.deleteMany({ where: { userId } });
}
