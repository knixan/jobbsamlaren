"use client";

import {
  useId,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Popover } from "@base-ui/react/popover";
import { PlusIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { hexToHsv, hsvToHex, isHexColor, type Hsv } from "@/lib/color";
import { ACCENT_COLORS } from "@/lib/document-design";
import { cn } from "@/lib/utils";

const swatchClass =
  "flex size-9 items-center justify-center rounded-full border border-border outline-none transition-shadow focus-visible:ring-3 focus-visible:ring-ring/50 sm:size-8";
const selectedClass =
  "ring-2 ring-primary ring-offset-2 ring-offset-card focus-visible:ring-primary";

type ColorPickerProps = {
  value: string;
  onChange: (color: string) => void;
};

/** Färdiga färger och en egen färg med färgyta, nyans och hexkod. */
export function ColorPicker({ value, onChange }: ColorPickerProps) {
  const labelId = useId();
  const preset = ACCENT_COLORS.find((color) => color.value === value);

  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="mb-2 text-sm font-medium">
        Färg{" "}
        <span className="font-normal text-muted-foreground">
          {preset?.label ?? `Egen (${value})`}
        </span>
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        {ACCENT_COLORS.map((color) => (
          <button
            key={color.value}
            type="button"
            title={color.label}
            aria-label={color.label}
            aria-pressed={color.value === value}
            onClick={() => onChange(color.value)}
            className={cn(swatchClass, color.value === value && selectedClass)}
            style={{ backgroundColor: color.value }}
          />
        ))}
        <Popover.Root>
          <Popover.Trigger
            title="Egen färg"
            aria-label="Egen färg"
            className={cn(
              swatchClass,
              preset ? "border-dashed border-muted-foreground" : selectedClass,
            )}
            style={preset ? undefined : { backgroundColor: value }}
          >
            {preset ? <PlusIcon aria-hidden="true" className="size-4" /> : null}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={8} className="z-50">
              <Popover.Popup
                aria-label="Egen färg"
                className="w-64 rounded-xl bg-popover p-3 text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none"
              >
                <CustomColor value={value} onChange={onChange} />
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </div>
  );
}

const clamp = (value: number, max = 1) => Math.min(max, Math.max(0, value));

function CustomColor({ value, onChange }: ColorPickerProps) {
  // Nyansen sparas här: grått, vitt och svart har ingen egen nyans, så den
  // skulle hoppa till rött om den räknades fram ur hexkoden varje gång.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const [draft, setDraft] = useState(value);
  const typed = draft.startsWith("#") ? draft : `#${draft}`;

  function pick(next: Hsv) {
    const color = hsvToHex(next);
    setHsv(next);
    setDraft(color);
    onChange(color);
  }

  function type(text: string) {
    setDraft(text);
    const color = (text.startsWith("#") ? text : `#${text}`).toLowerCase();
    if (isHexColor(color)) {
      setHsv(hexToHsv(color));
      onChange(color);
    }
  }

  function pointerPosition(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: clamp((event.clientX - box.left) / box.width),
      y: clamp((event.clientY - box.top) / box.height),
    };
  }

  function pickFromSquare(event: PointerEvent<HTMLElement>) {
    const { x, y } = pointerPosition(event);
    pick({ ...hsv, s: x, v: 1 - y });
  }

  function moveInSquare(event: KeyboardEvent) {
    const step = event.shiftKey ? 0.1 : 0.02;
    const moves: Record<string, Partial<Hsv>> = {
      ArrowRight: { s: clamp(hsv.s + step) },
      ArrowLeft: { s: clamp(hsv.s - step) },
      ArrowUp: { v: clamp(hsv.v + step) },
      ArrowDown: { v: clamp(hsv.v - step) },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    pick({ ...hsv, ...move });
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        role="application"
        aria-label="Mättnad och ljushet. Ändra med piltangenterna."
        tabIndex={0}
        className="relative h-36 cursor-crosshair touch-none rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={
          {
            background:
              "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, var(--hue))",
            "--hue": hsvToHex({ h: hsv.h, s: 1, v: 1 }),
          } as CSSProperties
        }
        onKeyDown={moveInSquare}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pickFromSquare(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            pickFromSquare(event);
          }
        }}
      >
        <span
          className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ring-1 ring-black/40"
          style={{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`,
            backgroundColor: hsvToHex(hsv),
          }}
        />
      </div>
      <input
        type="range"
        min={0}
        max={359}
        value={Math.round(hsv.h)}
        aria-label="Nyans"
        className="h-3 w-full cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{
          background:
            "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)",
        }}
        onChange={(event) => pick({ ...hsv, h: Number(event.target.value) })}
      />
      <Input
        aria-label="Hexkod"
        value={draft}
        maxLength={7}
        spellCheck={false}
        placeholder="#1f3a5f"
        aria-invalid={!isHexColor(typed) || undefined}
        onChange={(event) => type(event.target.value.trim())}
        onBlur={() => setDraft(value)}
      />
    </div>
  );
}
