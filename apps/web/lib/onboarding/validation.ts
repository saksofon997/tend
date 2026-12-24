import { isValidTimeZone } from "@tend/domain";
import { z } from "zod";

export const completeOnboardingSchema = z.object({
  completed: z.literal(true),
  timezone: z
    .string()
    .trim()
    .refine((value) => isValidTimeZone(value), "Timezone must be a valid IANA timezone")
    .optional(),
});

export function formatZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Validation failed";
}
