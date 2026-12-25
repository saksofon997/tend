import { afterEach, describe, expect, it, setSystemTime } from "bun:test";
import { t } from "@i18n";
import type { TendPreset } from "@tend/domain";
import {
  addItemDraftValues,
  addItemRequestBody,
  createAddItemDraft,
  hasOptionalDetails,
  hasUnsavedDraft,
} from "@utils/addItemDraft";
import { validateItemForm } from "@utils/itemFormValidation";

const TODAY = "2026-06-17";
const preset: TendPreset = {
  name: "Call a friend",
  type: "want",
  rhythmDays: 14,
  lifeArea: "relationships",
};

function deferredSave() {
  let resolve: () => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  let calls = 0;
  const promise = new Promise<void>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });

  return {
    save: () => {
      calls += 1;
      return promise;
    },
    calls: () => calls,
    resolve: () => resolve(),
    reject: (error: Error) => reject(error),
  };
}

describe("add item draft", () => {
  it("keeps an unfinished entry after the form unsubscribes and a new one mounts", () => {
    const draft = createAddItemDraft();
    const unmount = draft.subscribe(() => undefined);
    draft.change({ name: "Water plants" });
    draft.change({ rhythmDays: 30 });
    unmount();

    expect(addItemDraftValues(draft.getState().changes, TODAY)).toEqual({
      name: "Water plants",
      type: "want",
      rhythmDays: 30,
      lifeArea: null,
      lastTendedDate: TODAY,
      sharedWithEmail: "",
    });
  });

  it("notifies the mounted form only while it is subscribed", () => {
    const draft = createAddItemDraft();
    let notified = 0;
    const unsubscribe = draft.subscribe(() => {
      notified += 1;
    });

    draft.change({ name: "W" });
    unsubscribe();
    draft.change({ name: "Wa" });

    expect(notified).toBe(1);
  });

  it("starts empty for each signed-in session", () => {
    createAddItemDraft().change({ name: "Private" });

    expect(createAddItemDraft().getState().changes).toEqual({});
  });

  it("moves an untouched last tended date forward but keeps a chosen one", () => {
    expect(addItemDraftValues({ name: "Walk" }, "2026-06-18").lastTendedDate).toBe("2026-06-18");
    expect(addItemDraftValues({ lastTendedDate: TODAY }, "2026-06-18").lastTendedDate).toBe(TODAY);
  });

  it("clears everything on discard", () => {
    const draft = createAddItemDraft();
    draft.toggleSuggestions();
    draft.applyPreset(preset);
    const { revision } = draft.getState();

    draft.discard();

    expect(draft.getState()).toEqual({
      changes: {},
      showSuggestions: false,
      revision: revision + 1,
      submitting: false,
      error: null,
    });
  });

  it("replaces earlier details when a suggestion is chosen", () => {
    const draft = createAddItemDraft();
    draft.change({ sharedWithEmail: "friend@example.com", lastTendedDate: "2026-06-01" });

    draft.applyPreset(preset);

    expect(draft.getState().changes).toEqual(preset);
    expect(draft.getState().presetName).toBe(preset.name);
  });
});

describe("add item draft submission", () => {
  it("sends one request when Save is pressed again before the first finishes", async () => {
    const draft = createAddItemDraft();
    const request = deferredSave();
    draft.change({ name: "Water plants" });

    const first = draft.submit(request.save);
    const second = await draft.submit(request.save);
    request.resolve();

    expect(second).toEqual({ status: "ignored" });
    expect(await first).toEqual({ status: "saved" });
    expect(request.calls()).toBe(1);
    expect(draft.getState().changes).toEqual({});
    expect(draft.getState().submitting).toBe(false);
  });

  it("refuses edits, suggestions, and discard while saving", async () => {
    const draft = createAddItemDraft();
    const request = deferredSave();
    draft.change({ name: "Water plants" });
    const saving = draft.submit(request.save);

    draft.change({ name: "Something else" });
    draft.applyPreset(preset);
    draft.discard();

    expect(draft.getState().changes).toEqual({ name: "Water plants" });
    expect(draft.getState().submitting).toBe(true);
    request.resolve();
    await saving;
  });

  it("keeps the draft and its error when saving fails, then allows a retry", async () => {
    const draft = createAddItemDraft();
    draft.change({ name: "Water plants" });
    const request = deferredSave();
    const saving = draft.submit(request.save);
    request.reject(new Error("Network request failed"));

    const result = await saving;

    expect(result).toEqual({ status: "failed", message: draft.getState().error ?? "" });
    expect(draft.getState().error).toBe(t("errors.item.create"));
    expect(draft.getState().changes).toEqual({ name: "Water plants" });
    expect(await draft.submit(async () => undefined)).toEqual({ status: "saved" });
    expect(draft.getState().error).toBeNull();
  });
});

describe("add item draft left open past midnight", () => {
  afterEach(() => {
    setSystemTime();
  });

  it("saves an untouched last tended date as the day Save is pressed", () => {
    setSystemTime(new Date(2026, 5, 17, 23, 59));
    const draft = createAddItemDraft();
    draft.change({ name: " Water plants " });

    setSystemTime(new Date(2026, 5, 18, 0, 1));
    const { changes } = draft.getState();

    expect(validateItemForm(addItemDraftValues(changes))).toBeNull();
    expect(addItemRequestBody(changes)).toEqual({
      name: "Water plants",
      type: "want",
      rhythmDays: 7,
      lifeArea: null,
      lastTendedAt: "2026-06-18T12:00:00.000Z",
      sharedWithEmail: null,
    });
  });

  it("keeps a date chosen before midnight", () => {
    setSystemTime(new Date(2026, 5, 17, 23, 59));
    const draft = createAddItemDraft();
    draft.change({ name: "Walk", lastTendedDate: "2026-06-17" });

    setSystemTime(new Date(2026, 5, 18, 0, 1));

    expect(addItemRequestBody(draft.getState().changes).lastTendedAt).toBe(
      "2026-06-17T12:00:00.000Z",
    );
  });
});

describe("hasUnsavedDraft", () => {
  it("is false for an untouched form or one returned to its defaults", () => {
    expect(hasUnsavedDraft({}, TODAY)).toBe(false);
    expect(hasUnsavedDraft({ name: "", rhythmDays: 7, lastTendedDate: TODAY }, TODAY)).toBe(false);
  });

  it("is true once any field differs", () => {
    expect(hasUnsavedDraft({ name: "W" }, TODAY)).toBe(true);
    expect(hasUnsavedDraft({ type: "must" }, TODAY)).toBe(true);
  });
});

describe("hasOptionalDetails", () => {
  it("reopens the folded options only when they hold something", () => {
    expect(hasOptionalDetails({ name: "Dinner", rhythmDays: 14 })).toBe(false);
    expect(hasOptionalDetails({ sharedWithEmail: "friend@example.com" })).toBe(true);
    expect(hasOptionalDetails({ lifeArea: "relationships" })).toBe(true);
  });
});
