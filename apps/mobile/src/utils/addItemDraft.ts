import { dateInputToIso, todayDateInputValue } from "@/constants";
import { t } from "@i18n";
import type { TendPreset } from "@tend/domain";
import type { ItemFormValues } from "@utils/itemFormValidation";
import { getErrorMessage } from "@utils/networkError";

export interface AddItemDraftState {
  changes: Partial<ItemFormValues>;
  presetName?: string;
  showSuggestions: boolean;
  /** Changes when the form must drop its own state, such as field errors. */
  revision: number;
  submitting: boolean;
  error: string | null;
}

export type AddItemSubmitResult =
  | { status: "saved" }
  | { status: "failed"; message: string }
  | { status: "ignored" };

export type AddItemDraft = ReturnType<typeof createAddItemDraft>;

function defaultValues(today: string): ItemFormValues {
  return {
    name: "",
    type: "want",
    rhythmDays: 7,
    lifeArea: null,
    lastTendedDate: today,
    sharedWithEmail: "",
  };
}

// Only changes are stored, so an untouched date still means today when a draft outlives midnight.
export function addItemDraftValues(
  changes: Partial<ItemFormValues>,
  today = todayDateInputValue(),
): ItemFormValues {
  return { ...defaultValues(today), ...changes };
}

export function addItemRequestBody(changes: Partial<ItemFormValues>) {
  const { name, type, rhythmDays, lifeArea, lastTendedDate, sharedWithEmail } =
    addItemDraftValues(changes);

  return {
    name: name.trim(),
    type,
    rhythmDays,
    lifeArea,
    lastTendedAt: dateInputToIso(lastTendedDate),
    sharedWithEmail: sharedWithEmail.trim() || null,
  };
}

export function hasUnsavedDraft(
  changes: Partial<ItemFormValues>,
  today = todayDateInputValue(),
): boolean {
  const defaults = defaultValues(today);
  const values = addItemDraftValues(changes, today);
  return (Object.keys(defaults) as Array<keyof ItemFormValues>).some(
    (key) => values[key] !== defaults[key],
  );
}

export function hasOptionalDetails({
  lifeArea,
  lastTendedDate,
  sharedWithEmail,
}: Partial<ItemFormValues>): boolean {
  return Boolean(lifeArea || lastTendedDate || sharedWithEmail);
}

/** Holds the Add form outside its screen, so it survives tab switches but not sign-out. */
export function createAddItemDraft() {
  const listeners = new Set<() => void>();
  let state: AddItemDraftState = emptyState(0);

  function emptyState(revision: number): AddItemDraftState {
    return { changes: {}, showSuggestions: false, revision, submitting: false, error: null };
  }

  function update(next: AddItemDraftState) {
    state = next;
    for (const listener of listeners) {
      listener();
    }
  }

  return {
    getState: () => state,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    // Edits made while saving would be lost when the save clears the draft, so they are refused.
    change(patch: Partial<ItemFormValues>) {
      if (!state.submitting) {
        update({ ...state, changes: { ...state.changes, ...patch } });
      }
    },

    applyPreset({ name, type, rhythmDays, lifeArea }: TendPreset) {
      if (!state.submitting) {
        update({
          ...state,
          changes: { name, type, rhythmDays, lifeArea },
          presetName: name,
          revision: state.revision + 1,
          error: null,
        });
      }
    },

    toggleSuggestions() {
      update({ ...state, showSuggestions: !state.showSuggestions });
    },

    discard() {
      if (!state.submitting) {
        update(emptyState(state.revision + 1));
      }
    },

    async submit(save: () => Promise<unknown>): Promise<AddItemSubmitResult> {
      if (state.submitting) {
        return { status: "ignored" };
      }

      update({ ...state, submitting: true, error: null });

      try {
        await save();
      } catch (saveError) {
        const message = getErrorMessage(saveError, t("errors.item.create"));
        update({ ...state, submitting: false, error: message });
        return { status: "failed", message };
      }

      update(emptyState(state.revision + 1));
      return { status: "saved" };
    },
  };
}
