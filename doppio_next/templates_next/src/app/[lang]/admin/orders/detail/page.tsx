"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFrappePostCall } from "frappe-react-sdk";
import { toast } from "sonner";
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
  ShieldCheck,
  Truck,
  User,
  XCircle,
} from "lucide-react";

import { Link } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOrderDetail } from "@/lib/admin";
import { appAsset } from "@/lib/utils";

function errorText(err: unknown, fallback: string) {
  const messages = (err as { _server_messages?: string })?._server_messages;
  try {
    if (messages) {
      const first = JSON.parse(JSON.parse(messages)[0]);
      if (first.message) return first.message.replace(/<[^>]+>/g, "");
    }
  } catch {
    /* keep fallback */
  }
  return fallback;
}

function printUrl(doctype: string, name: string) {
  return `/api/method/frappe.utils.print_format.download_pdf?doctype=${encodeURIComponent(
    doctype
  )}&name=${encodeURIComponent(name)}&format=Standard`;
}

export default function AdminOrderDetailPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <AdminOrderDetailContent />
    </Suspense>
  );
}

function AdminOrderDetailContent() {
  const params = useSearchParams();
  const name = params.get("name");
  const { order, isLoading, mutate } = useAdminOrderDetail(name);
  const [busy, setBusy] = useState<string | null>(null);
  const { call: verifyPayment } = useFrappePostCall(
    "gitabook_next.website_api.verify_manual_payment"
  );
  const { call: createDeliveryNote } = useFrappePostCall(
    "gitabook_next.website_api.admin_create_delivery_note"
  );
  const { call: cancelOrder } = useFrappePostCall(
    "gitabook_next.website_api.admin_cancel_order"
  );
  const { call: createShipment } = useFrappePostCall(
    "gitabook_next.website_api.admin_create_shipment"
  );

  async function onCreateShipment(deliveryNote: string) {
    setBusy(`ship-${deliveryNote}`);
    try {
      await createShipment({ delivery_note: deliveryNote });
      toast.success("Shipment booked with Shiprocket");
      mutate();
    } catch (err) {
      toast.error(errorText(err, "Could not book the shipment"));
    } finally {
      setBusy(null);
    }
  }

  async function onVerifyPayment() {
    if (!order) return;
    setBusy("verify");
    try {
      await verifyPayment({ sales_order: order.name });
      toast.success("Payment verified");
      mutate();
    } catch (err) {
      toast.error(errorText(err, "Could not verify the payment"));
    } finally {
      setBusy(null);
    }
  }

  async function onCreateDeliveryNote() {
    if (!order) return;
    setBusy("dn");
    try {
      const res = await createDeliveryNote({ sales_order: order.name });
      const dn = (res?.message ?? res)?.delivery_note;
      toast.success(dn ? `Delivery Note ${dn} created` : "Delivery Note created");
      mutate();
    } catch (err) {
      toast.error(errorText(err, "Could not create the delivery note"));
    } finally {
      setBusy(null);
    }
  }

  async function onCancelOrder() {
    if (!order) return;
    if (!window.confirm(`Cancel order ${order.name}? This can't be undone.`)) {
      return;
    }
    setBusy("cancel");
    try {
      await cancelOrder({ name: order.name });
      toast.success("Order cancelled");
      mutate();
    } catch (err) {
      toast.error(errorText(err, "Could not cancel the order"));
    } finally {
      setBusy(null);
    }
  }

  if (!name) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        No order specified.
      </div>
    );
  }
  if (isLoading || !order) return <Skeleton className="h-96 rounded-xl" />;

  const paid = order.webstore_payment_status === "Paid";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/admin/orders">
          <ArrowLeft className="size-4" />
          Back to orders
        </Link>
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{order.name}</h1>
          <p className="mt-1 text-muted-foreground">
            {order.customer_name} · Placed on {order.transaction_date}
          </p>
        </div>
        <Badge variant="secondary" className="text-sm">
          {order.status}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardContent className="p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 font-semibold">
                <Package className="size-4 text-primary" />
                Items ({order.items.length})
              </h2>
              <div className="space-y-4">
                {order.items.map((it) => (
                  <div key={it.item_code} className="flex gap-3">
                    <div className="relative aspect-[3/4] w-14 shrink-0 overflow-hidden rounded bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={it.image || appAsset("category-default-1.jpg")}
                        alt={it.item_name}
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{it.item_name}</p>
                      <p className="text-xs text-muted-foreground">
                        Code: {it.item_code}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {it.qty} × {it.formatted_rate}
                      </p>
                    </div>
                    <p className="shrink-0 font-medium">
                      {it.formatted_amount}
                    </p>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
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
                <span>Total</span>
                <span className="text-primary">
                  {order.formatted_grand_total}
                </span>
              </div>
            </CardContent>
          </Card>

          {order.shipping_address ? (
            <Card>
              <CardContent className="p-5 sm:p-6">
                <h2 className="mb-3 flex items-center gap-2 font-semibold">
                  <MapPin className="size-4 text-primary" />
                  Delivery Address
                </h2>
                <p
                  className="text-sm text-muted-foreground [&_br]:content-['']"
                  dangerouslySetInnerHTML={{ __html: order.shipping_address }}
                />
              </CardContent>
            </Card>
          ) : null}

          {order.shipments.length ? (
            <Card>
              <CardContent className="p-5 sm:p-6">
                <h2 className="mb-3 flex items-center gap-2 font-semibold">
                  <Truck className="size-4 text-primary" />
                  Shipment Tracking
                </h2>
                <div className="space-y-3">
                  {order.shipments.map((s) => (
                    <div key={s.name} className="rounded-lg border p-3 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">
                          {s.carrier || s.service_provider || s.name}
                        </span>
                        <Badge variant="secondary">
                          {s.tracking_status || s.status}
                        </Badge>
                      </div>
                      {s.awb_number ? (
                        <p className="mt-1 text-muted-foreground">
                          AWB: {s.awb_number}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {order.delivery_notes.length ? (
            <Card>
              <CardContent className="p-5 sm:p-6">
                <h2 className="mb-3 flex items-center gap-2 font-semibold">
                  <PackageCheck className="size-4 text-primary" />
                  Delivery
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
                            {dn.posting_date}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{dn.status}</Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy !== null}
                          onClick={() => onCreateShipment(dn.name)}
                        >
                          <Truck className="size-3.5" />
                          {busy === `ship-${dn.name}` ? "Booking..." : "Book Shipment"}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="space-y-4 p-5">
              <div>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="size-3.5" />
                  Expected delivery
                </p>
                <p className="mt-0.5 font-medium">
                  {order.delivery_date || "—"}
                </p>
              </div>
              <Separator />
              <div>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <User className="size-3.5" />
                  Customer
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
                      Payment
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
                      {order.webstore_payment_status || "Pending"}
                    </p>
                    {order.webstore_payment_reference ? (
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Ref: {order.webstore_payment_reference}
                      </p>
                    ) : null}
                    {order.webstore_payment_proof ? (
                      <a
                        href={order.webstore_payment_proof}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1.5 inline-block text-xs text-primary underline"
                      >
                        View payment screenshot
                      </a>
                    ) : null}
                    {!paid && order.docstatus === 1 ? (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Use "Verify Payment" under Actions once you've
                        confirmed the payment.
                      </p>
                    ) : null}
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>

          {order.docstatus === 1 ? (
            <Card>
              <CardContent className="space-y-2 p-5">
                <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="size-4 text-primary" />
                  Actions
                </h2>
                {order.webstore_payment_method &&
                !order.webstore_payment_method.includes("Razorpay") &&
                !paid ? (
                  <Button
                    className="w-full"
                    disabled={busy !== null}
                    onClick={onVerifyPayment}
                  >
                    <CheckCircle2 className="size-4" />
                    {busy === "verify" ? "Verifying..." : "Verify Payment"}
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={busy !== null}
                  onClick={onCreateDeliveryNote}
                >
                  <PackageCheck className="size-4" />
                  {busy === "dn" ? "Creating..." : "Create Delivery Note"}
                </Button>
                <Button
                  variant="ghost"
                  className="w-full text-destructive hover:text-destructive"
                  disabled={busy !== null}
                  onClick={onCancelOrder}
                >
                  <XCircle className="size-4" />
                  {busy === "cancel" ? "Cancelling..." : "Cancel Order"}
                </Button>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardContent className="space-y-2 p-5">
              <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
                <FileText className="size-4 text-primary" />
                Documents
              </h2>
              <Button asChild variant="outline" className="w-full">
                <a
                  href={printUrl("Sales Order", order.name)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download className="size-4" />
                  Download Order (PDF)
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
                    Download Invoice (PDF)
                  </a>
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
