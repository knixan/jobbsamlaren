"use client";

import { memo } from "react";
import { CheckIcon } from "lucide-react";

import { CoverLetterDocument } from "@/components/documents/cover-letter-document";
import { CvDocument } from "@/components/documents/cv-document";
import { DocumentPreview } from "@/components/documents/document-preview";
import {
  EXAMPLE_CV,
  EXAMPLE_LETTER,
} from "@/components/documents/example-documents";
import {
  DOCUMENT_TEMPLATES,
  type DocumentTemplate,
} from "@/lib/document-design";
import { cn } from "@/lib/utils";

type Example = "cv" | "letter";

export function TemplateCards({
  value,
  accentColor,
  onChange,
  name,
  example = "cv",
}: {
  value: DocumentTemplate;
  accentColor: string;
  onChange: (template: DocumentTemplate) => void;
  /** Gruppens namn i formuläret. Måste vara unikt på sidan. */
  name: string;
  /** Dokumentet som miniatyrerna visar. */
  example?: Example;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Mall</legend>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {DOCUMENT_TEMPLATES.map(({ id, label, description }) => (
          <label
            key={id}
            title={description}
            className="group flex cursor-pointer flex-col gap-1.5 text-center text-xs font-medium"
          >
            <input
              type="radio"
              name={name}
              value={id}
              checked={value === id}
              onChange={() => onChange(id)}
              className="peer sr-only"
            />
            <div
              className={cn(
                "relative aspect-[210/297] w-full overflow-hidden rounded-md border-2 border-border bg-white transition-colors",
                "group-hover:border-primary/50 peer-checked:border-primary",
                "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
              )}
            >
              <Thumbnail
                template={id}
                accentColor={accentColor}
                example={example}
              />
              {value === id ? (
                <span className="absolute right-1 bottom-1 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <CheckIcon aria-hidden="true" className="size-3.5" />
                </span>
              ) : null}
            </div>
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Den riktiga mallen i liten skala. */
const Thumbnail = memo(function Thumbnail({
  template,
  accentColor,
  example,
}: {
  template: DocumentTemplate;
  accentColor: string;
  example: Example;
}) {
  const design = { template, accentColor };
  return (
    <div aria-hidden="true" inert>
      <DocumentPreview>
        {example === "cv" ? (
          <CvDocument content={EXAMPLE_CV} design={design} />
        ) : (
          <CoverLetterDocument
            sender={EXAMPLE_CV}
            body={EXAMPLE_LETTER}
            design={design}
          />
        )}
      </DocumentPreview>
    </div>
  );
});
