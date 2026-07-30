"use client";

import { Link } from "@/lib/i18n";
import { useEffect, useState } from "react";
import {
  useFrappeAuth,
  useFrappeFileUpload,
  useFrappeGetCall,
  useFrappePostCall,
} from "frappe-react-sdk";
import {
  ArrowRight,
  Banknote,
  MapPin,
  Maximize2,
  Minimize2,
  Plus,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  LogIn,
  PackageCheck,
  QrCode,
  ShieldCheck,
  Truck,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { FadeIn } from "@/components/motion";
import { ProductImage } from "@/components/shop/product-card";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { formatINR, useCart } from "@/lib/cart";
import {
  useCheckoutInfo,
  useMyAddresses,
  type SavedAddress,
  type ShopPaymentMethod,
} from "@/lib/shop";
import { useI18n } from "@/lib/i18n";
import { INDIAN_STATES } from "@/lib/india-states";
import { useSessionUser } from "@/lib/website-settings";
import { cn } from "@/lib/utils";

const METHOD_ICONS: Record<ShopPaymentMethod["payment_type"], typeof QrCode> =
  {
    UPI: QrCode,
    Razorpay: CreditCard,
    "Cash on Delivery": Banknote,
    Card: CreditCard,
    "Bank Transfer": Landmark,
    Other: Wallet,
  };

interface RazorpayCheckout {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
}

interface OrderResult {
  order: string;
  net_total: number;
  shipping: number;
  formatted_shipping: string;
  grand_total: number;
  formatted_total: string;
  delivery_date: string;
  payment_method?: ShopPaymentMethod | null;
  razorpay?: RazorpayCheckout | null;
  /** set client-side after the gateway round-trip */
  payment_state?: "paid" | "pending" | null;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

/** Load Razorpay checkout.js once. */
function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <CheckoutContent />
      </main>
      <SiteFooter />
    </div>
  );
}

function CheckoutContent() {
  const { lines, count, subtotal, discountAmount, coupon, clear } = useCart();
  const { t } = useI18n();
  const { currentUser, isLoading: authLoading } = useFrappeAuth();
  const { sessionUser } = useSessionUser();
  const info = useCheckoutInfo(
    lines.map((l) => ({ item_code: l.item_code, qty: l.qty }))
  );
  const checkoutNote = info?.checkout_note || t("checkout.note");

  const [placed, setPlaced] = useState<OrderResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [payMethod, setPayMethod] = useState("");
  // a cancelled Razorpay attempt leaves a draft order behind — remember
  // it so the next attempt updates that same order instead of creating
  // a duplicate Sales Order for the same cart
  const [pendingOrder, setPendingOrder] = useState<string | null>(null);
  // UPI: screenshot is required, UTR is an optional extra reference
  const [upiReference, setUpiReference] = useState("");
  const [upiProofUrl, setUpiProofUrl] = useState("");
  const [showUpiScanner, setShowUpiScanner] = useState(false);
  const [qrZoomed, setQrZoomed] = useState(false);
  // saved addresses: name of the chosen one, "" = add a new address
  const addresses = useMyAddresses(!!currentUser);
  const [addressName, setAddressName] = useState<string | null>(null);
  useEffect(() => {
    if (addresses.length && addressName === null) {
      setAddressName(addresses[0].name);
    }
  }, [addresses, addressName]);
  const usingSaved = !!addresses.length && !!addressName;
  const { call: placeOrder } = useFrappePostCall(
    "gitabook_next.website_api.place_order"
  );
  const { call: confirmRazorpay } = useFrappePostCall(
    "gitabook_next.website_api.confirm_razorpay_payment"
  );
  const {
    upload: uploadProof,
    loading: uploadingProof,
  } = useFrappeFileUpload();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    address_line1: "",
    address_line2: "",
    city: "",
    state: "",
    pincode: "",
    notes: "",
  });

  // prefill from the logged-in user once their profile loads
  useEffect(() => {
    if (!sessionUser) return;
    setForm((f) => ({
      ...f,
      full_name: f.full_name || sessionUser.full_name || "",
      email: f.email || sessionUser.email || "",
      phone: f.phone || sessionUser.mobile_no || sessionUser.phone || "",
    }));
  }, [sessionUser]);

  // single configured method → select it automatically
  useEffect(() => {
    if (info?.payment_methods?.length === 1) {
      setPayMethod(info.payment_methods[0].id);
    }
  }, [info]);

  const methods = info?.payment_methods ?? [];
  const selectedMethod = methods.find((m) => m.id === payMethod);
  const shipping = info?.shipping ?? null;
  const codCharge =
    selectedMethod?.payment_type === "Cash on Delivery"
      ? selectedMethod.cod_charge
      : null;
  const total =
    subtotal -
    discountAmount +
    (shipping?.amount ?? 0) +
    (codCharge?.amount ?? 0);

  // picking UPI opens the scan-and-pay QR straight away
  useEffect(() => {
    if (selectedMethod?.payment_type === "UPI") {
      setShowUpiScanner(true);
    }
  }, [selectedMethod]);

  function set(field: keyof typeof form) {
    return (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function onProofSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const uploaded = await uploadProof(file, { isPrivate: true });
      setUpiProofUrl(uploaded.file_url);
      toast.success(t("checkout.toast.uploaded"));
    } catch {
      toast.error(t("checkout.toast.uploadfail"));
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!lines.length) return;
    if (methods.length && !payMethod) {
      toast.error(t("checkout.toast.selectmethod"));
      document
        .getElementById("payment-methods")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (selectedMethod?.payment_type === "UPI" && !upiProofUrl) {
      toast.error(t("checkout.toast.needshot"));
      document
        .getElementById("payment-methods")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSubmitting(true);
    try {
      const res = await placeOrder({
        items: lines.map((l) => ({ item_code: l.item_code, qty: l.qty })),
        customer: usingSaved ? { ...form, address_name: addressName } : form,
        payment_method: payMethod || undefined,
        // reuse the draft from a cancelled Razorpay attempt, if any —
        // avoids creating a second Sales Order for the same cart
        existing_order: pendingOrder || undefined,
        payment_reference: upiReference.trim() || undefined,
        payment_proof: upiProofUrl || undefined,
        coupon_code: coupon?.code || undefined,
      });
      const result = (res?.message ?? res) as OrderResult;

      // Razorpay method with keys configured → open the gateway now.
      // The cart stays put until payment actually succeeds: clearing it
      // early left an empty-cart flash before the gateway appeared, and
      // stranded the shopper on a dead end if they cancelled the popup.
      if (result.razorpay && (await loadRazorpay()) && window.Razorpay) {
        // the order stays a draft on the server until payment is
        // confirmed — remember it so a cancel-and-retry updates it
        // instead of creating a duplicate order
        setPendingOrder(result.order);
        const rp = result.razorpay;
        const gateway = new window.Razorpay({
          key: rp.key,
          order_id: rp.order_id,
          amount: rp.amount,
          currency: rp.currency,
          name: "Gita Book Shop",
          description: result.order,
          prefill: {
            name: form.full_name,
            email: form.email,
            contact: form.phone,
          },
          theme: { color: "#6B2416" },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              await confirmRazorpay({
                order: result.order,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              clear();
              setPendingOrder(null);
              setPlaced({ ...result, payment_state: "paid" });
            } catch {
              // Razorpay itself confirms the charge went through even
              // though our verification call failed — money moved, so
              // the order is real and the cart should still clear.
              clear();
              setPendingOrder(null);
              toast.error(t("checkout.toast.confirmfail"));
              setPlaced({ ...result, payment_state: "pending" });
            }
            window.scrollTo({ top: 0 });
          },
          modal: {
            ondismiss: () => {
              // payment abandoned, nothing was charged — stay on
              // checkout with the cart intact so they can retry or
              // switch to a different payment method.
              toast.info(
                t("checkout.toast.cancelled").replace("{0}", result.order)
              );
            },
          },
        });
        gateway.open();
        return;
      }

      clear();
      setPendingOrder(null);
      setPlaced(result);
      window.scrollTo({ top: 0 });
    } catch (err) {
      const messages = (err as { _server_messages?: string })
        ?._server_messages;
      let text = t("checkout.toast.fail");
      try {
        if (messages) {
          const first = JSON.parse(JSON.parse(messages)[0]);
          if (first.message) text = first.message.replace(/<[^>]+>/g, "");
        }
      } catch {
        /* keep default text */
      }
      toast.error(text);
    } finally {
      setSubmitting(false);
    }
  }

  if (placed) return <OrderSuccess result={placed} />;

  // guests can build a cart, but ordering needs an account — the local
  // cart survives login and syncs to the Customer's My Cart
  if (!authLoading && !currentUser && lines.length) {
    return <CheckoutLoginWall count={count} subtotal={subtotal} />;
  }

  return (
    <>
      <section className="border-b bg-gradient-to-br from-[var(--brand-tint)] to-transparent dark:from-[var(--brand-dark-secondary)]">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <FadeIn>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t("checkout.title")}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {count ? t("checkout.subtitle") : t("cart.empty")}
            </p>
          </FadeIn>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-8 pb-20">
        {lines.length ? (
          <form
            onSubmit={onSubmit}
            className="gap-8 lg:grid lg:grid-cols-[1fr_360px]"
          >
            <div className="space-y-6">
              {/* Delivery details */}
              <Card>
                <CardContent className="space-y-5 p-5 sm:p-6">
                  <h2 className="font-semibold">{t("checkout.delivery")}</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label={t("checkout.fullname")}
                      value={form.full_name}
                      onChange={set("full_name")}
                      required
                      autoComplete="name"
                    />
                    <Field
                      label={t("checkout.phone")}
                      value={form.phone}
                      onChange={set("phone")}
                      required
                      type="tel"
                      autoComplete="tel"
                    />
                    <Field
                      label={t("checkout.email")}
                      value={form.email}
                      onChange={set("email")}
                      required
                      type="email"
                      autoComplete="email"
                      className="sm:col-span-2"
                    />
                  </div>

                  {/* saved addresses — pick one or add a new one */}
                  {addresses.length ? (
                    <div>
                      <p className="mb-2 text-sm font-medium">
                        {t("checkout.deliveryaddress")}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {addresses.map((addr) => (
                          <AddressOption
                            key={addr.name}
                            address={addr}
                            selected={addressName === addr.name}
                            onSelect={() => setAddressName(addr.name)}
                          />
                        ))}
                        <button
                          type="button"
                          onClick={() => setAddressName("")}
                          className={cnAddr(addressName === "")}
                        >
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
                            <Plus className="size-4" />
                          </span>
                          <span className="text-sm font-medium">
                            {t("checkout.addnewaddress")}
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {!usingSaved ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label={t("checkout.address1")}
                      value={form.address_line1}
                      onChange={set("address_line1")}
                      required
                      autoComplete="address-line1"
                      className="sm:col-span-2"
                    />
                    <Field
                      label={t("checkout.address2")}
                      value={form.address_line2}
                      onChange={set("address_line2")}
                      autoComplete="address-line2"
                      className="sm:col-span-2"
                    />
                    <Field
                      label={t("checkout.city")}
                      value={form.city}
                      onChange={set("city")}
                      required
                      autoComplete="address-level2"
                    />
                    {/* State: must be a valid Indian state (GST rules) */}
                    <div>
                      <Label htmlFor="state" className="mb-1.5 text-sm">
                        {t("checkout.state")}
                      </Label>
                      <select
                        id="state"
                        required
                        value={form.state}
                        onChange={set("state")}
                        className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <option value="" disabled>
                          {t("checkout.selectstate")}
                        </option>
                        {INDIAN_STATES.map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Field
                      label={t("checkout.pincode")}
                      value={form.pincode}
                      onChange={set("pincode")}
                      required
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      title="6-digit PIN code"
                      autoComplete="postal-code"
                    />
                  </div>
                  ) : null}

                  <div className="grid gap-4">
                    <Field
                      label={t("checkout.ordernote")}
                      value={form.notes}
                      onChange={set("notes")}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Payment method */}
              {methods.length ? (
                <Card id="payment-methods">
                  <CardContent className="space-y-4 p-5 sm:p-6">
                    <h2 className="font-semibold">{t("checkout.paymethod")}</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {methods.map((method) => (
                        <PaymentOption
                          key={method.id}
                          method={method}
                          selected={payMethod === method.id}
                          onSelect={() => setPayMethod(method.id)}
                        />
                      ))}
                    </div>

                    {/* UPI: compact summary — the QR itself opens in the
                        scan-and-pay modal below */}
                    {selectedMethod?.payment_type === "UPI" &&
                    (selectedMethod.qr_image || selectedMethod.upi_id) ? (
                      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-primary/30 bg-primary/5 p-4">
                        {selectedMethod.qr_image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={selectedMethod.qr_image}
                            alt="UPI QR code"
                            onClick={() => setShowUpiScanner(true)}
                            className="size-16 shrink-0 cursor-pointer rounded-lg border bg-white object-contain p-1"
                          />
                        ) : null}
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{t("checkout.scanpay")}</p>
                          {selectedMethod.upi_id ? (
                            <p className="mt-1 text-sm">
                              UPI ID:{" "}
                              <span className="font-mono font-semibold text-primary">
                                {selectedMethod.upi_id}
                              </span>
                            </p>
                          ) : null}
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowUpiScanner(true)}
                        >
                          <QrCode className="size-4" />
                          {t("checkout.viewqr")}
                        </Button>
                      </div>
                    ) : null}

                    {/* UPI proof — screenshot is required to place the
                        order; the UTR is an optional extra reference */}
                    {selectedMethod?.payment_type === "UPI" ? (
                      <div className="space-y-3 rounded-lg border p-4">
                        <p className="text-sm font-medium">
                          {t("checkout.confirmpay")}
                        </p>
                        <div>
                          <Label className="mb-1.5 text-sm">
                            {t("checkout.screenshot")}
                          </Label>
                          <Input
                            type="file"
                            accept="image/*"
                            disabled={uploadingProof}
                            onChange={onProofSelected}
                          />
                          {uploadingProof ? (
                            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Loader2 className="size-3.5 animate-spin" />
                              {t("checkout.uploading")}
                            </p>
                          ) : upiProofUrl ? (
                            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-green-700 dark:text-green-400">
                              <CheckCircle2 className="size-3.5" />
                              {t("checkout.attached")}
                            </p>
                          ) : (
                            <p className="mt-1.5 text-xs text-muted-foreground">
                              {t("checkout.proofrequired")}
                            </p>
                          )}
                        </div>
                        <Field
                          label={t("checkout.utr")}
                          value={upiReference}
                          onChange={(e) => setUpiReference(e.target.value)}
                          placeholder="e.g. 402812345678"
                        />
                      </div>
                    ) : null}

                    {selectedMethod?.instructions ? (
                      <p className="text-sm text-muted-foreground">
                        {selectedMethod.instructions}
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              ) : null}

              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="size-4 text-primary" />
                {checkoutNote}
              </p>
            </div>

            {/* Summary */}
            <div className="mt-8 lg:mt-0">
              <Card className="sticky top-20">
                <CardContent className="space-y-4 p-5">
                  <h2 className="font-semibold">
                    {t("checkout.yourorder")} ({count}{" "}
                    {count === 1 ? t("checkout.item") : t("checkout.items")})
                  </h2>
                  <ul className="nice-scroll max-h-72 space-y-3 overflow-y-auto pr-1">
                    {lines.map((line) => (
                      <li key={line.item_code} className="flex gap-3">
                        <div className="relative aspect-[3/4] w-12 shrink-0 overflow-hidden rounded bg-muted">
                          <ProductImage product={line} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm leading-snug">
                            {line.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {line.qty} × {formatINR(line.rate)}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-medium">
                          {formatINR(line.rate * line.qty)}
                        </p>
                      </li>
                    ))}
                  </ul>
                  <Separator />
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("cart.subtotal")}</span>
                      <span className="font-medium">
                        {formatINR(subtotal)}
                      </span>
                    </div>
                    {discountAmount > 0 ? (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t("cart.coupondiscount")}
                          {coupon ? ` (${coupon.code})` : ""}
                        </span>
                        <span className="font-medium text-[var(--brand-moss)]">
                          -{formatINR(discountAmount)}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <Truck className="size-3.5" />
                        {t("checkout.shipping")}
                      </span>
                      <span className="font-medium">
                        {shipping
                          ? formatINR(shipping.amount)
                          : t("cart.atconfirm")}
                      </span>
                    </div>
                    {codCharge ? (
                      <div className="flex justify-between">
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <Banknote className="size-3.5" />
                          {codCharge.name}
                        </span>
                        <span className="font-medium">
                          {codCharge.formatted}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  <Separator />
                  <div className="flex justify-between text-base font-bold">
                    <span>{t("cart.total")}</span>
                    <span className="text-primary dark:text-[var(--brand-light)]">
                      {formatINR(total)}
                    </span>
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        {t("checkout.placing")}
                      </>
                    ) : (
                      <>
                        {t("checkout.place")}
                        <ArrowRight className="size-4" />
                      </>
                    )}
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    {shipping
                      ? t("checkout.taxnote.taxonly")
                      : t("checkout.taxnote.both")}
                  </p>
                </CardContent>
              </Card>
            </div>
          </form>
        ) : (
          <div className="mx-auto max-w-md py-16 text-center">
            <p className="text-lg font-medium">{t("checkout.nothing")}</p>
            <Button asChild size="lg" className="mt-8">
              <Link href="/shop">
                {t("cart.browse")}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        )}
      </section>

      {/* Scan & Pay — opens as soon as UPI is picked */}
      <Dialog
        open={showUpiScanner}
        onOpenChange={(o) => {
          setShowUpiScanner(o);
          if (!o) setQrZoomed(false);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center">
              {t("checkout.scanpaytitle")}
            </DialogTitle>
            <DialogDescription className="text-center">
              {t("checkout.scandesc")}
            </DialogDescription>
          </DialogHeader>
          {selectedMethod?.qr_image ? (
            <button
              type="button"
              onClick={() => setQrZoomed(true)}
              className="group relative mx-auto block w-full max-w-[220px] overflow-hidden rounded-xl border bg-white p-3"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedMethod.qr_image}
                alt="UPI QR code"
                className="size-full object-contain"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/10 group-hover:opacity-100">
                <Maximize2 className="size-6 text-foreground drop-shadow" />
              </span>
            </button>
          ) : null}
          {selectedMethod?.upi_id ? (
            <p className="text-center text-sm">
              UPI ID:{" "}
              <span className="font-mono font-semibold text-primary">
                {selectedMethod.upi_id}
              </span>
            </p>
          ) : null}
          <p className="text-center text-xs text-muted-foreground">
            {t("checkout.scannote")}
          </p>
          <Button onClick={() => setShowUpiScanner(false)} className="w-full">
            {t("checkout.done")}
          </Button>
        </DialogContent>
      </Dialog>

      {/* full-screen QR zoom — click anywhere to collapse */}
      {qrZoomed && selectedMethod?.qr_image ? (
        <button
          type="button"
          onClick={() => setQrZoomed(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-6"
        >
          <span className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white">
            <Minimize2 className="size-3.5" />
            {t("checkout.collapse")}
          </span>
          <span className="absolute top-4 left-4 text-white">
            <X className="size-6" />
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedMethod.qr_image}
            alt="UPI QR code"
            className="max-h-[85vh] max-w-full rounded-xl bg-white object-contain p-3"
          />
        </button>
      ) : null}
    </>
  );
}

/** Login wall for guests with a cart — social login included so
 *  they can continue in one tap, straight back to checkout. */
interface SocialProvider {
  name: string;
  provider_name: string;
  icon?: string;
  auth_url: string;
}

function CheckoutLoginWall({
  count,
  subtotal,
}: {
  count: number;
  subtotal: number;
}) {
  const { t } = useI18n();
  const back = "/gbs/checkout";
  const { data } = useFrappeGetCall<{ message: SocialProvider[] }>(
    "gitabook_next.website_api.get_social_logins",
    { redirect_to: back },
    "social-logins-checkout",
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  const providers = data?.message ?? [];
  const encoded = encodeURIComponent(back);

  return (
    <section className="mx-auto flex min-h-[60vh] w-full max-w-sm flex-col items-center justify-center px-6 py-16 text-center">
      <FadeIn>
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10">
          <LogIn className="size-6 text-primary" />
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">
          {t("checkout.login.title")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {count} {count === 1 ? t("home.book") : t("home.books")} ·{" "}
          {formatINR(subtotal)} {t("checkout.login.saved")}
        </p>

        <div className="mt-6 w-full space-y-2">
          {/* one-tap social login (only when enabled on the site) */}
          {providers.map((provider) => (
            <Button
              key={provider.name}
              asChild
              size="lg"
              variant="outline"
              className="w-full"
            >
              <a href={provider.auth_url}>
                <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
                  <path
                    fill="currentColor"
                    d="M21.35 11.1H12v2.9h5.35c-.5 2.5-2.6 3.9-5.35 3.9a6 6 0 1 1 0-12c1.5 0 2.9.55 4 1.45l2.15-2.15A9 9 0 1 0 12 21c5.2 0 8.85-3.65 8.85-8.8 0-.37-.03-.74-.1-1.1Z"
                  />
                </svg>
                {t("login.continuewith").replace(
                  "{0}",
                  provider.provider_name
                )}
              </a>
            </Button>
          ))}
          {providers.length ? (
            <div className="flex items-center gap-3 py-1">
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">
                {t("login.or")}
              </span>
              <span className="h-px flex-1 bg-border" />
            </div>
          ) : null}

          <Button asChild size="lg" className="w-full">
            <Link href={`/login?redirect-to=${encoded}`}>
              <LogIn className="size-4" />
              {t("checkout.login.continue")}
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="w-full">
            <Link href={`/login?redirect-to=${encoded}#signup`}>
              <UserPlus className="size-4" />
              {t("login.create")}
            </Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/cart">{t("checkout.login.back")}</Link>
          </Button>
        </div>
      </FadeIn>
    </section>
  );
}

function PaymentOption({
  method,
  selected,
  onSelect,
}: {
  method: ShopPaymentMethod;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = METHOD_ICONS[method.payment_type] ?? Wallet;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex items-center gap-3 rounded-lg border p-3.5 text-left transition-all",
        selected
          ? "border-primary bg-primary/5 ring-2 ring-primary/25"
          : "hover:border-primary/40"
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md",
          selected ? "bg-primary/15" : "bg-muted"
        )}
      >
        {method.icon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={method.icon}
            alt=""
            className="size-full object-contain p-1"
          />
        ) : (
          <Icon
            className={cn(
              "size-5",
              selected ? "text-primary" : "text-muted-foreground"
            )}
          />
        )}
      </span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-medium">{method.title}</span>
          {method.offer_tag ? (
            <Badge className="bg-[var(--brand-moss)] px-1.5 py-0 text-[10px] text-white">
              {method.offer_tag}
            </Badge>
          ) : null}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {method.payment_type}
        </span>
      </span>
      <span
        className={cn(
          "ml-auto size-4 shrink-0 rounded-full border-2 transition-colors",
          selected ? "border-primary bg-primary" : "border-muted-foreground/40"
        )}
      />
    </button>
  );
}

function cnAddr(selected: boolean): string {
  return [
    "flex items-center gap-3 rounded-lg border p-3 text-left transition-all",
    selected
      ? "border-primary bg-primary/5 ring-2 ring-primary/25"
      : "hover:border-primary/40",
  ].join(" ");
}

function AddressOption({
  address,
  selected,
  onSelect,
}: {
  address: SavedAddress;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button type="button" onClick={onSelect} className={cnAddr(selected)}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
        <MapPin className="size-4 text-primary" />
      </span>
      <span className="min-w-0">
        <span className="line-clamp-1 text-sm font-medium">
          {address.address_line1}
          {address.address_line2 ? `, ${address.address_line2}` : ""}
        </span>
        <span className="line-clamp-1 block text-xs text-muted-foreground">
          {[address.city, address.state, address.pincode]
            .filter(Boolean)
            .join(", ")}
        </span>
      </span>
    </button>
  );
}

function Field({
  label,
  className,
  ...props
}: React.ComponentProps<typeof Input> & { label: string }) {
  const id = label.replace(/[^a-z]/gi, "-").toLowerCase();
  return (
    <div className={className}>
      <Label htmlFor={id} className="mb-1.5 text-sm">
        {label}
      </Label>
      <Input id={id} {...props} />
    </div>
  );
}

function OrderSuccess({ result }: { result: OrderResult }) {
  const { t } = useI18n();
  const method = result.payment_method;
  return (
    <section className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <FadeIn>
        <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary/10">
          <CheckCircle2 className="size-10 text-primary" />
        </span>
        <h1 className="mt-8 text-3xl font-bold tracking-tight">
          {t("checkout.success.title")}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {t("checkout.success.text")}
        </p>

        {result.payment_state === "paid" ? (
          <p className="mx-auto mt-4 w-fit rounded-full bg-green-600/10 px-4 py-1.5 text-sm font-medium text-green-700 dark:text-green-400">
            ✓ {t("checkout.success.paid")}
          </p>
        ) : null}
        {result.payment_state === "pending" ? (
          <p className="mx-auto mt-4 w-fit rounded-full bg-amber-500/10 px-4 py-1.5 text-sm font-medium text-amber-700 dark:text-amber-400">
            {t("checkout.success.pending")}
          </p>
        ) : null}
        <Card className="mt-8 text-left">
          <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">
                {t("checkout.success.number")}
              </p>
              <p className="font-semibold">{result.order}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                {t("checkout.success.delivery")}
              </p>
              <p className="font-semibold">{result.delivery_date}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                {t("checkout.success.total").replace(
                  "{0}",
                  result.formatted_shipping
                )}
              </p>
              <p className="font-semibold">{result.formatted_total}</p>
            </div>
            {method ? (
              <div>
                <p className="text-xs text-muted-foreground">
                  {t("order.payment")}
                </p>
                <p className="font-semibold">{method.title}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* UPI: show the QR right on the success screen */}
        {method?.payment_type === "UPI" &&
        (method.qr_image || method.upi_id) ? (
          <Card className="mt-4 text-left">
            <CardContent className="flex flex-wrap items-center gap-4 p-5">
              {method.qr_image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={method.qr_image}
                  alt="UPI QR code"
                  className="size-36 rounded-lg border bg-white object-contain p-1"
                />
              ) : null}
              <div className="min-w-0">
                <p className="font-medium">{t("checkout.success.paynow")}</p>
                {method.upi_id ? (
                  <p className="mt-1 text-sm">
                    UPI ID:{" "}
                    <span className="font-mono font-semibold text-primary">
                      {method.upi_id}
                    </span>
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("checkout.success.paynote").replace("{0}", result.order)}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href={`/order?name=${encodeURIComponent(result.order)}`}>
              <PackageCheck className="size-4" />
              {t("checkout.success.vieworder")}
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/shop">{t("cart.continue")}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">{t("common.backhome")}</Link>
          </Button>
        </div>
      </FadeIn>
    </section>
  );
}
