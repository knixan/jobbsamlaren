import { z } from "zod";

import { isHexColor } from "@/lib/color";
import { DOCUMENT_TEMPLATE_IDS } from "@/lib/document-design";

/** Mall och färg. Färgen hamnar i en style, så bara rena hexfärger godtas. */
export const documentDesignSchema = z.object({
  template: z.enum(DOCUMENT_TEMPLATE_IDS, "Välj en mall."),
  accentColor: z
    .string()
    .refine(isHexColor, "Ange färgen som en hexkod, t.ex. #1f3a5f.")
    .transform((color) => color.toLowerCase()),
});
