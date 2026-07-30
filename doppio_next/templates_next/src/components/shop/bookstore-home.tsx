"use client";

import { Link } from "@/lib/i18n";
import { useState } from "react";
import { useFrappePostCall } from "frappe-react-sdk";
import {
  ArrowRight,
  BookText,
  HeartHandshake,
  Loader2,
  Sparkles,
  Truck,
} from "lucide-react";
import { toast } from "sonner";

import {
  FadeIn,
  HoverLift,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion";
import { DealOfTheDaySection } from "@/components/shop/deal-of-the-day";
import { ProductCard } from "@/components/shop/product-card";
import { ProductDialog } from "@/components/shop/product-dialog";
import { HomeSlideshow } from "@/components/shop/slideshow";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";
import { appAsset, cn } from "@/lib/utils";
import { localName, useShopHome, type ShopGroup, type ShopProduct } from "@/lib/shop";

const PROMISES = [
  { icon: BookText, title: "home.promise1.title", text: "home.promise1.text" },
  { icon: Truck, title: "home.promise2.title", text: "home.promise2.text" },
  { icon: HeartHandshake, title: "home.promise3.title", text: "home.promise3.text" },
] as const;

/** GitaBook shop homepage: ad slideshow → categories → latest books. */
export function BookstoreHome() {
  const home = useShopHome();
  const { t } = useI18n();
  const [selected, setSelected] = useState<ShopProduct | null>(null);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [extraNewArrivals, setExtraNewArrivals] = useState<ShopProduct[]>([]);
  const [loadingMoreNew, setLoadingMoreNew] = useState(false);
  const { call: fetchMoreNew } = useFrappePostCall(
    "gitabook_next.website_api.get_shop_products"
  );

  const categoryLimit = home?.category_limit || 8;
  const newArrivalsLimit = home?.new_arrivals_limit || 8;
  const sortedGroups = [...(home?.groups ?? [])].sort((a, b) => b.count - a.count);
  const visibleGroups = showAllCategories
    ? sortedGroups
    : sortedGroups.slice(0, categoryLimit);

  const newArrivals = [...(home?.products ?? []), ...extraNewArrivals];
  const canLoadMoreNew =
    home?.products_total != null && newArrivals.length < home.products_total;

  async function onLoadMoreNew() {
    setLoadingMoreNew(true);
    try {
      const res = await fetchMoreNew({
        sort: "new",
        start: newArrivals.length,
        page_length: newArrivalsLimit,
      });
      const out = res?.message ?? res;
      setExtraNewArrivals((prev) => [...prev, ...(out?.items ?? [])]);
    } catch {
      toast.error("Could not load more books");
    } finally {
      setLoadingMoreNew(false);
    }
  }

  return (
    <>
      <HomeSlideshow
        slides={home?.slides ?? []}
        style={home?.slideshow_style || "Showcase"}
        hero={home?.hero}
      />

      {/* Promise strip — one compact line per promise */}
      <section className="mx-auto max-w-6xl px-6 pt-8">
        <StaggerContainer className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PROMISES.map((promise) => (
            <StaggerItem key={promise.title}>
              <div className="group flex items-center gap-3 rounded-xl border bg-gradient-to-br from-[var(--brand-tint)]/60 to-transparent px-4 py-3 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md dark:from-[var(--brand-dark-secondary)]/40">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--brand-deep)] to-[var(--brand-moss)] shadow-sm transition-transform group-hover:scale-105">
                  <promise.icon className="size-5 text-white" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{t(promise.title)}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {t(promise.text)}
                  </p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-6 pt-14">
        <FadeIn>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t("home.categories")}
              </h2>
              <p className="mt-1 text-muted-foreground">
                {t("home.categories.sub")}
              </p>
            </div>
            <Button asChild variant="ghost" className="shrink-0">
              <Link href="/shop">
                {t("home.allbooks")}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </FadeIn>
        {home ? (
          <>
            {/* key remounts the container on every "Load more" — its
                whileInView reveal only fires once, so items appended
                afterward would otherwise stay stuck at opacity 0 */}
            <StaggerContainer
              key={visibleGroups.length}
              className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
            >
              {/* biggest categories first (AdiWebstore Settings limit) — expand to see the rest, or find them all on /shop */}
              {visibleGroups.map((group) => (
                <StaggerItem key={group.name} className="h-full">
                  <HoverLift className="h-full">
                    <CategoryCard group={group} />
                  </HoverLift>
                </StaggerItem>
              ))}
            </StaggerContainer>
            {!showAllCategories && sortedGroups.length > categoryLimit ? (
              <div className="mt-6 flex justify-center">
                <Button variant="outline" onClick={() => setShowAllCategories(true)}>
                  {t("home.loadmore")}
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
            ))}
          </div>
        )}
      </section>

      {/* Latest books */}
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-16">
        <FadeIn>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t("home.latest")}
              </h2>
              <p className="mt-1 text-muted-foreground">
                {t("home.latest.sub")}
              </p>
            </div>
            <Button asChild variant="ghost" className="shrink-0">
              <Link href="/shop">
                {t("home.viewall")}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </FadeIn>
        {home ? (
          <>
            <StaggerContainer
              key={newArrivals.length}
              className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
            >
              {newArrivals.map((product) => (
                <StaggerItem key={product.name} className="h-full">
                  <ProductCard product={product} onSelect={setSelected} />
                </StaggerItem>
              ))}
            </StaggerContainer>
            {canLoadMoreNew ? (
              <div className="mt-6 flex justify-center">
                <Button
                  variant="outline"
                  onClick={onLoadMoreNew}
                  disabled={loadingMoreNew}
                >
                  {loadingMoreNew ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}
                  {t("home.loadmore")}
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
            ))}
          </div>
        )}
      </section>

      <DealOfTheDaySection />

      {/* CTA */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-20">
        <FadeIn>
          <Card className="overflow-hidden border-0 bg-gradient-to-br from-[var(--brand-deep)] to-[var(--brand-moss)] text-white">
            <CardContent className="flex flex-col items-center gap-5 px-8 py-12 text-center">
              <Sparkles className="size-6 text-[var(--brand-light)]" />
              <h2 className="max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl">
                {t("home.cta.title")}
              </h2>
              <p className="max-w-xl text-white/80">
                {t("home.cta.text")}
              </p>
              <Button
                asChild
                size="lg"
                className="bg-white text-[var(--brand-deep)] hover:bg-white/90"
              >
                <Link href="/contact">
                  {t("home.cta.button")}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </FadeIn>
      </section>

      <ProductDialog product={selected} onClose={() => setSelected(null)} />
    </>
  );
}

function CountLabel({ count }: { count: number }) {
  const { t } = useI18n();
  return <>{t(count === 1 ? "home.book" : "home.books")}</>;
}

/** Stable default image per group (shipped with the app) — admins can
 *  still set a real image on the Item Group, which always wins. */
function defaultCategoryImage(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  return appAsset(`category-default-${(hash % 8) + 1}.jpg`);
}

function CategoryCard({ group }: { group: ShopGroup }) {
  const { lang } = useI18n();
  const label = localName(lang, group.label, group.label_hi);
  return (
    <Link
      href={`/shop?group=${encodeURIComponent(group.name)}`}
      className="group block h-full"
    >
      <Card className="h-full gap-0 overflow-hidden py-0 transition-colors group-hover:border-primary/40">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={group.image || defaultCategoryImage(group.name)}
            alt={label}
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
        <CardContent className="flex items-center justify-between gap-2 p-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{label}</p>
            <p className="text-xs text-muted-foreground">
              {group.count} <CountLabel count={group.count} />
            </p>
          </div>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
        </CardContent>
      </Card>
    </Link>
  );
}
