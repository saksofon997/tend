"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type SignOutStatus = "idle" | "pending" | "failed";

export async function requestSignOut(
  setStatus: (status: SignOutStatus) => void,
  onSuccess: () => void,
) {
  setStatus("pending");
  const response = await fetch("/api/v1/auth/logout", { method: "POST" }).catch(() => null);
  if (!response?.ok) {
    setStatus("failed");
    return;
  }

  onSuccess();
}

export function useSignOut() {
  const router = useRouter();
  const [status, setStatus] = useState<SignOutStatus>("idle");

  function signOut() {
    return requestSignOut(setStatus, () => {
      router.push("/login");
      router.refresh();
    });
  }

  return { signOut, signingOut: status === "pending", signOutFailed: status === "failed" };
}
