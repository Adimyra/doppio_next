"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Link, useI18n } from "@/lib/i18n";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { FadeIn } from "@/components/motion";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublishedNewsletter } from "@/lib/newsletters";

export default function NewsletterViewPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* useSearchParams needs a Suspense boundary in static export */}
        <Suspense fallback={<NewsletterSkeleton />}>
          <NewsletterContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

function NewsletterContent() {
  const { t, lang } = useI18n();
  const params = useSearchParams();
  const name = params.get("name");
  const { newsletter, failed } = usePublishedNewsletter(name);

  if (!name || failed) return <NotFound />;
  if (!newsletter) return <NewsletterSkeleton />;

  return (
    <section className="mx-auto w-full max-w-3xl px-6 py-10">
      <FadeIn>
        <Link
          href="/newsletters"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline"
        >
          <ArrowLeft className="size-4" />
          {t("nlview.back")}
        </Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight break-words">
          {newsletter.subject}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {new Date(newsletter.date).toLocaleDateString(
            lang === "hi" ? "hi-IN" : "en-IN",
            { dateStyle: "long" }
          )}
        </p>
        <Separator className="my-6" />
        <div
          className="prose dark:prose-invert max-w-none min-w-0 [&_*]:!bg-transparent"
          // trusted content: written by site managers
          dangerouslySetInnerHTML={{ __html: newsletter.message }}
        />
      </FadeIn>
    </section>
  );
}

function NewsletterSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="mt-5 h-9 w-3/4" />
      <Skeleton className="mt-3 h-4 w-40" />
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
      <p className="text-lg font-medium">{t("nlview.notfound")}</p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/newsletters">
          {t("nlview.back")}
          <ArrowRight className="size-4" />
        </Link>
      </Button>
    </div>
  );
}
