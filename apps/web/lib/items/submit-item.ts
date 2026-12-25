import type { ItemFormValues } from "@/components/forms/item-form";
import { sharedWithEmailUpdate } from "@tend/domain";

interface ItemSubmissionFeedback {
  setSubmitting: (submitting: boolean) => void;
  setError: (error: string | null) => void;
  recoveryMessage: string;
  initialSharedEmail?: string;
}

export async function submitItem(
  path: string,
  method: "POST" | "PATCH",
  values: ItemFormValues,
  { setSubmitting, setError, recoveryMessage, initialSharedEmail }: ItemSubmissionFeedback,
): Promise<boolean> {
  setSubmitting(true);
  setError(null);

  try {
    const response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: values.name.trim(),
        type: values.type,
        rhythmDays: values.rhythmDays,
        lifeArea: values.lifeArea,
        lastTendedOn: values.chosenTendedDate,
        ...sharedWithEmailUpdate(initialSharedEmail, values.sharedWithEmail),
      }),
    });
    if (response.ok) return true;

    const body = (await response.json()) as { error?: unknown } | null;
    setError(typeof body?.error === "string" ? body.error : recoveryMessage);
  } catch {
    setError(recoveryMessage);
  }

  setSubmitting(false);
  return false;
}
