"use client";

import { BookOpen, CheckCircle2, XCircle } from "lucide-react";

import { CartActions } from "@/components/shop/add-to-cart";
import { ShareButton } from "@/components/share-button";
import { Card, CardContent } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { localName, type ShopProduct } from "@/lib/shop";
import { useWebsiteSettings } from "@/lib/website-settings";

/** Webshop Settings -> Show Stock Availability: a colored in-stock /
 *  out-of-stock line on the card body — clearer at a glance than a
 *  small cover badge, and consistent with the product page's own
 *  stock status style. */
function StockStatus({
  product,
  className,
}: {
  product: ShopProduct;
  className?: string;
}) {
  const { t } = useI18n();
  const ws = useWebsiteSettings();
  if (!ws?.show_stock_availability || product.in_stock == null) return null;
  return (
    <p
      className={cn(
        "flex items-center gap-1 text-[11px] font-semibold",
        product.in_stock
          ? "text-green-700 dark:text-green-400"
          : "text-destructive",
        className
      )}
    >
      {product.in_stock ? (
        <CheckCircle2 className="size-3" />
      ) : (
        <XCircle className="size-3" />
      )}
      {product.in_stock ? t("product.instock") : t("product.outofstock")}
    </p>
  );
}

/** Share overlay for covers — swallows the click so the card's
 *  open-details handler doesn't fire alongside it. */
function CoverShare({
  product,
  className,
}: {
  product: ShopProduct;
  className?: string;
}) {
  return (
    <span
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className={cn("absolute top-1.5 right-1.5 z-10", className)}
    >
      <ShareButton
        product={product}
        variant="secondary"
        className="size-8 rounded-full bg-background/80 shadow-sm backdrop-blur-sm opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100"
      />
    </span>
  );
}

/** Book cover with a graceful fallback for items without an image. */
export function ProductImage({
  product,
  className,
}: {
  product: { image?: string; title: string };
  className?: string;
}) {
  return product.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={product.image}
      alt={product.title}
      loading="lazy"
      className={cn("size-full object-cover", className)}
    />
  ) : (
    <div
      className={cn(
        "flex size-full items-center justify-center bg-gradient-to-br from-[var(--brand-tint)] to-[var(--brand-light)] dark:from-[var(--brand-dark-secondary)] dark:to-[var(--brand-dark-accent)]",
        className
      )}
    >
      <BookOpen className="size-10 text-[var(--brand-moss)] opacity-60" />
    </div>
  );
}

/** One book in a shop grid — cover, group, Hindi title, price and
 *  an add-to-cart control. Clicking anywhere else opens the detail. */
export function ProductCard({
  product,
  onSelect,
}: {
  product: ShopProduct;
  onSelect?: (product: ShopProduct) => void;
}) {
  const { t, lang } = useI18n();
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(product)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect?.(product);
        }
      }}
      className="group block h-full w-full cursor-pointer text-left"
      aria-label={product.title}
    >
      <Card className="h-full gap-0 overflow-hidden py-0 transition-all duration-300 group-hover:-translate-y-1 group-hover:border-primary/40 group-hover:shadow-lg">
        <div className="relative aspect-[3/4] overflow-hidden bg-muted">
          <ProductImage
            product={product}
            className="transition-transform duration-500 group-hover:scale-105"
          />
          <CoverShare product={product} />
        </div>
        <CardContent className="flex flex-1 flex-col gap-1 p-3">
          {product.item_group ? (
            <p className="truncate text-[11px] font-medium tracking-wide text-[var(--brand-moss)] uppercase dark:text-[var(--brand-dark-muted-fg)]">
              {localName(lang, product.item_group, product.item_group_hi)}
            </p>
          ) : null}
          <p className="line-clamp-2 text-sm leading-snug font-medium">
            {localName(lang, product.title, product.title_hi)}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {t("product.code")}: {product.item_code}
          </p>
          <StockStatus product={product} />
          <p className="pt-1 text-base font-bold text-primary dark:text-[var(--brand-light)]">
            {product.price ? (
              product.price.formatted
            ) : (
              <span className="text-sm font-medium text-muted-foreground">
                {t("product.priceonrequest")}
              </span>
            )}
          </p>
          <div className="mt-auto pt-2">
            <CartActions product={product} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** One book as a horizontal row — the shop's list view. */
export function ProductRow({
  product,
  onSelect,
}: {
  product: ShopProduct;
  onSelect?: (product: ShopProduct) => void;
}) {
  const { t, lang } = useI18n();
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(product)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect?.(product);
        }
      }}
      className="group block w-full cursor-pointer text-left"
      aria-label={product.title}
    >
      <Card className="py-0 transition-all duration-300 group-hover:border-primary/40 group-hover:shadow-md">
        <CardContent className="flex gap-4 p-3 sm:p-4">
          <div className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-md bg-muted sm:w-24">
            <ProductImage
              product={product}
              className="transition-transform duration-500 group-hover:scale-105"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            {product.item_group ? (
              <p className="truncate text-[11px] font-medium tracking-wide text-[var(--brand-moss)] uppercase dark:text-[var(--brand-dark-muted-fg)]">
                {localName(lang, product.item_group, product.item_group_hi)}
              </p>
            ) : null}
            <p className="line-clamp-2 leading-snug font-medium">
              {localName(lang, product.title, product.title_hi)}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {t("product.code")}: {product.item_code}
            </p>
            <StockStatus product={product} className="mt-0.5" />
            {product.short_description ? (
              <p className="mt-1 hidden text-sm text-muted-foreground sm:line-clamp-2">
                {product.short_description}
              </p>
            ) : null}
            <p className="mt-auto pt-1 text-base font-bold text-primary dark:text-[var(--brand-light)]">
              {product.price ? (
                product.price.formatted
              ) : (
                <span className="text-sm font-medium text-muted-foreground">
                  {t("product.priceonrequest")}
                </span>
              )}
            </p>
          </div>
          <div className="flex w-36 shrink-0 flex-col justify-center gap-2 sm:w-44">
            <CartActions product={product} />
            <span
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className="self-end"
            >
              <ShareButton
                product={product}
                variant="ghost"
                className="size-8 text-muted-foreground"
              />
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
