import { cn } from "@/lib/utils";

export type EditorView = "edit" | "preview";

/** Växlar mellan formulär och förhandsvisning på skärmar utan plats för båda. */
export function ViewToggle({
  view,
  onChange,
}: {
  view: EditorView;
  onChange: (view: EditorView) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Visa"
      className="flex w-fit gap-1 rounded-full bg-muted p-1 lg:hidden"
    >
      <ViewButton active={view === "edit"} onClick={() => onChange("edit")}>
        Redigera
      </ViewButton>
      <ViewButton
        active={view === "preview"}
        onClick={() => onChange("preview")}
      >
        Förhandsvisa
      </ViewButton>
    </div>
  );
}

function ViewButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-9 rounded-full px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "bg-card shadow-sm",
      )}
    >
      {children}
    </button>
  );
}
