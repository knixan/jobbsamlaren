"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ImagePlusIcon, Trash2Icon } from "lucide-react";

import {
  deleteCvPhotoAction,
  saveCvPhotoAction,
  type CvPhotoResult,
} from "@/app/(app)/documents/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import {
  clampPhotoCrop,
  INITIAL_PHOTO_CROP,
  MAX_PHOTO_ZOOM,
  photoCropArea,
  type PhotoCrop,
} from "@/lib/photo-crop";
import {
  MAX_PHOTO_BYTES,
  MAX_PHOTO_SOURCE_MB,
  PHOTO_SIZE_PX,
  PHOTO_SOURCE_TYPES,
  PHOTO_UNREADABLE_MESSAGE,
  photoSourceError,
} from "@/lib/validation/cv-photo";

const NETWORK_ERROR: CvPhotoResult = {
  status: "error",
  message:
    "Bilden kunde inte ändras. Kontrollera att du har internet och är inloggad (logga in i en ny flik) och försök igen.",
};

/** Lägg till, byt och ta bort profilbilden. Bilden sparas direkt. */
export function PhotoField({
  photoUrl,
  onChange,
}: {
  photoUrl: string | null;
  onChange: (photoUrl: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function pickFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Töms så att samma fil går att välja igen.
    event.target.value = "";
    if (!file) return;
    const problem = photoSourceError(file);
    setError(problem);
    if (problem) return;

    const picked = new Image();
    picked.src = URL.createObjectURL(file);
    try {
      await picked.decode();
      setImage(picked);
    } catch {
      URL.revokeObjectURL(picked.src);
      setError(PHOTO_UNREADABLE_MESSAGE);
    }
  }

  function closeCrop() {
    if (image) URL.revokeObjectURL(image.src);
    setImage(null);
  }

  function run(action: () => Promise<CvPhotoResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action().catch(() => NETWORK_ERROR);
      if (result.status === "error") {
        setError(result.message);
        return;
      }
      onChange(result.photoUrl);
      closeCrop();
    });
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">
        Profilbild{" "}
        <span className="font-normal text-muted-foreground">Frivilligt</span>
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        {photoUrl ? (
          // Privat bild i rätt storlek, så bildoptimeringen behövs inte.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt="Din profilbild"
            className="size-14 rounded-full object-cover"
          />
        ) : null}
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlusIcon data-icon="inline-start" aria-hidden="true" />
          {photoUrl ? "Byt bild" : "Lägg till bild"}
        </Button>
        {photoUrl ? (
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => run(deleteCvPhotoAction)}
          >
            {pending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <Trash2Icon data-icon="inline-start" aria-hidden="true" />
            )}
            Ta bort bild
          </Button>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept={PHOTO_SOURCE_TYPES.join(",")}
          aria-label="Välj profilbild"
          className="hidden"
          onChange={pickFile}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        JPG, PNG eller WebP, max {MAX_PHOTO_SOURCE_MB} MB. Bilden beskärs,
        krymps och sparas direkt.
      </p>
      {error && !image ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {image ? (
        <CropDialog
          image={image}
          error={error}
          pending={pending}
          onCancel={() => {
            if (pending) return;
            setError(null);
            closeCrop();
          }}
          onSave={(crop) =>
            run(async () => {
              const photo = await cropToJpeg(image, crop);
              if (!photo) {
                return { status: "error", message: PHOTO_UNREADABLE_MESSAGE };
              }
              const formData = new FormData();
              formData.set("photo", photo, "profilbild.jpg");
              return saveCvPhotoAction(formData);
            })
          }
        />
      ) : null}
    </div>
  );
}

const naturalSize = (image: HTMLImageElement) => ({
  width: image.naturalWidth,
  height: image.naturalHeight,
});

function drawCrop(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  crop: PhotoCrop,
) {
  const context = canvas.getContext("2d");
  if (!context) return false;
  const { left, top, size } = photoCropArea(naturalSize(image), crop);
  // Genomskinliga delar i en PNG blir annars svarta i en JPG.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    left,
    top,
    size,
    size,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return true;
}

/** Ritar om utsnittet, så platsdata och annat i originalet följer inte med. */
async function cropToJpeg(image: HTMLImageElement, crop: PhotoCrop) {
  const canvas = document.createElement("canvas");
  canvas.width = PHOTO_SIZE_PX;
  canvas.height = PHOTO_SIZE_PX;
  if (!drawCrop(canvas, image, crop)) return null;

  for (const quality of [0.85, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (blob && blob.size <= MAX_PHOTO_BYTES) return blob;
  }
  return null;
}

function CropDialog({
  image,
  error,
  pending,
  onCancel,
  onSave,
}: {
  image: HTMLImageElement;
  error: string | null;
  pending: boolean;
  onCancel: () => void;
  onSave: (crop: PhotoCrop) => void;
}) {
  const [crop, setCrop] = useState(() =>
    clampPhotoCrop(naturalSize(image), INITIAL_PHOTO_CROP),
  );

  /** Flyttar utsnittet. dx och dy är andelar av den synliga kvadraten. */
  function pan(dx: number, dy: number) {
    setCrop((current) => {
      const { width, height } = naturalSize(image);
      const { size } = photoCropArea({ width, height }, current);
      return clampPhotoCrop(
        { width, height },
        {
          ...current,
          x: current.x + (dx * size) / width,
          y: current.y + (dy * size) / height,
        },
      );
    });
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onCancel())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Beskär bilden</DialogTitle>
          <DialogDescription>
            Dra i bilden för att flytta den och zooma med reglaget.
          </DialogDescription>
        </DialogHeader>
        <CropCanvas image={image} crop={crop} onPan={pan} />
        <label className="flex items-center gap-3 text-sm">
          Zoom
          <input
            type="range"
            min={1}
            max={MAX_PHOTO_ZOOM}
            step={0.05}
            value={crop.zoom}
            className="flex-1 accent-primary"
            onChange={(event) =>
              setCrop(
                clampPhotoCrop(naturalSize(image), {
                  ...crop,
                  zoom: Number(event.target.value),
                }),
              )
            }
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose
            render={
              <Button type="button" variant="outline" disabled={pending} />
            }
          >
            Avbryt
          </DialogClose>
          <Button type="button" disabled={pending} onClick={() => onSave(crop)}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Använd bilden
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Egen komponent, eftersom rutans innehåll monteras senare än CropDialog.
 * Ritas bilden därifrån finns det ingen canvas att rita på första gången.
 */
function CropCanvas({
  image,
  crop,
  onPan,
}: {
  image: HTMLImageElement;
  crop: PhotoCrop;
  onPan: (dx: number, dy: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Positionen räknas ut här, eftersom movementX skiljer mellan webbläsare.
  const lastPoint = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (canvasRef.current) drawCrop(canvasRef.current, image, crop);
  }, [image, crop]);

  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    lastPoint.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const last = lastPoint.current;
    if (!last || !event.isPrimary) return;
    const { clientWidth, clientHeight } = event.currentTarget;
    onPan(
      (last.x - event.clientX) / clientWidth,
      (last.y - event.clientY) / clientHeight,
    );
    lastPoint.current = { x: event.clientX, y: event.clientY };
  }

  function onKeyDown(event: KeyboardEvent) {
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-0.05, 0],
      ArrowRight: [0.05, 0],
      ArrowUp: [0, -0.05],
      ArrowDown: [0, 0.05],
    };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    onPan(...step);
  }

  const stopDragging = () => {
    lastPoint.current = null;
  };

  return (
    <canvas
      ref={canvasRef}
      width={PHOTO_SIZE_PX}
      height={PHOTO_SIZE_PX}
      role="application"
      aria-label="Utsnitt av bilden. Flytta med piltangenterna."
      tabIndex={0}
      className="mx-auto aspect-square w-full max-w-72 cursor-grab touch-none rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onKeyDown={onKeyDown}
    />
  );
}
