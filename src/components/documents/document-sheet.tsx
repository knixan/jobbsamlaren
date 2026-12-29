import type { CSSProperties, ReactNode } from "react";

import { documentColors, type DocumentDesign } from "@/lib/document-design";
import { documentSerifFont } from "@/lib/fonts";
import { cn } from "@/lib/utils";

import "./document.css";

/**
 * Pappret som CV och personligt brev ligger på. Tabellen finns bara för
 * marginalerna: thead och tfoot upprepas på varje utskriven sida.
 */
export function DocumentSheet({
  design,
  children,
}: {
  design: DocumentDesign;
  children: ReactNode;
}) {
  const colors = documentColors(design.accentColor);

  return (
    <article
      className={cn(
        "doc",
        `doc-${design.template}`,
        documentSerifFont.variable,
      )}
      style={
        {
          "--doc-accent": colors.accent,
          "--doc-on-accent": colors.onAccent,
          "--doc-accent-text": colors.accentText,
          "--doc-tint": colors.tint,
        } as CSSProperties
      }
    >
      <table className="doc-sheet" role="presentation">
        <thead>
          <tr>
            <td />
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="doc-content">{children}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td />
          </tr>
        </tfoot>
      </table>
    </article>
  );
}
