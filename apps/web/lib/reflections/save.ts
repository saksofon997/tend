import type { ReflectionResponse } from "@/lib/reflections/serialize";
import { createReflectionWriter } from "@tend/domain";

export const saveReflection = createReflectionWriter(
  async (entryDate, body): Promise<ReflectionResponse | null> => {
    const response = await fetch(`/api/v1/reflections/${entryDate}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    });

    if (!response.ok) {
      throw new Error("save-failed");
    }

    const payload = (await response.json()) as { entry: ReflectionResponse | null };
    return payload.entry;
  },
);
