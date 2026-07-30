"use client";

import { Link } from "@/lib/i18n";
import { useState } from "react";
import { useFrappeAuth, useFrappeGetCall } from "frappe-react-sdk";
import {
  ArrowRight,
  LogIn,
  Minus,
  Plus,
  ShoppingCart,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatINR, useCart } from "@/lib/cart";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ShopProduct } from "@/lib/shop";
import { useWebsiteSettings } from "@/lib/website-settings";

/** Current page (path + query) as a Frappe-style redirect-to value,
 *  so login can send the visitor right back where they left off. */
function loginHref(hash = "") {
  const back =
    typeof window !== "undefined"
      ? window.location.pathname + window.location.search
      : "/gbs/shop";
  // query first, hash last — otherwise redirect-to lands inside the hash
  return `/login?redirect-to=${encodeURIComponent(back)}${hash}`;
}

/** Shown once per session on a guest's first Add to Cart: the item IS
 *  already in the browser cart — logging in just saves it to their
 *  account. Login becomes mandatory only at checkout. */
const NUDGE_KEY = "gbs-login-nudge-shown";

function LoginNudgeDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const back =
    typeof window !== "undefined"
      ? window.location.pathname + window.location.search
      : "";
  // social login (only when enabled on the site) — fetched when shown
  const { data } = useFrappeGetCall<{
    message: { name: string; provider_name: string; auth_url: string }[];
  }>(
    "gitabook_next.website_api.get_social_logins",
    { redirect_to: back },
    open ? `social-logins-nudge-${back}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  const providers = data?.message ?? [];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="sm:max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10">
            <ShoppingCart className="size-5 text-primary" />
          </span>
          <DialogTitle className="text-center">
            {t("cart.added")}
          </DialogTitle>
          <DialogDescription className="text-center">
            {t("cart.nudgetext")}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-2 space-y-2">
          {providers.map((provider) => (
            <Button
              key={provider.name}
              asChild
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
          <Button asChild className="w-full">
            <Link href={loginHref()}>
              <LogIn className="size-4" />
              {t("cart.loginsave")}
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href={loginHref("#signup")}>
              <UserPlus className="size-4" />
              {t("login.create")}
            </Link>
          </Button>
          <Button variant="ghost" className="w-full" onClick={onClose}>
            {t("cart.notnow")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Add-to-cart button that becomes a quantity stepper once the book
 *  is in the cart. Items without a price fall back to enquiry. */
export function AddToCart({
  product,
  size = "sm",
  className,
}: {
  product: ShopProduct;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const { add, setQty, qtyOf } = useCart();
  const { t } = useI18n();
  const { currentUser, isLoading } = useFrappeAuth();
  const ws = useWebsiteSettings();
  const [askLogin, setAskLogin] = useState(false);
  const qty = qtyOf(product.item_code);

  if (!product.price) return null;

  // Webshop Settings -> "Allow items not in stock to be added to cart"
  const outOfStock =
    product.in_stock === false && ws?.allow_items_not_in_stock !== 1;

  // the nudge must render in BOTH branches: adding flips the component
  // to the stepper view on the same click that opens the dialog
  const nudge = (
    <LoginNudgeDialog open={askLogin} onClose={() => setAskLogin(false)} />
  );

  if (!qty) {
    return (
      <>
        <Button
          size={size}
          className={cn("w-full", className)}
          disabled={outOfStock}
          onClick={(e) => {
            e.stopPropagation();
            if (outOfStock) return;
            // guests can cart locally — login is required at checkout
            add(product);
            toast.success(t("cart.addedtoast").replace("{0}", product.title));
            if (
              !currentUser &&
              !isLoading &&
              !sessionStorage.getItem(NUDGE_KEY)
            ) {
              sessionStorage.setItem(NUDGE_KEY, "1");
              setAskLogin(true);
            }
          }}
        >
          <ShoppingCart className="size-4" />
          {outOfStock ? t("product.outofstock") : t("product.addtocart")}
        </Button>
        {nudge}
      </>
    );
  }

  return (
    <>
      <div
        className={cn(
          "flex w-full items-center justify-between gap-1 rounded-md border border-primary/40 bg-primary/5",
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="ghost"
          size={size}
          className="px-2.5 text-primary hover:bg-primary/10"
          aria-label="Decrease quantity"
          onClick={() => setQty(product.item_code, qty - 1)}
        >
          <Minus className="size-4" />
        </Button>
        <span className="text-sm font-semibold tabular-nums">
          {qty}{" "}
          <span className="font-normal text-muted-foreground">
            {t("product.incart")}
          </span>
        </span>
        <Button
          variant="ghost"
          size={size}
          className="px-2.5 text-primary hover:bg-primary/10"
          aria-label="Increase quantity"
          onClick={() => setQty(product.item_code, qty + 1)}
        >
          <Plus className="size-4" />
        </Button>
      </div>
      {nudge}
    </>
  );
}

/** Add-to-cart plus a "Go to Cart" button that appears once the book
 *  is in the cart. Used on cards, the dialog and the product page. */
export function CartActions({
  product,
  size = "sm",
  className,
}: {
  product: ShopProduct;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const { qtyOf } = useCart();
  const { t } = useI18n();
  const inCart = qtyOf(product.item_code) > 0;

  if (!product.price) return null;

  return (
    <div className={cn("space-y-2", className)}>
      <AddToCart product={product} size={size} />
      {inCart ? (
        <Button
          asChild
          size={size}
          variant="secondary"
          className="w-full"
          onClick={(e) => e.stopPropagation()}
        >
          <Link href="/cart">
            {t("product.gotocart")}
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

/** Line total helper shared by cart + checkout summaries. */
export function lineTotal(rate: number, qty: number): string {
  return formatINR(rate * qty);
}
