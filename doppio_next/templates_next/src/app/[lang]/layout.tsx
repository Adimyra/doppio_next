/** Language segment: every page is exported twice — /en/... and
 *  /hi/... — and the I18nProvider (in app-providers) reads the
 *  language from the first url segment. */

import { DealFloatingWidget } from "@/components/shop/deal-floating-widget";

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ lang: "en" }, { lang: "hi" }];
}

export default function LangLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      {/* site-wide; the widget itself hides on /admin */}
      <DealFloatingWidget />
    </>
  );
}
