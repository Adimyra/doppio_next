"use client";

import { Suspense, useMemo } from "react";
import { Link, useI18n, useLangRouter } from "@/lib/i18n";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Download,
  Mail,
  Package,
  Tag,
  XCircle,
} from "lucide-react";

import { FadeIn } from "@/components/motion";
import { ShareButton } from "@/components/share-button";
import { CartActions } from "@/components/shop/add-to-cart";
import { LoginRequiredGate } from "@/components/shop/login-required-gate";
import { ProductCard } from "@/components/shop/product-card";
import { ProductGallery } from "@/components/shop/product-gallery";
import { ProductReviews } from "@/components/shop/product-reviews";
import { WishlistButton } from "@/components/shop/wishlist-button";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  localName,
  useShopProduct,
  useShopProducts,
  type ShopProduct,
} from "@/lib/shop";
import { cn } from "@/lib/utils";
import { useWebsiteSettings } from "@/lib/website-settings";

export default function ProductPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* useSearchParams needs a Suspense boundary in static export */}
        <Suspense fallback={<ProductSkeleton />}>
          <LoginRequiredGate>
            <ProductContent />
          </LoginRequiredGate>
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

function ProductContent() {
  const { t, lang } = useI18n();
  const router = useLangRouter();
  const params = useSearchParams();
  const name = params.get("name");
  const detail = useShopProduct(name);
  const ws = useWebsiteSettings();

  // related books from the same category
  const { data: related } = useShopProducts({
    group: detail?.item_group ?? "",
    pageLength: 5,
  });
  const relatedItems = useMemo(
    () =>
      (related?.items ?? [])
        .filter((p) => p.name !== detail?.name)
        .slice(0, 4),
    [related, detail]
  );

  if (!name) return <NotFound />;
  if (!detail) return <ProductSkeleton />;

  const images = detail.images?.length
    ? detail.images
    : detail.image
      ? [detail.image]
      : [];

  return (
    <>
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="mx-auto flex w-full max-w-6xl items-center gap-1.5 overflow-x-auto px-6 pt-6 text-sm whitespace-nowrap text-muted-foreground"
      >
        <Link href="/" className="hover:text-foreground hover:underline">
          {t("nav.home")}
        </Link>
        <ChevronRight className="size-3.5 shrink-0" />
        <Link href="/shop" className="hover:text-foreground hover:underline">
          {t("nav.shop")}
        </Link>
        {detail.item_group ? (
          <>
            <ChevronRight className="size-3.5 shrink-0" />
            <Link
              href={`/shop?group=${encodeURIComponent(detail.item_group)}`}
              className="hover:text-foreground hover:underline"
            >
              {localName(lang, detail.item_group, detail.item_group_hi)}
            </Link>
          </>
        ) : null}
        <ChevronRight className="size-3.5 shrink-0" />
        <span className="truncate text-foreground">
          {localName(lang, detail.title, detail.title_hi)}
        </span>
      </nav>

      <section className="mx-auto w-full max-w-6xl px-6 py-8">
        <FadeIn>
          <div className="grid gap-8 md:grid-cols-[minmax(280px,380px)_1fr] lg:gap-12">
            <ProductGallery images={images} title={detail.title} />

            <div className="min-w-0">
              {detail.item_group ? (
                <Badge variant="secondary" className="mb-2">
                  <Tag className="size-3" />
                  {localName(lang, detail.item_group, detail.item_group_hi)}
                </Badge>
              ) : null}
              <h1 className="text-2xl font-bold tracking-tight break-words sm:text-3xl">
                {localName(lang, detail.title, detail.title_hi)}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("product.code")}: {detail.item_code}
              </p>

              <p className="mt-4 text-3xl font-bold text-primary dark:text-[var(--brand-light)]">
                {detail.price ? (
                  <>
                    {detail.price.formatted}
                    {detail.uom ? (
                      <span className="ml-1 text-base font-normal text-muted-foreground">
                        / {detail.uom}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span className="text-lg font-medium text-muted-foreground">
                    {t("product.priceonrequest")}
                  </span>
                )}
              </p>

              {/* Webshop Settings -> Show Stock Availability / Quantity */}
              {ws?.show_stock_availability ? (
                <p
                  className={cn(
                    "mt-2 flex items-center gap-1.5 text-sm font-medium",
                    detail.in_stock
                      ? "text-green-700 dark:text-green-400"
                      : "text-destructive"
                  )}
                >
                  {detail.in_stock ? (
                    <CheckCircle2 className="size-4" />
                  ) : (
                    <XCircle className="size-4" />
                  )}
                  {detail.in_stock ? t("product.instock") : t("product.outofstock")}
                  {detail.in_stock && ws?.show_quantity_in_website ? (
                    <span className="font-normal text-muted-foreground">
                      · {t("product.stockqty").replace("{0}", String(detail.stock_qty ?? 0))}
                    </span>
                  ) : null}
                </p>
              ) : null}

              <div className="mt-6 flex max-w-md items-start gap-2">
                <div className="min-w-0 flex-1">
                  {detail.price ? (
                    <CartActions product={detail} size="lg" />
                  ) : (
                    <Button asChild size="lg" className="w-full">
                      <Link href="/contact">
                        {t("product.enquire")}
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                  )}
                </div>
                {ws?.enable_wishlist ? (
                  <WishlistButton
                    itemCode={detail.item_code}
                    variant="outline"
                    className="size-11 shrink-0"
                  />
                ) : null}
                <ShareButton
                  product={detail}
                  variant="outline"
                  className="size-11 shrink-0"
                />
              </div>

              {/* Webshop Settings -> Show Contact Us Button (independent
                  of the price-on-request fallback above) */}
              {ws?.show_contact_us_button ? (
                <Button asChild variant="link" className="mt-2 h-auto px-0">
                  <Link href="/contact">
                    <Mail className="size-3.5" />
                    {t("product.contactus")}
                  </Link>
                </Button>
              ) : null}

              <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Package className="size-4 text-primary" />
                {t("product.shipnote")}
              </p>

              {detail.description ? (
                <>
                  <Separator className="my-6" />
                  <h2 className="text-lg font-semibold">
                    {t("product.about")}
                  </h2>
                  <div
                    className="prose prose-sm dark:prose-invert mt-3 max-w-none min-w-0 text-muted-foreground [&_*]:!bg-transparent"
                    // trusted content: written by site managers in Desk
                    dangerouslySetInnerHTML={{ __html: detail.description }}
                  />
                </>
              ) : null}

              {/* Webshop Settings -> Show Attachments */}
              {ws?.show_attachments && detail.attachments?.length ? (
                <>
                  <Separator className="my-6" />
                  <h2 className="text-lg font-semibold">
                    {t("product.attachments")}
                  </h2>
                  <ul className="mt-3 space-y-2">
                    {detail.attachments.map((f) => (
                      <li key={f.file_url}>
                        <a
                          href={f.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                        >
                          <Download className="size-4" />
                          {f.file_name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </div>
        </FadeIn>
      </section>

      {/* Webshop Settings -> Enable Reviews */}
      {ws?.enable_reviews ? (
        <section className="mx-auto w-full max-w-6xl px-6 pb-4">
          <Separator className="mb-8" />
          <ProductReviews webItem={detail.name} />
        </section>
      ) : null}

      {/* Related books — Webshop Settings -> Enable Recommendations */}
      {ws?.enable_recommendations && relatedItems.length ? (
        <section className="mx-auto w-full max-w-6xl px-6 pt-4 pb-20">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              {t("product.related")}
            </h2>
            <Button asChild variant="ghost" className="shrink-0">
              <Link
                href={`/shop?group=${encodeURIComponent(
                  detail.item_group ?? ""
                )}`}
              >
                {t("home.viewall")}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {relatedItems.map((product) => (
              <ProductCard
                key={product.name}
                product={product}
                onSelect={(p: ShopProduct) =>
                  router.push(`/product?name=${encodeURIComponent(p.name)}`)
                }
              />
            ))}
          </div>
        </section>
      ) : (
        <div className="pb-12" />
      )}
    </>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <Skeleton className="h-4 w-64" />
      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(280px,380px)_1fr] lg:gap-12">
        <Skeleton className="aspect-[3/4] rounded-xl" />
        <div>
          <Skeleton className="h-5 w-28" />
          <Skeleton className="mt-3 h-9 w-3/4" />
          <Skeleton className="mt-5 h-8 w-32" />
          <Skeleton className="mt-6 h-11 w-full max-w-sm" />
          <div className="mt-8 space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </div>
    </div>
  );
}

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <p className="text-lg font-medium">{t("product.notfound")}</p>
      <p className="mt-2 text-muted-foreground">
        {t("product.notfoundtext")}
      </p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/shop">
          {t("slide.browse")}
          <ArrowRight className="size-4" />
        </Link>
      </Button>
    </div>
  );
}
