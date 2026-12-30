import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";

import { FormCardSkeleton } from "@/components/app/form-card-skeleton";
import { PageHeading } from "@/components/app/page-heading";
import { UserProfileForm } from "@/components/profile/user-profile-form";
import { getSavedCv } from "@/data/cv";
import { hasCvFacts } from "@/lib/letter-facts";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Om mig",
};

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Verktyg"
        title="Om mig"
        description="Används tillsammans med ditt CV när AI skriver personliga brev. Berätta det som inte står i CV:t: vem du är, vad du är bra på, vad du söker och vilket tonläge du vill ha."
        size="compact"
      />
      <div className="max-w-2xl">
        <Suspense
          fallback={<FormCardSkeleton label="Laddar Om mig…" fields={7} />}
        >
          <ProfileFormLoader />
        </Suspense>
      </div>
    </div>
  );
}

async function ProfileFormLoader() {
  const user = await requireCurrentUser();
  // Sessionen är cachad, så Next vet inte att läsningen nedan sker per request.
  await io();
  const [profile, cv] = await Promise.all([
    prisma.userProfile.findUnique({
      where: { userId: user.id },
      select: {
        about: true,
        experience: true,
        projects: true,
        education: true,
        strengths: true,
        lookingFor: true,
        tonePreference: true,
      },
    }),
    getSavedCv(user.id),
  ]);

  return (
    <UserProfileForm
      hasCv={hasCvFacts(cv)}
      about={profile?.about ?? ""}
      experience={profile?.experience ?? ""}
      projects={profile?.projects ?? ""}
      education={profile?.education ?? ""}
      strengths={profile?.strengths ?? ""}
      lookingFor={profile?.lookingFor ?? ""}
      tonePreference={profile?.tonePreference ?? "professionell"}
    />
  );
}
