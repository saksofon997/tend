import type { ReflectionResponse } from "@/lib/reflections/serialize";
import { type ReflectionWriter, createReflectionWriter } from "@tend/domain";

type WebReflectionWriter = ReflectionWriter<ReflectionResponse | null>;

let current: { userId: string; writer: WebReflectionWriter } | null = null;

export function reflectionWriterFor(userId: string): WebReflectionWriter {
  if (current?.userId === userId) {
    return current.writer;
  }

  current?.writer.close();
  const writer = createReflectionWriter(
    async (entryDate, body, order): Promise<ReflectionResponse | null> => {
      const response = await fetch(`/api/v1/reflections/${entryDate}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        // The session cookie is shared by every tab, so the server checks whose page this is.
        body: JSON.stringify({ body, order, userId }),
      });

      if (!response.ok) {
        throw new Error("save-failed");
      }

      const payload = (await response.json()) as { entry: ReflectionResponse | null };
      return payload.entry;
    },
  );
  current = { userId, writer };
  return writer;
}
