"use client";

import { flushReflectionEdits } from "@/lib/reflections/autosave";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function useSignOut() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await flushReflectionEdits();
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return { signOut, signingOut };
}
