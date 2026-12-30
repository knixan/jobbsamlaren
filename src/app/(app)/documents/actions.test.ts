import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createMany: vi.fn(),
  updateMany: vi.fn(),
  findUnique: vi.fn(),
  photoUpsert: vi.fn(),
  photoDelete: vi.fn(),
  getUser: vi.fn(),
  importCv: vi.fn(),
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: mocks.requireUser,
  getCurrentUserForMutation: mocks.getUser,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    cv: {
      createMany: mocks.createMany,
      updateMany: mocks.updateMany,
      findUnique: mocks.findUnique,
    },
    cvPhoto: { upsert: mocks.photoUpsert, deleteMany: mocks.photoDelete },
  },
}));
vi.mock("@/services/ai/import-cv", () => ({
  AiRateLimitError: class extends Error {},
  importCvForUser: mocks.importCv,
}));

import {
  deleteCvPhotoAction,
  importCvAction,
  saveCvAction,
  saveCvPhotoAction,
} from "@/app/(app)/documents/actions";
import { DEFAULT_DOCUMENT_DESIGN } from "@/lib/document-design";
import { emptyCvContent } from "@/lib/validation/cv-document";
import { MAX_PHOTO_BYTES } from "@/lib/validation/cv-photo";
import { GeminiKeyMissingError } from "@/services/ai/gemini-errors";

const input = {
  content: emptyCvContent({ name: "Anna", email: "anna@exempel.se" }),
  design: DEFAULT_DOCUMENT_DESIGN,
  savedAt: null,
};
const savedAt = "2026-12-29T18:00:00.000Z";

describe("Spara CV", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "user-1" });
    mocks.createMany.mockResolvedValue({ count: 1 });
    mocks.updateMany.mockResolvedValue({ count: 1 });
  });

  it("sparar på den inloggade användaren, oavsett vad klienten skickar", async () => {
    const result = await saveCvAction({
      ...input,
      userId: "user-2",
    } as typeof input);

    expect(result.status).toBe("success");
    expect(mocks.createMany.mock.calls[0][0].data).toMatchObject({
      userId: "user-1",
      content: input.content,
      template: "modern",
      accentColor: "#1f3a5f",
    });
    // Jobb och Om mig visar om det finns ett CV att skriva brev utifrån.
    for (const path of ["/documents", "/dashboard", "/profile"]) {
      expect(mocks.revalidatePath).toHaveBeenCalledWith(path);
    }
  });

  it("ändrar bara den egna raden, och bara den version som sidan öppnade", async () => {
    const result = await saveCvAction({ ...input, savedAt });

    expect(result).toMatchObject({
      status: "success",
      savedAt: expect.any(String),
    });
    expect(mocks.updateMany.mock.calls[0][0].where).toEqual({
      userId: "user-1",
      updatedAt: new Date(savedAt),
    });
    expect(mocks.createMany).not.toHaveBeenCalled();
  });

  it.each([null, savedAt])(
    "skriver inte över ett CV som sparats någon annanstans (öppnat: %s)",
    async (openedAt) => {
      mocks.createMany.mockResolvedValue({ count: 0 });
      mocks.updateMany.mockResolvedValue({ count: 0 });

      mocks.findUnique.mockResolvedValue({
        content: { ...input.content, name: "Från mobilen" },
        ...input.design,
        updatedAt: new Date(savedAt),
      });

      const result = await saveCvAction({ ...input, savedAt: openedAt });

      expect(result).toMatchObject({
        status: "conflict",
        current: { content: { name: "Från mobilen" }, savedAt },
      });
      expect(result.message).toContain("en annan flik");
      expect(mocks.findUnique.mock.calls[0][0].where).toEqual({
        userId: "user-1",
      });
    },
  );

  it("sparar inte ogiltigt innehåll", async () => {
    const result = await saveCvAction({
      ...input,
      content: { ...input.content, name: "" },
    });

    expect(result).toEqual({ status: "error", message: "Fyll i ditt namn." });
    expect(mocks.createMany).not.toHaveBeenCalled();
  });

  it("kräver inloggning", async () => {
    mocks.requireUser.mockRejectedValue(new Error("Du måste vara inloggad."));

    await expect(saveCvAction(input)).rejects.toThrow();
    expect(mocks.createMany).not.toHaveBeenCalled();
  });

  it("läcker inte databasens felmeddelande", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.createMany.mockRejectedValue(new Error("connection to neon failed"));

    const result = await saveCvAction(input);

    expect(result.status).toBe("error");
    expect(result.message).not.toContain("neon");
  });
});

describe("Läs in gammalt CV", () => {
  const cvForm = (text: string, type = "text/plain") => {
    const formData = new FormData();
    formData.set("cv", new File([text], "cv.txt", { type }));
    return formData;
  };
  const content = emptyCvContent({ name: "Anna", email: "" });
  const cvText =
    "Anna Andersson\nUtvecklare på Exempelbolaget 2020–2022\nReact";

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({
      id: "user-1",
      name: "Kontonamn",
      email: "konto@exempel.se",
    });
    mocks.importCv.mockResolvedValue({ content, isIncomplete: false });
  });

  it("fyller i formuläret utan att spara något", async () => {
    const result = await importCvAction(cvForm(cvText));

    expect(mocks.importCv).toHaveBeenCalledWith(
      "user-1",
      cvText,
      expect.objectContaining({ name: "Kontonamn" }),
    );
    expect(result).toMatchObject({ status: "success", content });
    expect(mocks.createMany).not.toHaveBeenCalled();
  });

  it("säger till när allt inte kunde föras över", async () => {
    mocks.importCv.mockResolvedValue({ content, isIncomplete: true });
    const result = await importCvAction(cvForm(cvText));

    expect(result.message).toContain("allt kunde inte föras över");
  });

  it("anropar inte AI för den som inte är inloggad eller för fel filtyp", async () => {
    expect((await importCvAction(cvForm(cvText, "image/png"))).status).toBe(
      "error",
    );
    mocks.getUser.mockResolvedValue(null);
    expect((await importCvAction(cvForm(cvText))).message).toContain(
      "inloggad",
    );
    expect(mocks.importCv).not.toHaveBeenCalled();
  });

  it("visar egna fel och aldrig Googles feltext", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.importCv.mockRejectedValue(new GeminiKeyMissingError());
    expect((await importCvAction(cvForm(cvText))).message).toBe(
      "Lägg till en Gemini API-nyckel i Inställningar.",
    );

    mocks.importCv.mockRejectedValue(new Error("intern detalj"));
    expect((await importCvAction(cvForm(cvText))).message).toBe(
      "CV:t kunde inte läsas in. Försök igen.",
    );
  });
});

describe("Spara profilbild", () => {
  const photoForm = (bytes: Uint8Array<ArrayBuffer>) => {
    const formData = new FormData();
    formData.set("photo", new File([bytes], "a.jpg", { type: "image/jpeg" }));
    return formData;
  };
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0xff, 0xd9]);

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "user-1" });
    mocks.photoUpsert.mockResolvedValue({ updatedAt: new Date(5) });
  });

  it("sparar bilden på den inloggade användaren", async () => {
    await expect(saveCvPhotoAction(photoForm(jpeg))).resolves.toEqual({
      status: "success",
      photoUrl: "/api/cv/photo?v=5",
    });
    expect(mocks.photoUpsert.mock.calls[0][0].where).toEqual({
      userId: "user-1",
    });
  });

  it("nekar för stora filer och filer som inte är JPG", async () => {
    const tooLarge = new Uint8Array(MAX_PHOTO_BYTES + 1);
    tooLarge.set(jpeg);
    const svg = new TextEncoder().encode("<svg onload=alert(1)></svg>");

    await expect(saveCvPhotoAction(photoForm(tooLarge))).resolves.toEqual({
      status: "error",
      message: "Den beskurna bilden är för stor. Max 300 kB.",
    });
    await expect(saveCvPhotoAction(photoForm(svg))).resolves.toEqual({
      status: "error",
      message: "Bilden går inte att läsa.",
    });
    await expect(saveCvPhotoAction(new FormData())).resolves.toEqual({
      status: "error",
      message: "Välj en bild.",
    });
    expect(mocks.photoUpsert).not.toHaveBeenCalled();
  });

  it("tar bara bort den egna bilden", async () => {
    await deleteCvPhotoAction();

    expect(mocks.photoDelete).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
  });

  it("kräver inloggning", async () => {
    mocks.requireUser.mockRejectedValue(new Error("Du måste vara inloggad."));

    await expect(saveCvPhotoAction(photoForm(jpeg))).rejects.toThrow();
    await expect(deleteCvPhotoAction()).rejects.toThrow();
    expect(mocks.photoUpsert).not.toHaveBeenCalled();
    expect(mocks.photoDelete).not.toHaveBeenCalled();
  });
});
