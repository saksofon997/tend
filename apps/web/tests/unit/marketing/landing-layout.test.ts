import { describe, expect, it } from "bun:test";
import { LandingPage } from "@/components/marketing/landing-page";
import { I18nProvider } from "@/lib/i18n/client";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const html = renderToStaticMarkup(createElement(I18nProvider, null, createElement(LandingPage)));
const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
const sections = main.split("<section").slice(1);

function headings(markup: string) {
  return [...markup.matchAll(/<h([1-6])[^>]*>(.*?)<\/h\1>/g)].map(([, level, text]) => ({
    level: Number(level),
    text,
  }));
}

describe("landing page section layout", () => {
  it("has one h1, then the sections in reading order", () => {
    const outline = headings(html).filter(({ level }) => level <= 2);

    expect(outline).toEqual([
      { level: 1, text: dictionaries.en["landing.title"] },
      { level: 2, text: dictionaries.en["landing.howItWorks"] },
      { level: 2, text: dictionaries.en["landing.features.title"] },
      { level: 2, text: dictionaries.en["landing.checkIn.title"] },
    ]);
  });

  it("opens each section with the heading that labels it, followed by three points", () => {
    for (const section of sections.slice(1)) {
      const labelledBy = section.match(/aria-labelledby="([^"]+)"/)?.[1];

      expect(section).toContain(`<h2 id="${labelledBy}"`);
      expect(headings(section).map(({ level }) => level)).toEqual([2, 3, 3, 3]);
    }
  });

  it("puts the hero and every section on the same column grid", () => {
    expect(sections).toHaveLength(4);
    for (const section of sections) {
      expect(section.slice(0, section.indexOf(">"))).toContain("md:grid-cols-12");
    }
  });

  it("sets supporting points in lists, with paper only behind the shared-care row", () => {
    const lists = sections.slice(1).map((section) => section.match(/<ul class="([^"]*)"/)?.[1]);

    expect(lists.map((classes) => classes?.includes("bg-card"))).toEqual([false, true, false]);
    expect(main).not.toContain("<article");
  });
});
