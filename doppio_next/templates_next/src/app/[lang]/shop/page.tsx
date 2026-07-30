"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownWideNarrow,
  Check,
  ChevronDown,
  IndianRupee,
  LayoutGrid,
  List,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import { FadeIn } from "@/components/motion";
import { LoginRequiredGate } from "@/components/shop/login-required-gate";
import { ProductCard, ProductRow } from "@/components/shop/product-card";
import { ProductDialog } from "@/components/shop/product-dialog";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  localName,
  useShopProducts,
  type ShopGroup,
  type ShopProduct,
} from "@/lib/shop";

const PAGE = 24;

const SORTS = {
  new: "shop.sort.new",
  name: "shop.sort.name",
  price_asc: "shop.sort.price_asc",
  price_desc: "shop.sort.price_desc",
} as const;

interface PriceRange {
  min: string;
  max: string;
}

export default function ShopPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* useSearchParams needs a Suspense boundary in static export */}
        <Suspense fallback={<ShopSkeleton />}>
          <LoginRequiredGate>
            <ShopContent />
          </LoginRequiredGate>
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

function ShopContent() {
  const { t, lang } = useI18n();
  const params = useSearchParams();
  // Group lives in React state (seeded from ?group=). Filtering must not
  // go through the Next router: the static export has no RSC payloads on
  // the Frappe server, so client navigations 404 and the filter dies.
  const [group, setGroupState] = useState(() => params.get("group") ?? "");

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("new");
  const [price, setPrice] = useState<PriceRange>({ min: "", max: "" });
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState<ShopProduct | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  // grid is the default; the visitor's choice is remembered
  const [view, setView] = useState<"grid" | "list">("grid");
  useEffect(() => {
    const saved = localStorage.getItem("gbs-shop-view");
    if (saved === "list") setView("list");
  }, []);
  function switchView(v: "grid" | "list") {
    setView(v);
    localStorage.setItem("gbs-shop-view", v);
  }

  // debounce typing → query
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  // new filter → back to first page
  useEffect(() => setLimit(PAGE), [group, query, sort, price]);

  const { data, isLoading } = useShopProducts({
    group,
    search: query,
    start: 0,
    pageLength: limit,
    sort,
    minPrice: price.min,
    maxPrice: price.max,
  });

  const groups = data?.groups ?? [];
  const activeGroup = useMemo(
    () => groups.find((g) => g.name === group),
    [groups, group]
  );
  const total = data?.total ?? 0;
  const items = data?.items ?? [];
  const filtersActive = !!group || !!price.min || !!price.max;

  function setGroup(name: string) {
    setGroupState(name);
    // keep the URL shareable without a router navigation
    const path = window.location.pathname;
    window.history.replaceState(
      null,
      "",
      name ? `${path}?group=${encodeURIComponent(name)}` : path
    );
  }

  function clearAll() {
    setSearch("");
    setPrice({ min: "", max: "" });
    setGroup("");
  }

  const sidebar = (
    <FilterSidebar
      groups={groups}
      activeGroup={group}
      onGroup={setGroup}
      price={price}
      onPrice={setPrice}
      onClear={filtersActive ? clearAll : undefined}
    />
  );

  return (
    <>
      {/* Page head */}
      <section className="border-b bg-gradient-to-br from-[var(--brand-tint)] to-transparent dark:from-[var(--brand-dark-secondary)]">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <FadeIn>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {activeGroup ? localName(lang, activeGroup.label, activeGroup.label_hi) : t("shop.title")}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {isLoading && !data
                ? t("shop.loading")
                : `${total} ${t(total === 1 ? "home.book" : "home.books")} ${
                    activeGroup ? `— ${localName(lang, activeGroup.label, activeGroup.label_hi)}` : t("shop.inshop")
                  }`}
            </p>
          </FadeIn>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-20">
        <div
          className={cn(
            "gap-8 pt-6 lg:grid",
            sidebarOpen ? "lg:grid-cols-[250px_1fr]" : "lg:grid-cols-1"
          )}
        >
          {/* Sidebar (desktop) */}
          {sidebarOpen ? (
            <aside className="hidden lg:block">
              <div className="nice-scroll sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">
                {sidebar}
              </div>
            </aside>
          ) : null}

          <div className="min-w-0">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Sidebar toggle (desktop) */}
              <Button
                variant="outline"
                size="icon"
                className="hidden lg:inline-flex"
                aria-label={sidebarOpen ? "Hide filters" : "Show filters"}
                title={sidebarOpen ? "Hide filters" : "Show filters"}
                onClick={() => setSidebarOpen((o) => !o)}
              >
                {sidebarOpen ? (
                  <PanelLeftClose className="size-4" />
                ) : (
                  <PanelLeftOpen className="size-4" />
                )}
              </Button>

              {/* Filters (mobile) */}
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="lg:hidden">
                    <SlidersHorizontal className="size-4" />
                    {t("shop.filters")}
                    {filtersActive ? (
                      <span className="size-2 rounded-full bg-primary" />
                    ) : null}
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="nice-scroll w-80 overflow-y-auto"
                >
                  <SheetHeader>
                    <SheetTitle>{t("shop.filters")}</SheetTitle>
                  </SheetHeader>
                  <div className="px-4 pb-8">{sidebar}</div>
                </SheetContent>
              </Sheet>

              <div className="relative min-w-0 flex-1 sm:max-w-xs">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("shop.search")}
                  className="pl-9"
                />
              </div>
              {/* grid / list view toggle */}
              <div className="ml-auto flex shrink-0 overflow-hidden rounded-md border">
                <Button
                  variant={view === "grid" ? "secondary" : "ghost"}
                  size="icon"
                  className="rounded-none"
                  aria-label="Grid view"
                  aria-pressed={view === "grid"}
                  onClick={() => switchView("grid")}
                >
                  <LayoutGrid className="size-4" />
                </Button>
                <Button
                  variant={view === "list" ? "secondary" : "ghost"}
                  size="icon"
                  className="rounded-none border-l"
                  aria-label="List view"
                  aria-pressed={view === "list"}
                  onClick={() => switchView("list")}
                >
                  <List className="size-4" />
                </Button>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="shrink-0">
                    <ArrowDownWideNarrow className="size-4" />
                    <span className="hidden sm:inline">{t(SORTS[sort as keyof typeof SORTS])}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {Object.entries(SORTS).map(([key, label]) => (
                    <DropdownMenuItem key={key} onClick={() => setSort(key)}>
                      <Check
                        className={cn("size-4", key !== sort && "invisible")}
                      />
                      {t(label)}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Grid */}
            {!data && isLoading ? (
              <GridSkeleton />
            ) : items.length ? (
              <>
                {view === "grid" ? (
                  <div
                    className={cn(
                      "mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3",
                      !sidebarOpen && "lg:grid-cols-4"
                    )}
                  >
                    {items.map((product) => (
                      <ProductCard
                        key={product.name}
                        product={product}
                        onSelect={setSelected}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 space-y-3">
                    {items.map((product) => (
                      <ProductRow
                        key={product.name}
                        product={product}
                        onSelect={setSelected}
                      />
                    ))}
                  </div>
                )}
                {items.length < total ? (
                  <div className="mt-10 flex justify-center">
                    <Button
                      variant="outline"
                      size="lg"
                      disabled={isLoading}
                      onClick={() => setLimit((l) => l + PAGE)}
                    >
                      {isLoading
                        ? "..."
                        : `${t("shop.loadmore")} (${total - items.length} ${t("shop.left")})`}
                    </Button>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="mt-16 text-center">
                <p className="text-lg font-medium">{t("shop.empty.title")}</p>
                <p className="mt-1 text-muted-foreground">
                  {t("shop.empty.text")}
                </p>
                <Button variant="outline" className="mt-6" onClick={clearAll}>
                  {t("shop.clearfilters")}
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>

      <ProductDialog product={selected} onClose={() => setSelected(null)} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Sidebar                                                             */
/* ------------------------------------------------------------------ */

function FilterSidebar({
  groups,
  activeGroup,
  onGroup,
  price,
  onPrice,
  onClear,
}: {
  groups: ShopGroup[];
  activeGroup: string;
  onGroup: (name: string) => void;
  price: PriceRange;
  onPrice: (range: PriceRange) => void;
  onClear?: () => void;
}) {
  const { t, lang } = useI18n();
  const [min, setMin] = useState(price.min);
  const [max, setMax] = useState(price.max);

  // keep local inputs in sync when filters are cleared elsewhere
  useEffect(() => {
    setMin(price.min);
    setMax(price.max);
  }, [price]);

  const total = groups.reduce((n, g) => n + g.count, 0);

  return (
    <div className="space-y-1">
      {onClear ? (
        <div className="flex items-center justify-between pb-2">
          <p className="text-sm font-semibold">{t("shop.filters")}</p>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-muted-foreground"
            onClick={onClear}
          >
            {t("shop.clearall")}
          </Button>
        </div>
      ) : null}

      <FilterSection
        icon={LayoutGrid}
        title={t("shop.categories")}
        defaultOpen
      >
        <ul className="nice-scroll max-h-[45vh] space-y-0.5 overflow-y-auto pr-1">
          <li>
            <GroupRow
              label={t("shop.allbooks")}
              count={total}
              active={!activeGroup}
              onClick={() => onGroup("")}
            />
          </li>
          {groups.map((g) => (
            <li key={g.name}>
              <GroupRow
                label={localName(lang, g.label, g.label_hi)}
                count={g.count}
                active={g.name === activeGroup}
                onClick={() => onGroup(g.name)}
              />
            </li>
          ))}
        </ul>
      </FilterSection>

      <FilterSection icon={IndianRupee} title={t("shop.price")} defaultOpen>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            onPrice({ min, max });
          }}
        >
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              placeholder={t("shop.min")}
              value={min}
              onChange={(e) => setMin(e.target.value)}
              className="h-8"
            />
            <span className="text-xs text-muted-foreground">
              {t("shop.to")}
            </span>
            <Input
              type="number"
              min={0}
              placeholder={t("shop.max")}
              value={max}
              onChange={(e) => setMax(e.target.value)}
              className="h-8"
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            className="w-full"
          >
            {t("shop.applyprice")}
          </Button>
        </form>
      </FilterSection>
    </div>
  );
}

function FilterSection({
  icon: Icon,
  title,
  defaultOpen,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="border-b py-1 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 py-2 text-sm font-semibold"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2">
          <Icon className="size-4 text-primary" />
          {title}
        </span>
        <ChevronDown
          className={cn(
            "size-4 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>
      <div
        className={cn(
          "overflow-hidden transition-all",
          open ? "pb-3" : "hidden"
        )}
      >
        {children}
      </div>
    </div>
  );
}

function GroupRow({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
        active
          ? "bg-primary/10 font-semibold text-primary"
          : "text-foreground/80 hover:bg-accent hover:text-foreground"
      )}
    >
      <span className="min-w-0 truncate">{label}</span>
      <span
        className={cn(
          "shrink-0 rounded-full px-1.5 text-xs tabular-nums",
          active ? "bg-primary/15" : "bg-muted text-muted-foreground"
        )}
      >
        {count}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Skeletons                                                           */
/* ------------------------------------------------------------------ */

function GridSkeleton() {
  return (
    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i}>
          <Skeleton className="aspect-[3/4] rounded-xl" />
          <Skeleton className="mt-2 h-4 w-3/4" />
          <Skeleton className="mt-1 h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}

function ShopSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-3 h-4 w-40" />
      <GridSkeleton />
    </div>
  );
}
