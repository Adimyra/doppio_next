"use client";

import { Suspense, useEffect } from "react";
import { FrappeProvider } from "frappe-react-sdk";
import { ensureCsrfToken } from "@/lib/csrf";
import { CartProvider } from "@/lib/cart";
import { I18nProvider } from "@/lib/i18n";
import { MobileNumberPrompt } from "@/components/mobile-prompt";
import { RouteSeo } from "@/components/seo";
import { ThemeProvider } from "@/components/theme-provider";
import { useWebsiteSettings } from "@/lib/website-settings";

/** Applies Website Settings favicon (falls back to app_logo) at runtime.
 *  Page titles are owned by RouteSeo, not set here. */
function DynamicFavicon() {
  const ws = useWebsiteSettings();

  useEffect(() => {
    const icon = ws?.favicon || ws?.app_logo;
    if (!icon) return;
    // Never remove the React-owned favicon link (React crashes with
    // removeChild-of-null when its node disappears) — append our own
    // tagged link instead; the last matching <link rel=icon> wins.
    let link = document.querySelector<HTMLLinkElement>(
      "link[data-dynamic-favicon]"
    );
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      link.setAttribute("data-dynamic-favicon", "");
      document.head.appendChild(link);
    }
    link.href = icon;
  }, [ws]);

  return null;
}

/**
 * Wires frappe-react-sdk to the Frappe backend.
 * - url "" → same origin (dev proxy / production nginx)
 * - socketPort 9001 → Frappe realtime (dev)
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  // No-op when Frappe injected the token (static mode);
  // fetches it when Next serves the HTML (standalone mode).
  useEffect(() => {
    void ensureCsrfToken();
  }, []);

  return (
    <FrappeProvider
      url=""
      // The storefront uses no realtime features — leaving the socket on
      // made every production visitor's browser retry a closed :9001
      // port forever (wasted requests, console noise, battery).
      enableSocket={false}
      siteName={
        typeof window !== "undefined" ? window.location.hostname : undefined
      }
    >
      <DynamicFavicon />
      {/* useSearchParams inside needs a Suspense boundary in static export */}
      <Suspense fallback={null}>
        <RouteSeo />
      </Suspense>
      <I18nProvider>
        <ThemeProvider>
          <CartProvider>
            <MobileNumberPrompt />
            {children}
          </CartProvider>
        </ThemeProvider>
      </I18nProvider>
    </FrappeProvider>
  );
}
