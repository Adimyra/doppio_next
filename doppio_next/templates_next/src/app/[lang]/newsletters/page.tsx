"use client";

import { Link, useI18n } from "@/lib/i18n";
import { ArrowRight, Mail } from "lucide-react";

import { FadeIn } from "@/components/motion";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublishedNewsletters } from "@/lib/newsletters";

export default function NewslettersPage() {
  const { t, lang } = useI18n();
  const { newsletters, isLoading } = usePublishedNewsletters();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto w-full max-w-3xl px-6 py-10">
          <FadeIn>
            <h1 className="text-3xl font-bold tracking-tight">
              {t("nlarchive.title")}
            </h1>
            <p className="mt-2 text-muted-foreground">{t("nlarchive.sub")}</p>

            <div className="mt-8 space-y-4">
              {isLoading && !newsletters.length ? (
                <>
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <Skeleton className="h-24 w-full rounded-xl" />
                </>
              ) : newsletters.length ? (
                newsletters.map((n) => (
                  <Link
                    key={n.name}
                    href={`/newsletter?name=${encodeURIComponent(n.name)}`}
                    className="block"
                  >
                    <Card className="transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                      <CardContent className="flex items-center gap-4 p-5">
                        <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary sm:flex">
                          <Mail className="size-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 font-semibold">
                            {n.subject}
                          </span>
                          <span className="mt-1 block text-sm text-muted-foreground">
                            {new Date(n.date).toLocaleDateString(
                              lang === "hi" ? "hi-IN" : "en-IN",
                              { dateStyle: "long" }
                            )}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary">
                          {t("nlarchive.read")}
                          <ArrowRight className="size-4" />
                        </span>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              ) : (
                <Card>
                  <CardContent className="p-10 text-center text-muted-foreground">
                    {t("nlarchive.empty")}
                  </CardContent>
                </Card>
              )}
            </div>
          </FadeIn>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
