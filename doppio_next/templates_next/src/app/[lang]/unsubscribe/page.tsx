"use client";

import { Suspense, useEffect, useState } from "react";
import { useFrappeGetCall, useFrappePostCall } from "frappe-react-sdk";
import { Link, useI18n } from "@/lib/i18n";
import { ArrowRight, CheckCircle2, Loader2, MailX } from "lucide-react";
import { toast } from "sonner";

import { FadeIn } from "@/components/motion";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";

export default function UnsubscribePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={null}>
          <UnsubscribeContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

function UnsubscribeContent() {
  const { t } = useI18n();
  // the raw signed query string from the email link, forwarded verbatim
  const [params, setParams] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setParams(window.location.search.replace(/^\?/, ""));
  }, []);

  const { data, error, isLoading } = useFrappeGetCall<{
    message: { email: string; groups: string[] };
  }>(
    "gitabook_next.website_api.newsletter_unsubscribe_info",
    { params: params ?? "" },
    params ? `unsubscribe-info-${params.slice(-24)}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  const { call: unsubscribe } = useFrappePostCall(
    "gitabook_next.website_api.newsletter_unsubscribe"
  );

  const info = data?.message;

  // start with every list selected — most people want out of all
  useEffect(() => {
    if (info?.groups) setSelected(info.groups);
  }, [info?.groups]);

  async function onUnsubscribe() {
    if (!params || !selected.length) return;
    setWorking(true);
    try {
      await unsubscribe({ params, groups: JSON.stringify(selected) });
      setDone(true);
    } catch {
      toast.error(t("newsletter.fail"));
    } finally {
      setWorking(false);
    }
  }

  const invalid = (params !== null && !params.includes("_signature")) || !!error;

  return (
    <section className="mx-auto w-full max-w-md px-6 py-16">
      <FadeIn>
        <Card>
          <CardContent className="p-8 text-center">
            {params === null || (isLoading && !invalid) ? (
              <div className="space-y-3">
                <Skeleton className="mx-auto size-12 rounded-full" />
                <Skeleton className="mx-auto h-6 w-48" />
                <Skeleton className="mx-auto h-4 w-64" />
              </div>
            ) : invalid ? (
              <>
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <MailX className="size-6" />
                </span>
                <h1 className="mt-4 text-xl font-bold">
                  {t("unsub.invalid")}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t("unsub.invalidtext")}
                </p>
                <Button asChild className="mt-6">
                  <Link href="/">
                    {t("product.keepbrowsing")}
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </>
            ) : done ? (
              <>
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-green-600/10 text-green-600">
                  <CheckCircle2 className="size-6" />
                </span>
                <h1 className="mt-4 text-xl font-bold">{t("unsub.done")}</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t("unsub.donetext").replace("{0}", info?.email ?? "")}
                </p>
                <Button asChild className="mt-6">
                  <Link href="/">
                    {t("product.keepbrowsing")}
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MailX className="size-6" />
                </span>
                <h1 className="mt-4 text-xl font-bold">{t("unsub.title")}</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t("unsub.text").replace("{0}", info?.email ?? "")}
                </p>
                {info?.groups.length ? (
                  <div className="mt-5 space-y-2 text-left">
                    {info.groups.map((group) => (
                      <label
                        key={group}
                        className="flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium"
                      >
                        <Checkbox
                          checked={selected.includes(group)}
                          onCheckedChange={(v) =>
                            setSelected((prev) =>
                              v === true
                                ? [...prev, group]
                                : prev.filter((g) => g !== group)
                            )
                          }
                        />
                        {group}
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="mt-5 text-sm text-muted-foreground">
                    {t("unsub.nogroups")}
                  </p>
                )}
                {info?.groups.length ? (
                  <Button
                    variant="destructive"
                    className="mt-6 w-full"
                    disabled={working || !selected.length}
                    onClick={onUnsubscribe}
                  >
                    {working ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        {t("unsub.working")}
                      </>
                    ) : (
                      t("unsub.button")
                    )}
                  </Button>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>
      </FadeIn>
    </section>
  );
}
