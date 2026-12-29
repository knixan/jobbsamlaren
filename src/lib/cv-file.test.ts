import { describe, expect, it, vi } from "vitest";

const extractText = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("unpdf", () => ({ extractText, getDocumentProxy: vi.fn() }));

import { checkCvFile, readCvText } from "@/lib/cv-file";
import { MAX_CV_SIZE_BYTES } from "@/lib/validation/cv";

const text =
  "Anna Andersson\nUtvecklare på Exempelbolaget\nReact och TypeScript";
const file = (content: BlobPart, type: string) =>
  new File([content], "cv", { type });

describe("Uppladdat CV", () => {
  it("nekar saknad fil, fel typ och för stor fil", () => {
    expect(checkCvFile(null).ok).toBe(false);
    expect(checkCvFile("cv.pdf").ok).toBe(false);
    expect(checkCvFile(file(text, "image/png")).ok).toBe(false);
    expect(
      checkCvFile(file("a".repeat(MAX_CV_SIZE_BYTES + 1), "text/plain")).ok,
    ).toBe(false);
    expect(checkCvFile(file(text, "text/plain")).ok).toBe(true);
  });

  it("behåller PDF:ens radbrytningar bara när det efterfrågas", async () => {
    extractText.mockResolvedValue({ text });
    const cv = file("%PDF-1.7", "application/pdf");

    expect(await readCvText(cv, { keepLineBreaks: true })).toEqual({
      ok: true,
      text,
    });
    expect(await readCvText(cv, { keepLineBreaks: false })).toEqual({
      ok: true,
      text: text.replaceAll("\n", " "),
    });
  });

  it("läser inte en fil som bara utger sig för att vara PDF", async () => {
    extractText.mockClear();
    const result = await readCvText(file(text, "application/pdf"), {
      keepLineBreaks: true,
    });

    expect(result.ok).toBe(false);
    expect(extractText).not.toHaveBeenCalled();
  });
});
