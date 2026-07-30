"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Link, useI18n } from "@/lib/i18n";
import { ArrowRight } from "lucide-react";

import { FadeIn } from "@/components/motion";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBrandedPage } from "@/lib/pages";

/** Renders a Frappe "Web Page" marked GBS Branded Page — reached via
 *  the before_request redirect in website_api.py (spa_redirects ->
 *  _webshop_route_target), which sends the page's own Frappe route
 *  (e.g. /privacy-policy) here as /gbs/pages?name=<route>. */
export default function BrandedWebPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* useSearchParams needs a Suspense boundary in static export */}
        <Suspense fallback={<PageSkeleton />}>
          <PageContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

function PageContent() {
  const { t } = useI18n();
  const params = useSearchParams();
  const name = params.get("name");
  const { page, failed } = useBrandedPage(name);

  if (!name || failed) return <NotFound />;
  if (!page) return <PageSkeleton />;

  return (
    <article className="mx-auto w-full max-w-3xl px-6 py-10">
      <FadeIn>
        <h1 className="text-3xl font-bold tracking-tight break-words">
          {page.title}
        </h1>
        <div
          className="prose dark:prose-invert mt-6 max-w-none min-w-0 [&_*]:!bg-transparent"
          // trusted content: written by site managers
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      </FadeIn>
    </article>
  );
}

function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <Skeleton className="h-9 w-2/3" />
      <div className="mt-8 space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <p className="text-lg font-medium">{t("page.notfound")}</p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/">
          {t("nav.home")}
          <ArrowRight className="size-4" />
        </Link>
      </Button>
    </div>
  );
}
