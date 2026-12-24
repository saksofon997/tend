/**
 * The sharing part of an item edit, left out when the email is unchanged.
 * A collaborator's form shows the owner's email, so resending it would name the owner as the friend.
 */
export function sharedWithEmailUpdate(
  initialEmail: string | null | undefined,
  nextEmail: string,
): { sharedWithEmail?: string | null } {
  const next = nextEmail.trim();
  if (next.toLowerCase() === (initialEmail ?? "").trim().toLowerCase()) {
    return {};
  }

  return { sharedWithEmail: next || null };
}
