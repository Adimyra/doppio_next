"use client";

import { Suspense } from "react";
import { Link, useI18n } from "@/lib/i18n";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MapPin,
  Package,
  PackageCheck,
  Receipt,
  Truck,
  User,
} from "lucide-react";

import { FadeIn } from "@/components/motion";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequireAuth } from "@/lib/use-require-auth";
import { useOrderDetail } from "@/lib/shop";
import { appAsset } from "@/lib/utils";

/** GET link to Frappe's standard PDF renderer — same origin as /api in
 *  both dev (proxied) and prod (Frappe serves the SPA itself). */
function printUrl(doctype: string, name: string) {
  return `/api/method/frappe.utils.print_format.download_pdf?doctype=${encodeURIComponent(
    doctype
  )}&name=${encodeURIComponent(name)}&format=Standard`;
}

export default function OrderPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* useSearchParams needs a Suspense boundary in static export */}
        <Suspense fallback={<OrderSkeleton />}>
          <OrderContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

function OrderContent() {
  const { t } = useI18n();
  const { currentUser, isLoading: authLoading } = useRequireAuth();
  const params = useSearchParams();
  const name = params.get("name");
  const order = useOrderDetail(currentUser ? name : null);

  if (authLoading || !currentUser) return <OrderSkeleton />;
  if (!name) return <NotFound />;
  if (!order) return <OrderSkeleton />;

  const paid = order.webstore_payment_status === "Paid";

  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-10">
      <FadeIn>
        <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
          <Link href="/my-account">
            <ArrowLeft className="size-4" />
            {t("order.back")}
          </Link>
        </Button>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {order.name}
            </h1>
            <p className="mt-1 text-muted-foreground">
              {t("order.placedon").replace("{0}", order.transaction_date)}
            </p>
          </div>
          <Badge variant="secondary" className="text-sm">
            {order.status}
          </Badge>
        </div>
      </FadeIn>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* Items */}
          <Card>
            <CardContent className="p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 font-semibold">
                <Package className="size-4 text-primary" />
                {t("order.items")} ({order.items.length})
              </h2>
              <div className="space-y-4">
                {order.items.map((item) => (
                  <div key={item.item_code} className="flex gap-3">
                    <div className="relative aspect-[3/4] w-14 shrink-0 overflow-hidden rounded bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image || appAsset("category-default-1.jpg")}
                        alt={item.item_name}
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{item.item_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {t("product.code")}: {item.item_code}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {item.qty} × {item.formatted_rate}
                      </p>
                    </div>
                    <p className="shrink-0 font-medium">
                      {item.formatted_amount}
                    </p>
                  </div>
                ))}
              </div>

              <Separator className="my-4" />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {t("cart.subtotal")}
                  </span>
                  <span className="font-medium">
                    {order.formatted_net_total}
                  </span>
                </div>
                {order.taxes.map((tax, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-muted-foreground">
                      {tax.description}
                    </span>
                    <span className="font-medium">{tax.formatted}</span>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <div className="flex justify-between text-base font-bold">
                <span>{t("cart.total")}</span>
                <span className="text-primary dark:text-[var(--brand-light)]">
                  {order.formatted_grand_total}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Delivery address */}
          {order.shipping_address ? (
            <Card>
              <CardContent className="p-5 sm:p-6">
                <h2 className="mb-3 flex items-center gap-2 font-semibold">
                  <MapPin className="size-4 text-primary" />
                  {t("order.address")}
                </h2>
                <p
                  className="text-sm text-muted-foreground [&_br]:content-['']"
                  dangerouslySetInnerHTML={{ __html: order.shipping_address }}
                />
              </CardContent>
            </Card>
          ) : null}

          {/* Shipment tracking */}
          {order.shipments.length ? (
            <Card>
              <CardContent className="p-5 sm:p-6">
                <h2 className="mb-3 flex items-center gap-2 font-semibold">
                  <Truck className="size-4 text-primary" />
                  {t("order.tracking")}
                </h2>
                <div className="space-y-4">
                  {order.shipments.map((shipment) => (
                    <div
                      key={shipment.name}
                      className="rounded-lg border p-3 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">
                          {shipment.carrier || shipment.service_provider || shipment.name}
                        </span>
                        <Badge variant="secondary">
                          {shipment.tracking_status || shipment.status}
                        </Badge>
                      </div>
                      {shipment.awb_number ? (
                        <p className="mt-1 text-muted-foreground">
                          AWB: {shipment.awb_number}
                        </p>
                      ) : null}
                      {shipment.tracking_url ? (
                        <a
                          href={shipment.tracking_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-block text-primary underline"
                        >
                          {t("order.track")}
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* Delivery notes */}
          {order.delivery_notes.length ? (
            <Card>
              <CardContent className="p-5 sm:p-6">
                <h2 className="mb-3 flex items-center gap-2 font-semibold">
                  <PackageCheck className="size-4 text-primary" />
                  {t("order.delivery")}
                </h2>
                <div className="space-y-2">
                  {order.delivery_notes.map((dn) => (
                    <div
                      key={dn.name}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                    >
                      <div>
                        <p className="font-medium">{dn.name}</p>
                        {dn.posting_date ? (
                          <p className="text-xs text-muted-foreground">
                            {t("order.delivered").replace(
                              "{0}",
                              dn.posting_date
                            )}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{dn.status}</Badge>
                        <Button asChild variant="ghost" size="sm">
                          <a
                            href={printUrl("Delivery Note", dn.name)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Download className="size-3.5" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* Summary sidebar */}
        <div className="space-y-6">
          <Card>
            <CardContent className="space-y-4 p-5">
              <div>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="size-3.5" />
                  {t("order.expected")}
                </p>
                <p className="mt-0.5 font-medium">
                  {order.delivery_date || "—"}
                </p>
              </div>
              <Separator />
              <div>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <User className="size-3.5" />
                  {t("order.customer")}
                </p>
                <p className="mt-0.5 font-medium">{order.customer_name}</p>
                {order.contact_email ? (
                  <p className="text-sm text-muted-foreground">
                    {order.contact_email}
                  </p>
                ) : null}
                {order.contact_mobile ? (
                  <p className="text-sm text-muted-foreground">
                    {order.contact_mobile}
                  </p>
                ) : null}
              </div>
              {order.webstore_payment_method ? (
                <>
                  <Separator />
                  <div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Banknote className="size-3.5" />
                      {t("order.payment")}
                    </p>
                    <p className="mt-0.5 font-medium">
                      {order.webstore_payment_method}
                    </p>
                    <p
                      className={
                        "mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium " +
                        (paid
                          ? "bg-green-600/10 text-green-700 dark:text-green-400"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400")
                      }
                    >
                      {paid ? (
                        <CheckCircle2 className="size-3" />
                      ) : (
                        <Clock className="size-3" />
                      )}
                      {order.webstore_payment_status || t("order.pending")}
                    </p>
                    {order.webstore_payment_reference ? (
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        {t("order.ref")} {order.webstore_payment_reference}
                      </p>
                    ) : null}
                    {order.webstore_payment_proof ? (
                      <a
                        href={order.webstore_payment_proof}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1.5 inline-block text-xs text-primary underline"
                      >
                        {t("order.viewproof")}
                      </a>
                    ) : null}
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 p-5">
              <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
                <FileText className="size-4 text-primary" />
                {t("order.documents")}
              </h2>
              <Button asChild variant="outline" className="w-full">
                <a
                  href={printUrl("Sales Order", order.name)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download className="size-4" />
                  {t("order.downloadorder")}
                </a>
              </Button>
              {order.sales_invoice ? (
                <Button asChild className="w-full">
                  <a
                    href={printUrl("Sales Invoice", order.sales_invoice)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Receipt className="size-4" />
                    {t("order.downloadinvoice")}
                  </a>
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {t("order.invoicenote")}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

function OrderSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <Skeleton className="h-8 w-64" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <p className="text-lg font-medium">{t("order.notfound")}</p>
      <p className="mt-2 text-muted-foreground">{t("order.notfoundtext")}</p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/my-account">
          <ArrowLeft className="size-4" />
          {t("order.back")}
        </Link>
      </Button>
    </div>
  );
}
