import { describe, expect, it } from "bun:test";
import { LandingPage } from "@/components/marketing/landing-page";
import { appUrl } from "@/lib/canonical-host";
import { I18nProvider } from "@/lib/i18n/client";
import { renderToStaticMarkup } from "react-dom/server";

const markup = renderToStaticMarkup(
  <I18nProvider>
    <LandingPage />
  </I18nProvider>,
);

function linksTo(path: string) {
  return markup.split(`href="${appUrl(path)}"`).length - 1;
}

describe("landing page account actions", () => {
  it("offers sign in only once, in the header", () => {
    expect(linksTo("/login")).toBe(1);
    expect(markup.split("</header>")[0]).toContain(`href="${appUrl("/login")}"`);
  });

  it("offers registration in the hero and again only in the closing invitation", () => {
    const [hero, closing] = markup.split('aria-labelledby="landing-closing-title"');

    expect(linksTo("/register")).toBe(2);
    expect(hero.split("</header>")[1]).toContain(`href="${appUrl("/register")}"`);
    expect(closing).toContain(`href="${appUrl("/register")}"`);
  });
});
