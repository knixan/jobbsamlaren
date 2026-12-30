import { parseJobDescription } from "@/lib/job-description";

/** Annonstexten med rubriker, stycken och punktlistor. */
export function JobDescription({ text }: { text: string }) {
  return (
    <div className="mt-2 max-h-128 overflow-y-auto rounded-xl bg-muted/50 p-4 sm:p-5">
      <div className="flex max-w-prose flex-col gap-3 leading-7">
        {parseJobDescription(text).map((block, index) => {
          if (block.type === "heading") {
            return (
              <p key={index} className="mt-3 font-semibold first:mt-0">
                {block.text}
              </p>
            );
          }
          if (block.type === "list") {
            return (
              <ul
                key={index}
                className="flex list-disc flex-col gap-1.5 pl-5 text-muted-foreground"
              >
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{item}</li>
                ))}
              </ul>
            );
          }
          return (
            <p
              key={index}
              className="whitespace-pre-line text-muted-foreground"
            >
              {block.text}
            </p>
          );
        })}
      </div>
    </div>
  );
}
