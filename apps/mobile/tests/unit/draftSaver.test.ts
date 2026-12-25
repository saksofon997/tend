import { describe, expect, it } from "bun:test";
import { createDraftSaver } from "../../src/utils/draftSaver";

function setup(delayMs: number) {
  const saved: string[] = [];
  const saver = createDraftSaver((date, body) => saved.push(`${date}:${body}`), delayMs);
  return { saved, saver };
}

describe("createDraftSaver", () => {
  it("saves only the latest text once typing pauses", async () => {
    const { saved, saver } = setup(5);
    saver.schedule("2026-12-25", "a");
    saver.schedule("2026-12-25", "ab");
    await Bun.sleep(20);
    expect(saved).toEqual(["2026-12-25:ab"]);
  });

  it("does not lose drafts when the screen closes before the pause ends", () => {
    const { saved, saver } = setup(60_000);
    saver.schedule("2026-12-24", "yesterday");
    saver.schedule("2026-12-25", "today");
    saver.flush();
    saver.flush();
    expect(saved).toEqual(["2026-12-24:yesterday", "2026-12-25:today"]);
  });
});
