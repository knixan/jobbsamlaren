import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  remove: vi.fn(),
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: mocks.requireUser,
  getCurrentUserForMutation: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/data/cover-letters", () => ({
  saveCoverLetter: mocks.save,
  deleteCoverLetter: mocks.remove,
}));
vi.mock("@/services/ai/import-cv", () => ({
  AiRateLimitError: class extends Error {},
  importCvForUser: vi.fn(),
}));

import {
  deleteCoverLetterAction,
  saveCoverLetterAction,
} from "@/app/(app)/documents/actions";
import { DEFAULT_DOCUMENT_DESIGN } from "@/lib/document-design";

const id = "cjld2cjxh0000qzrmn831i7rn";
const savedAt = "2026-12-29T18:00:00.000Z";
const input = {
  title: "Projektledare, Exempelbolaget",
  body: "Hej! Jag söker tjänsten.",
  design: DEFAULT_DOCUMENT_DESIGN,
  jobId: null,
  target: null,
};

describe("Server actions för personligt brev", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.requireUser.mockResolvedValue({ id: "user-1" });
    mocks.save.mockResolvedValue({ status: "saved", id, savedAt });
    mocks.remove.mockResolvedValue("deleted");
  });

  it("sparar på den inloggade användaren, oavsett vad klienten skickar", async () => {
    const result = await saveCoverLetterAction({
      ...input,
      userId: "user-2",
    } as typeof input);

    expect(result).toMatchObject({ status: "success", id, savedAt });
    expect(mocks.save).toHaveBeenCalledWith("user-1", input);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/documents");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard");
  });

  it("sparar inte ett ogiltigt brev", async () => {
    const result = await saveCoverLetterAction({ ...input, body: "  " });

    expect(result).toEqual({ status: "error", message: "Brevet är tomt." });
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("skickar vidare breven när det är fullt", async () => {
    mocks.save.mockResolvedValue({ status: "full", letters: [] });

    await expect(saveCoverLetterAction(input)).resolves.toEqual({
      status: "full",
      letters: [],
    });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("förklarar en krock med en annan flik", async () => {
    mocks.save.mockResolvedValue({ status: "conflict" });

    const result = await saveCoverLetterAction(input);

    expect(result).toMatchObject({
      status: "conflict",
      message: expect.stringContaining("en annan flik"),
    });
  });

  it("läcker inte databasens fel", async () => {
    mocks.save.mockRejectedValue(new Error("hemlig databasinfo"));
    mocks.remove.mockRejectedValue(new Error("hemlig databasinfo"));

    for (const result of [
      await saveCoverLetterAction(input),
      await deleteCoverLetterAction({ id, savedAt }),
    ]) {
      expect(result.status).toBe("error");
      expect(JSON.stringify(result)).not.toContain("hemlig");
    }
  });

  it("tar bara bort brev åt den inloggade användaren", async () => {
    await expect(deleteCoverLetterAction({ id, savedAt })).resolves.toEqual({
      status: "success",
    });
    expect(mocks.remove).toHaveBeenCalledWith("user-1", { id, savedAt });
  });

  it("säger till när brevet ändrats sedan listan visades", async () => {
    mocks.remove.mockResolvedValue("conflict");

    const result = await deleteCoverLetterAction({ id, savedAt });

    expect(result).toMatchObject({
      status: "error",
      message: expect.stringContaining("en annan flik"),
    });
    // Listan laddas om, så att användaren ser vad som ligger sparat nu.
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/documents");
  });

  it("kräver inloggning", async () => {
    mocks.requireUser.mockRejectedValue(new Error("Du måste vara inloggad."));

    await expect(saveCoverLetterAction(input)).rejects.toThrow();
    await expect(deleteCoverLetterAction({ id, savedAt })).rejects.toThrow();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(mocks.remove).not.toHaveBeenCalled();
  });
});
