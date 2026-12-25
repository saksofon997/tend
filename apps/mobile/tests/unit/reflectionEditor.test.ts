import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const source = readFileSync(
  join(import.meta.dir, "../../src/screens/reflections-screen.tsx"),
  "utf8",
);

describe("reflection editor while the keyboard is open", () => {
  it("does not change days when the note is swiped", () => {
    expect(source).toContain("scrollEnabled={!writing}");
  });

  it("drops the screen header and keeps the save state on the open page", () => {
    expect(source).toContain("{writing ? null : (");
    expect(source).toContain("saveStatus={writing && item === selectedDate ? saveStatus : null}");
  });

  it("keeps the page above the keyboard", () => {
    expect(source).toContain("paddingBottom: keyboard.inset + spacing.sm");
  });

  it("keeps focus in the note by never resizing the pager", () => {
    expect(source).toContain("style={styles.screen}");
    expect(source).toContain("headerLayer: {");
  });
});
