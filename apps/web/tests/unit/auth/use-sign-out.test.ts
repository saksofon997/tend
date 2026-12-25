import { expect, it, spyOn } from "bun:test";
import { requestSignOut } from "@/lib/auth/use-sign-out";

it("allows retry after a server error and a network rejection before navigating on success", async () => {
  const logout = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(new Response(null, { status: 500 }))
    .mockRejectedValueOnce(new TypeError("Failed to fetch"))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  const events: string[] = [];
  const signOut = () =>
    requestSignOut(
      (status) => events.push(status),
      () => events.push("navigate"),
    );

  try {
    const firstAttempt = signOut();
    expect(events).toEqual(["pending"]);
    await firstAttempt;
    expect(events).toEqual(["pending", "failed"]);

    events.length = 0;
    await signOut();
    expect(events).toEqual(["pending", "failed"]);

    events.length = 0;
    await signOut();
    expect(events).toEqual(["pending", "navigate"]);
    expect(logout).toHaveBeenCalledTimes(3);
    expect(logout).toHaveBeenCalledWith("/api/v1/auth/logout", { method: "POST" });
  } finally {
    logout.mockRestore();
  }
});
