"use client";

import { useFrappeAuth } from "frappe-react-sdk";
import { LogIn } from "lucide-react";

import { FadeIn } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Link, useI18n } from "@/lib/i18n";
import { useWebsiteSettings } from "@/lib/website-settings";

/** Webshop Settings -> Login Required to View Products: gates shop
 *  and product pages behind a login wall for guests, same idea as the
 *  existing checkout login wall. Renders children straight through
 *  once the setting is off, or once someone's logged in. */
export function LoginRequiredGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const ws = useWebsiteSettings();
  const { currentUser, isLoading } = useFrappeAuth();
  const { t } = useI18n();

  if (isLoading || !ws) return null;
  if (!ws.login_required_to_view_products || currentUser) {
    return <>{children}</>;
  }

  const back =
    typeof window !== "undefined"
      ? window.location.pathname + window.location.search
      : "/gbs/shop";

  return (
    <section className="mx-auto flex min-h-[50vh] w-full max-w-sm flex-col items-center justify-center px-6 py-16 text-center">
      <FadeIn>
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10">
          <LogIn className="size-6 text-primary" />
        </span>
        <h1 className="mt-5 text-xl font-bold tracking-tight">
          {t("products.loginrequired.title")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("products.loginrequired.text")}
        </p>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href={`/login?redirect-to=${encodeURIComponent(back)}`}>
            {t("nav.login")}
          </Link>
        </Button>
      </FadeIn>
    </section>
  );
}
