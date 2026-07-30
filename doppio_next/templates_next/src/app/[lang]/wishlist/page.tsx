"use client";

import { Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { FadeIn } from "@/components/motion";
import { CartActions } from "@/components/shop/add-to-cart";
import { ProductImage } from "@/components/shop/product-card";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useI18n } from "@/lib/i18n";
import { useWishlist } from "@/lib/wishlist";
import { useState } from "react";
import { localName, type ShopProduct } from "@/lib/shop";

export default function WishlistPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <WishlistContent />
      </main>
      <SiteFooter />
    </div>
  );
}

function WishlistContent() {
  const { t, lang } = useI18n();
  const { items, isLoading, loggedIn } = useWishlist();

  return (
    <>
      <section className="border-b bg-gradient-to-br from-[var(--brand-tint)] to-transparent dark:from-[var(--brand-dark-secondary)]">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <FadeIn>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t("wishlist.title")}
            </h1>
          </FadeIn>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-8 pb-20">
        {!loggedIn ? (
          <div className="mx-auto max-w-md py-16 text-center">
            <Heart className="mx-auto size-10 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">
              {t("wishlist.loginfirst")}
            </p>
            <Button asChild size="lg" className="mt-6">
              <Link href="/login">{t("nav.login")}</Link>
            </Button>
          </div>
        ) : isLoading && !items.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
            ))}
          </div>
        ) : items.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {items.map((product) => (
              <WishlistCard key={product.item_code} product={product} lang={lang} />
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-md py-16 text-center">
            <Heart className="mx-auto size-10 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">{t("wishlist.empty")}</p>
            <Button asChild size="lg" className="mt-6">
              <Link href="/shop">{t("slide.browse")}</Link>
            </Button>
          </div>
        )}
      </section>
    </>
  );
}

function WishlistCard({
  product,
  lang,
}: {
  product: ShopProduct;
  lang: string;
}) {
  const { t } = useI18n();
  const { toggle } = useWishlist();
  const [removing, setRemoving] = useState(false);

  async function onRemove() {
    setRemoving(true);
    try {
      await toggle(product.item_code);
    } catch {
      toast.error(t("wishlist.error"));
    } finally {
      setRemoving(false);
    }
  }

  return (
    <Card className="group overflow-hidden py-0">
      <CardContent className="p-0">
        <Link href={`/product?name=${encodeURIComponent(product.name)}`}>
          <div className="relative aspect-[3/4] overflow-hidden bg-muted">
            <ProductImage product={product} />
          </div>
        </Link>
        <div className="space-y-2 p-3">
          <Link href={`/product?name=${encodeURIComponent(product.name)}`}>
            <p className="line-clamp-2 text-sm font-medium">
              {localName(lang, product.title, product.title_hi)}
            </p>
          </Link>
          {product.price ? (
            <p className="text-sm font-bold text-primary dark:text-[var(--brand-light)]">
              {product.price.formatted}
            </p>
          ) : null}
          <CartActions product={product} />
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-muted-foreground"
            onClick={onRemove}
            disabled={removing}
          >
            {removing ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Heart className="size-3.5 fill-destructive text-destructive" />
            )}
            {t("wishlist.remove")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
