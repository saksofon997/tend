import { describe, expect, it } from "bun:test";
import { LandingPage } from "@/components/marketing/landing-page";
import { I18nProvider } from "@/lib/i18n/client";
import { en } from "@/lib/i18n/dictionaries";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

describe("landing page shared care spread", () => {
  it("reads heading, photograph, then one shared ritual story", () => {
    const markup = renderToStaticMarkup(
      createElement(I18nProvider, null, createElement(LandingPage)),
    );
    const positions = [
      en["landing.features.title"],
      `alt="${en["landing.features.imageAlt"]}"`,
      en["landing.features.story.title"],
      "Either one can mark it tended.",
    ].map((fragment) => markup.indexOf(fragment));

    expect(positions).not.toContain(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });
});
