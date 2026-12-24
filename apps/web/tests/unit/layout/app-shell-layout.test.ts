import { describe, expect, it } from "bun:test";
import {
  APP_SHELL_HEADER_CLASS,
  APP_SHELL_HEADER_COLLAPSED_CLASS,
  APP_SHELL_HEADER_ROW_CLASS,
  APP_SHELL_NAV_CLASS,
  APP_SHELL_USER_MENU_SLOT_CLASS,
  NAV_ITEMS,
} from "@/components/layout/app-shell";
import { BOTTOM_NAV_ITEMS } from "@/components/layout/bottom-nav";

describe("AppShell responsive header layout", () => {
  it("leaves navigation to the bottom bar on phones", () => {
    expect(APP_SHELL_NAV_CLASS.split(" ")).toEqual(expect.arrayContaining(["hidden", "md:flex"]));
    expect(APP_SHELL_USER_MENU_SLOT_CLASS.split(" ")).toEqual(
      expect.arrayContaining(["hidden", "md:flex", "shrink-0"]),
    );
    expect(APP_SHELL_HEADER_ROW_CLASS).not.toContain("flex-wrap");
  });

  it("slides the compact header off-screen while scrolling down", () => {
    expect(APP_SHELL_HEADER_CLASS).toContain("sticky top-0");
    expect(APP_SHELL_HEADER_CLASS).toContain("md:translate-y-0");
    expect(APP_SHELL_HEADER_CLASS).toContain("transition-transform");
    expect(APP_SHELL_HEADER_COLLAPSED_CLASS).toContain("-translate-y-full");
    expect(APP_SHELL_HEADER_COLLAPSED_CLASS).toContain("pointer-events-none");
  });

  it("offers every section in the desktop header", () => {
    expect(NAV_ITEMS.map((item) => item.href)).toEqual([
      "/",
      "/check-in",
      "/reflections",
      "/history",
      "/settings/availability",
    ]);
  });

  it("mirrors the app's tab bar on phones", () => {
    expect(BOTTOM_NAV_ITEMS.map((item) => item.href)).toEqual([
      "/",
      "/reflections",
      "/items/new",
      "/check-in",
      "/settings",
    ]);
  });
});
