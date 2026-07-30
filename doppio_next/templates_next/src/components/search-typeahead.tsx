"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Search } from "lucide-react";

import { ProductImage } from "@/components/shop/product-card";
import { Input } from "@/components/ui/input";
import { Link, useI18n, useLangRouter } from "@/lib/i18n";
import { localName, useShopProducts } from "@/lib/shop";
import { cn } from "@/lib/utils";

/** Search box with instant results — starts searching as you type
 *  (title, item name, item code, category) and shows books in a
 *  dropdown. Enter / "View all" goes to the full search page. */
export function SearchTypeahead({
  className,
  inputClassName,
  onNavigate,
  autoFocus,
}: {
  className?: string;
  inputClassName?: string;
  /** called when a result is picked (e.g. close the mobile menu) */
  onNavigate?: () => void;
  autoFocus?: boolean;
}) {
  const router = useLangRouter();
  const { t, lang } = useI18n();
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  // live search: debounce keystrokes → query
  useEffect(() => {
    const timer = setTimeout(() => setTerm(q.trim()), 250);
    return () => clearTimeout(timer);
  }, [q]);

  // close when clicking anywhere outside
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const { data, isLoading } = useShopProducts({
    search: term,
    pageLength: 6,
  });
  const items = term ? (data?.items ?? []) : [];
  const total = term ? (data?.total ?? 0) : 0;

  function goToSearchPage() {
    if (!term) return;
    setOpen(false);
    onNavigate?.();
    router.push(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <div ref={boxRef} className={cn("relative", className)}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          goToSearchPage();
        }}
      >
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={t("shop.search")}
          className={cn("pl-8", inputClassName)}
          role="combobox"
          aria-expanded={open && !!term}
        />
      </form>

      {open && term ? (
        <div className="nice-scroll absolute top-full right-0 left-0 z-50 mt-1.5 max-h-96 overflow-y-auto rounded-lg border bg-popover shadow-xl">
          {items.map((product) => (
            <Link
              key={product.name}
              href={`/product?name=${encodeURIComponent(product.name)}`}
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
              className="flex items-center gap-3 border-b px-3 py-2 last:border-b-0 hover:bg-accent"
            >
              <div className="aspect-[3/4] w-8 shrink-0 overflow-hidden rounded bg-muted">
                <ProductImage product={product} />
              </div>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-sm font-medium">
                  {localName(lang, product.title, product.title_hi)}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {t("product.code")}: {product.item_code}
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-primary dark:text-[var(--brand-light)]">
                {product.price?.formatted ?? ""}
              </span>
            </Link>
          ))}

          {!items.length ? (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">
              {isLoading ? "..." : t("shop.empty.title")}
            </p>
          ) : null}

          {items.length ? (
            <button
              type="button"
              onClick={goToSearchPage}
              className="flex w-full items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium text-primary hover:bg-accent"
            >
              {t("home.viewall")} ({total})
              <ArrowRight className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
