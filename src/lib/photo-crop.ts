/** Hur mycket användaren kan zooma in i sin bild. */
export const MAX_PHOTO_ZOOM = 4;

export type PhotoCrop = {
  /** 1 visar så mycket av bilden som får plats i en kvadrat. */
  zoom: number;
  /** Mitten av utsnittet, som andel av bildens bredd och höjd (0–1). */
  x: number;
  y: number;
};

/** Lite ovanför mitten, där ansiktet oftast är i en stående bild. */
export const INITIAL_PHOTO_CROP: PhotoCrop = { zoom: 1, x: 0.5, y: 0.4 };

type Size = { width: number; height: number };

/** Kvadraten i bildens egna pixlar. Hamnar aldrig utanför bilden. */
export function photoCropArea(image: Size, crop: PhotoCrop) {
  const size = Math.min(image.width, image.height) / crop.zoom;
  const place = (center: number, length: number) =>
    Math.min(length - size, Math.max(0, center * length - size / 2));
  return {
    left: place(crop.x, image.width),
    top: place(crop.y, image.height),
    size,
  };
}

/**
 * Nytt utsnitt med begränsad zoom och en mitt som följer med in från kanten,
 * så att nästa dragning ger effekt direkt.
 */
export function clampPhotoCrop(image: Size, crop: PhotoCrop): PhotoCrop {
  const zoom = Math.min(MAX_PHOTO_ZOOM, Math.max(1, crop.zoom));
  const { left, top, size } = photoCropArea(image, { ...crop, zoom });
  return {
    zoom,
    x: (left + size / 2) / image.width,
    y: (top + size / 2) / image.height,
  };
}
