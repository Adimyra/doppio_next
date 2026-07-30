"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useWishlist } from "@/lib/wishlist";

/** Heart toggle used on the product page and shop/product cards.
 *  Requires login (webshop's own add/remove endpoints are guest-
 *  blocked) — a logged-out click just points at the sign-in flow. */
export function WishlistButton({
  itemCode,
  variant = "outline",
  className,
}: {
  itemCode: string;
  variant?: "outline" | "ghost" | "secondary";
  className?: string;
}) {
  const { t } = useI18n();
  const { codes, toggle, loggedIn } = useWishlist();
  const [busy, setBusy] = useState(false);
  const active = codes.has(itemCode);

  async function onClick(e: React.MouseEvent) {
    e.stopPropagation();
    e.preventDefault();
    if (!loggedIn) {
      toast.error(t("wishlist.loginfirst"));
      return;
    }
    setBusy(true);
    try {
      await toggle(itemCode);
    } catch {
      toast.error(t("wishlist.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size="icon"
      className={className}
      onClick={onClick}
      disabled={busy}
      aria-label={active ? t("wishlist.remove") : t("wishlist.add")}
    >
      <Heart
        className={cn("size-4", active && "fill-destructive text-destructive")}
      />
    </Button>
  );
}
