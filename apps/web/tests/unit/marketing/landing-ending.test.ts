import { describe, expect, it } from "bun:test";
import { SiteFooter } from "@/components/layout/site-footer";
import { LandingPage } from "@/components/marketing/landing-page";
import { I18nProvider } from "@/lib/i18n/client";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

function render(component: Parameters<typeof createElement>[0], props = {}) {
  return renderToStaticMarkup(createElement(I18nProvider, null, createElement(component, props)));
}

describe("landing page ending", () => {
  it("closes with a registration link after the check-in section", () => {
    const main = render(LandingPage).split("<main")[1].split("</main>")[0];
    const closing = main.slice(main.indexOf('aria-labelledby="landing-closing-title"'));

    expect(main.indexOf("landing-closing-title")).toBeGreaterThan(
      main.indexOf("landing-check-in-title"),
    );
    expect(closing).toContain('href="/register"');
  });

  it("keeps only legal and beta links in the landing footer", () => {
    const footer = render(SiteFooter, { variant: "landing" });

    expect(footer).toContain('href="/privacy"');
    expect(footer).toContain('href="/terms"');
    expect(footer).toContain("App in beta");
    expect(footer).not.toContain("API ");
  });

  it("keeps version details in the default footer", () => {
    expect(render(SiteFooter)).toContain("API ");
  });
});
