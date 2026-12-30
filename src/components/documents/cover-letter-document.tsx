import { DocumentHeader } from "@/components/documents/document-header";
import { DocumentSheet } from "@/components/documents/document-sheet";
import type { LetterSender } from "@/data/cover-letters";
import type { DocumentDesign } from "@/lib/document-design";

type CoverLetterDocumentProps = {
  sender: LetterSender;
  body: string;
  design: DocumentDesign;
};

/** Det personliga brevet som det ser ut på papper, i samma mallar som CV:t. */
export function CoverLetterDocument({
  sender,
  body,
  design,
}: CoverLetterDocumentProps) {
  // Ett stycke per <p>, så att utskriften inte lämnar en ensam rad vid sidbryt.
  const paragraphs = body.trim().split(/\n[^\S\n]*\n\s*/);

  return (
    <DocumentSheet design={design}>
      <DocumentHeader sender={sender} />
      <div className="doc-letter">
        {paragraphs.map((text, index) => (
          <p key={index} className="doc-text">
            {text}
          </p>
        ))}
      </div>
    </DocumentSheet>
  );
}
