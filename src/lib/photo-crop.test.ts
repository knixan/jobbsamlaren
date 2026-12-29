import { describe, expect, it } from "vitest";

import { clampPhotoCrop, photoCropArea } from "@/lib/photo-crop";
import {
  hasJpegSignature,
  MAX_PHOTO_SOURCE_BYTES,
  photoSourceError,
} from "@/lib/validation/cv-photo";

const portrait = { width: 1000, height: 2000 };

describe("Beskärning av profilbilden", () => {
  it("visar hela kortsidan utan zoom", () => {
    expect(photoCropArea(portrait, { zoom: 1, x: 0.5, y: 0.5 })).toEqual({
      left: 0,
      top: 500,
      size: 1000,
    });
  });

  it.each([
    { zoom: 1, x: 0, y: 0 },
    { zoom: 2, x: 1, y: 1 },
    { zoom: 4, x: -3, y: 9 },
  ])("hamnar aldrig utanför bilden: %j", (crop) => {
    const { left, top, size } = photoCropArea(portrait, crop);

    expect(left).toBeGreaterThanOrEqual(0);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(left + size).toBeLessThanOrEqual(portrait.width);
    expect(top + size).toBeLessThanOrEqual(portrait.height);
  });

  it("begränsar zoomen och håller mitten inom bilden", () => {
    expect(clampPhotoCrop(portrait, { zoom: 0, x: 0, y: 0 })).toEqual({
      zoom: 1,
      x: 0.5,
      y: 0.25,
    });
    expect(clampPhotoCrop(portrait, { zoom: 99, x: 0.5, y: 0.5 }).zoom).toBe(4);
  });
});

describe("Kontroll av bilden", () => {
  it("godtar JPG, PNG och WebP upp till 15 MB", () => {
    expect(photoSourceError({ type: "image/jpeg", size: 1 })).toBeNull();
    expect(
      photoSourceError({ type: "image/webp", size: MAX_PHOTO_SOURCE_BYTES }),
    ).toBeNull();
  });

  it("nekar HEIC, SVG och för stora filer", () => {
    expect(photoSourceError({ type: "image/heic", size: 1 })).toBe(
      "Välj en JPG- eller PNG-bild.",
    );
    expect(photoSourceError({ type: "image/svg+xml", size: 1 })).not.toBeNull();
    expect(
      photoSourceError({
        type: "image/png",
        size: MAX_PHOTO_SOURCE_BYTES + 1,
      }),
    ).toBe("Bilden är för stor. Max 15 MB.");
  });

  it("känner igen en hel JPG på innehållet", () => {
    const jpeg = [0xff, 0xd8, 0xff, 0xe0, 1, 2, 0xff, 0xd9];

    expect(hasJpegSignature(new Uint8Array(jpeg))).toBe(true);
    expect(hasJpegSignature(new Uint8Array(jpeg.slice(0, 6)))).toBe(false);
    expect(hasJpegSignature(new TextEncoder().encode("<svg></svg>"))).toBe(
      false,
    );
    expect(hasJpegSignature(new Uint8Array())).toBe(false);
  });
});
