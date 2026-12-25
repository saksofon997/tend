import { describe, expect, it, mock, spyOn } from "bun:test";
import type { ItemFormValues } from "@/components/forms/item-form";
import { sr } from "@/lib/i18n/dictionaries";
import { submitItem } from "@/lib/items/submit-item";
import { dateInputToIso } from "@/lib/onboarding/constants";

const draft: ItemFormValues = {
  name: " Water plants ",
  type: "want",
  rhythmDays: 5,
  lifeArea: "household",
  lastTendedDate: "2026-12-20",
  sharedWithEmail: " friend@example.com ",
};

describe.each([
  { method: "POST" as const, path: "/api/v1/items" },
  { method: "PATCH" as const, path: "/api/v1/items/item-1" },
])("$method item submission", ({ method, path }) => {
  it.each([
    {
      name: "a rejected connection",
      fail: () => Promise.reject(new TypeError("Failed to fetch")),
    },
    {
      name: "an HTML gateway error",
      fail: async () => new Response("<h1>Bad Gateway</h1>", { status: 502 }),
    },
  ])("allows one successful retry with the original draft after $name", async ({ fail }) => {
    const fetchMock = spyOn(globalThis, "fetch")
      .mockImplementationOnce(fail)
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    let submitting = false;
    let error: string | null = "Previous error";
    const feedback = {
      setSubmitting: (pending: boolean) => {
        submitting = pending;
      },
      setError: (message: string | null) => {
        error = message;
      },
      recoveryMessage: sr["errors.item.saveRetry"],
    };

    try {
      const attempt = submitItem(path, method, draft, feedback);
      expect(submitting).toBe(true);
      expect(error).toBeNull();
      expect(await attempt).toBe(false);
      expect(submitting).toBe(false);
      expect(error).toBe(feedback.recoveryMessage);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      expect(await submitItem(path, method, draft, feedback)).toBe(true);
      expect(error).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(2);
      const [firstRequest, retryRequest] = fetchMock.mock.calls;
      expect(retryRequest).toEqual(firstRequest);
      expect(retryRequest?.[0]).toBe(path);
      expect(retryRequest?.[1]?.method).toBe(method);
      expect(JSON.parse(String(retryRequest?.[1]?.body))).toMatchObject({
        name: draft.name.trim(),
        type: draft.type,
        rhythmDays: draft.rhythmDays,
        lifeArea: draft.lifeArea,
        lastTendedAt: dateInputToIso(draft.lastTendedDate),
        sharedWithEmail: draft.sharedWithEmail.trim(),
      });
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("keeps the API error and restores the controls after a JSON rejection", async () => {
    const fetchMock = spyOn(globalThis, "fetch").mockResolvedValueOnce(
      Response.json({ error: "Item name is already in use" }, { status: 400 }),
    );
    const setError = mock();
    const setSubmitting = mock();

    try {
      expect(
        await submitItem(path, method, draft, {
          setError,
          setSubmitting,
          recoveryMessage: sr["errors.item.saveRetry"],
        }),
      ).toBe(false);
      expect(setError.mock.calls).toEqual([[null], ["Item name is already in use"]]);
      expect(setSubmitting.mock.calls).toEqual([[true], [false]]);
    } finally {
      fetchMock.mockRestore();
    }
  });
});
