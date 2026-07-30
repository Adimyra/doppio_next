"use client";

import { useState } from "react";
import { useFrappePostCall } from "frappe-react-sdk";
import { Link } from "@/lib/i18n";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { FadeIn } from "@/components/motion";
import { ProductImage } from "@/components/shop/product-card";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { formatINR, useCart, type CartLine } from "@/lib/cart";
import { useI18n } from "@/lib/i18n";
import { useWebsiteSettings } from "@/lib/website-settings";

function CouponForm() {
  const { t } = useI18n();
  const { coupon, setCoupon } = useCart();
  const [code, setCode] = useState("");
  const [applying, setApplying] = useState(false);
  const { call: validateCoupon } = useFrappePostCall(
    "gitabook_next.website_api.validate_coupon_code"
  );

  async function onApply(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setApplying(true);
    try {
      const res = await validateCoupon({ code: code.trim() });
      const out = res?.message ?? res;
      setCoupon({
        code: out.coupon_code,
        discount_percentage: out.discount_percentage,
        discount_amount: out.discount_amount,
      });
      toast.success(t("cart.couponapplied"));
      setCode("");
    } catch (err) {
      toast.error(
        err instanceof Error && err.message ? err.message : t("cart.couponinvalid")
      );
    } finally {
      setApplying(false);
    }
  }

  if (coupon) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
        <span className="flex items-center gap-1.5 font-medium">
          <Tag className="size-3.5 text-primary" />
          {coupon.code}
        </span>
        <button
          type="button"
          onClick={() => setCoupon(null)}
          aria-label={t("cart.couponremove")}
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onApply} className="flex gap-2">
      <Input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder={t("cart.couponplaceholder")}
        className="h-9"
      />
      <Button type="submit" variant="outline" size="sm" disabled={applying}>
        {t("cart.couponapply")}
      </Button>
    </form>
  );
}

export default function CartPage() {
  const { lines, count, subtotal, discountAmount, total, clear } = useCart();
  const { t } = useI18n();
  const ws = useWebsiteSettings();
  const checkoutNote = ws?.checkout_note || t("checkout.note");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b bg-gradient-to-br from-[var(--brand-tint)] to-transparent dark:from-[var(--brand-dark-secondary)]">
          <div className="mx-auto max-w-6xl px-6 py-10">
            <FadeIn>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {t("cart.title")}
              </h1>
              <p className="mt-2 text-muted-foreground">
                {count
                  ? `${count} ${t(count === 1 ? "home.book" : "home.books")} ${t("cart.inyourcart")}`
                  : t("cart.empty")}
              </p>
            </FadeIn>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-6 py-8 pb-20">
          {lines.length ? (
            <div className="gap-8 lg:grid lg:grid-cols-[1fr_340px]">
              {/* Lines */}
              <div className="space-y-3">
                {lines.map((line) => (
                  <CartRow key={line.item_code} line={line} />
                ))}
                <div className="flex justify-between pt-2">
                  <Button asChild variant="ghost">
                    <Link href="/shop">← {t("cart.continue")}</Link>
                  </Button>
                  <Button
                    variant="ghost"
                    className="text-muted-foreground"
                    onClick={clear}
                  >
                    <Trash2 className="size-4" />
                    {t("cart.emptycart")}
                  </Button>
                </div>
              </div>

              {/* Summary */}
              <div className="mt-8 lg:mt-0">
                <Card className="sticky top-20">
                  <CardContent className="space-y-4 p-5">
                    <h2 className="font-semibold">{t("cart.summary")}</h2>
                    {/* Webshop Settings -> Show Apply Coupon Code */}
                    {ws?.show_apply_coupon_code_in_website ? (
                      <CouponForm />
                    ) : null}
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t("cart.subtotal")} ({count})
                        </span>
                        <span className="font-medium">
                          {formatINR(subtotal)}
                        </span>
                      </div>
                      {discountAmount > 0 ? (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            {t("cart.coupondiscount")}
                          </span>
                          <span className="font-medium text-[var(--brand-moss)]">
                            -{formatINR(discountAmount)}
                          </span>
                        </div>
                      ) : null}
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t("cart.shipping")}
                        </span>
                        <span className="text-muted-foreground">
                          {t("cart.atconfirm")}
                        </span>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-base font-bold">
                      <span>{t("cart.total")}</span>
                      <span className="text-primary dark:text-[var(--brand-light)]">
                        {formatINR(total)}
                      </span>
                    </div>
                    <Button asChild size="lg" className="w-full">
                      <Link href="/checkout">
                        {t("cart.checkout")}
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                    <p className="text-center text-xs text-muted-foreground">
                      {checkoutNote}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <EmptyCart />
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function CartRow({ line }: { line: CartLine }) {
  const { setQty, remove } = useCart();

  return (
    <Card className="py-0">
      <CardContent className="flex gap-4 p-3 sm:p-4">
        <div className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-md bg-muted sm:w-24">
          <ProductImage product={line} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="line-clamp-2 leading-snug font-medium">{line.title}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatINR(line.rate)}
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-2">
            <div className="flex items-center rounded-md border">
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label="Decrease quantity"
                onClick={() => setQty(line.item_code, line.qty - 1)}
              >
                <Minus className="size-3.5" />
              </Button>
              <span className="w-8 text-center text-sm font-semibold tabular-nums">
                {line.qty}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label="Increase quantity"
                onClick={() => setQty(line.item_code, line.qty + 1)}
              >
                <Plus className="size-3.5" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <p className="font-bold text-primary dark:text-[var(--brand-light)]">
                {formatINR(line.rate * line.qty)}
              </p>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-destructive"
                aria-label={`Remove ${line.title}`}
                onClick={() => remove(line.item_code)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyCart() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/10">
        <ShoppingBag className="size-7 text-primary" />
      </span>
      <h2 className="mt-6 text-xl font-semibold">{t("cart.emptytitle")}</h2>
      <p className="mt-2 text-muted-foreground">{t("cart.emptytext")}</p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/shop">
          {t("cart.browse")}
          <ArrowRight className="size-4" />
        </Link>
      </Button>
    </div>
  );
}
