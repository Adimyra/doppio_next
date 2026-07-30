"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { usePathname } from "next/navigation";
import {
  Flame,
  Heart,
  Link2,
  Mail,
  Maximize2,
  MessageCircle,
  Minimize2,
  Phone,
  ShoppingCart,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  FLAG_ICON_COMPONENTS,
  pad,
  remaining,
} from "@/components/shop/deal-of-the-day";
import { AddToCart } from "@/components/shop/add-to-cart";
import { ProductImage } from "@/components/shop/product-card";
import { WishlistButton } from "@/components/shop/wishlist-button";
import { Card } from "@/components/ui/card";
import { useCart } from "@/lib/cart";
import { Link, useI18n } from "@/lib/i18n";
import { localName, useDealsOfTheDay, type DealOfTheDay } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { useWishlist } from "@/lib/wishlist";
import {
  useWebsiteSettings,
  type CustomPillIcon,
  type DealWidgetPosition,
} from "@/lib/website-settings";
import { WhatsAppIcon } from "@/components/icons/social-icons";

const PEEK_STORAGE_KEY = "gbs-deal-widget-peeked";
const PEEK_DELAY_MS = 1200;
const PEEK_DURATION_MS = 5000;

const CUSTOM_PILL_ICONS: Record<
  CustomPillIcon,
  ComponentType<{ className?: string }>
> = {
  WhatsApp: WhatsAppIcon,
  Link: Link2,
  Phone: Phone,
  Mail: Mail,
  Message: MessageCircle,
};

/** Each position anchors the container to one screen edge/corner and
 *  grows AWAY from it, so the bubble itself never moves when the
 *  popup opens — only which side (DOM order) and axis (row/col)
 *  changes. "Middle" positions pop the card out sideways (like
 *  buyhatke's edge icon stack); "Top"/"Bottom" pop it vertically. */
const POSITION_CONFIG: Record<
  DealWidgetPosition,
  {
    container: string;
    direction: "flex-col" | "flex-row";
    order: "bubble-first" | "popup-first";
    align: string;
  }
> = {
  "Top Left": {
    container: "top-5 left-5",
    direction: "flex-col",
    order: "bubble-first",
    align: "items-start",
  },
  "Top Right": {
    container: "top-5 right-5",
    direction: "flex-col",
    order: "bubble-first",
    align: "items-end",
  },
  "Top Center": {
    container: "top-5 left-1/2 -translate-x-1/2",
    direction: "flex-col",
    order: "bubble-first",
    align: "items-center",
  },
  "Middle Left": {
    // a small buffer (not a real margin) so the count badges and the
    // peek pill's expanded width never get clipped by the viewport edge
    container: "top-1/2 left-2 -translate-y-1/2",
    direction: "flex-row",
    order: "bubble-first",
    align: "items-center",
  },
  "Middle Right": {
    container: "top-1/2 right-2 -translate-y-1/2",
    direction: "flex-row",
    order: "popup-first",
    align: "items-center",
  },
  "Bottom Left": {
    container: "bottom-5 left-5",
    direction: "flex-col",
    order: "popup-first",
    align: "items-start",
  },
  "Bottom Right": {
    container: "bottom-5 right-5",
    direction: "flex-col",
    order: "popup-first",
    align: "items-end",
  },
};

/** Same lang-prefix stripping admin/layout.tsx uses — this widget
 *  renders in [lang]/layout.tsx, so it must hide itself on /admin
 *  routes rather than relying on a separate layout to opt it out. */
function useActivePath() {
  const rawPathname = usePathname() ?? "/";
  return rawPathname.replace(/^\/(en|hi)(?=\/|$)/, "") || "/";
}

/** Same small boxed-digit look as the homepage section's countdown,
 *  just scaled down to fit a thin bar row. */
function MiniCountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="flex size-5 items-center justify-center rounded bg-white/15 text-[10px] leading-none font-bold tabular-nums text-white">
        {pad(value)}
      </span>
      <span className="mt-0.5 text-[6px] leading-none tracking-wide text-white/60 uppercase">
        {label}
      </span>
    </div>
  );
}

/** One deal as a thin horizontal bar — thumbnail (doubles as the
 *  "view product" card link), title/price/countdown, wishlist and
 *  cart, all in a single row. Its own countdown so several live
 *  deals can tick independently when stacked in the same popup. */
function DealBar({
  deal,
  showWishlist,
}: {
  deal: DealOfTheDay;
  showWishlist: boolean;
}) {
  const { t, lang } = useI18n();
  const [time, setTime] = useState(() => remaining(deal.end_datetime));

  useEffect(() => {
    setTime(remaining(deal.end_datetime));
    const id = setInterval(() => setTime(remaining(deal.end_datetime)), 1000);
    return () => clearInterval(id);
  }, [deal.end_datetime]);

  if (time.expired) return null;

  const FlagIcon = FLAG_ICON_COMPONENTS[deal.flag_icon] ?? Flame;
  const productHref = `/product?name=${encodeURIComponent(deal.product.name)}`;

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-white/5 p-2.5">
      <div className="flex items-start gap-2.5">
        <Link
          href={productHref}
          className="relative aspect-[3/4] w-11 shrink-0 overflow-hidden rounded-md bg-white/10"
        >
          <ProductImage product={deal.product} />
        </Link>
        <div className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1 text-[9px] font-semibold tracking-wide text-[var(--brand-light)] uppercase">
            <FlagIcon className="size-3 shrink-0" />
            <span className="truncate">{deal.badge_text}</span>
          </span>
          <Link href={productHref}>
            <p className="truncate text-sm font-bold tracking-tight">
              {localName(lang, deal.product.title, deal.product.title_hi)}
            </p>
          </Link>
          {deal.product.price ? (
            <span className="text-sm font-bold text-[var(--brand-light)]">
              {deal.product.price.formatted}
            </span>
          ) : null}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1">
          <MiniCountdownUnit value={time.days} label={t("deal.days")} />
          <MiniCountdownUnit value={time.hours} label={t("deal.hours")} />
          <MiniCountdownUnit value={time.minutes} label={t("deal.mins")} />
          <MiniCountdownUnit value={time.seconds} label={t("deal.secs")} />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {showWishlist ? (
            <WishlistButton
              itemCode={deal.product.item_code}
              variant="ghost"
              className="size-8 text-white hover:bg-white/10 hover:text-white"
            />
          ) : null}
          <AddToCart product={deal.product} size="sm" className="w-auto px-3" />
        </div>
      </div>
    </div>
  );
}

/** Site-wide floating "Deal of the Day" launcher — a small corner
 *  bubble (position + on/off both set in AdiWebstore Settings) that
 *  peeks out once per session — with a matching toast — to catch the
 *  eye, then settles into a quiet icon. Clicking it any time opens a
 *  popup listing every currently-live deal, each with the same
 *  image/price/countdown/Add-to-Cart/Wishlist building blocks used
 *  elsewhere. Renders nothing when the setting is off, there's no
 *  live deal, or on /admin pages. */
export function DealFloatingWidget() {
  const pathname = useActivePath();
  const { t } = useI18n();
  const ws = useWebsiteSettings();
  const { deals } = useDealsOfTheDay();
  const { count: cartCount } = useCart();
  const { items: wishlistItems, loggedIn: wishlistLoggedIn } = useWishlist();
  const wishlistCount = wishlistLoggedIn ? wishlistItems.length : 0;

  const [open, setOpen] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [, setTick] = useState(0);
  const peekTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // re-check expiry every second so the widget (and the count in its
  // badge) disappears/shrinks on its own as deals run out, without a
  // page reload
  useEffect(() => {
    const id = setInterval(() => setTick((v) => v + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const liveDeals = deals.filter((d) => !remaining(d.end_datetime).expired);
  const widgetEnabled = ws ? ws.enable_deal_floating_widget !== 0 : true;
  const position: DealWidgetPosition = ws?.deal_widget_position || "Middle Right";

  // each icon is independently toggleable from AdiWebstore Settings, so
  // the widget can still show (e.g. just a cart shortcut) with no live
  // deal at all — only the Deal icon itself requires one
  const showDeal = (ws ? ws.show_deal_pill !== 0 : true) && liveDeals.length > 0;
  const showWishlist =
    (ws ? ws.show_wishlist_pill !== 0 : true) && !!ws?.enable_wishlist;
  const showCart = ws ? ws.show_cart_pill !== 0 : true;
  const showCustom = !!ws?.show_custom_pill && !!ws?.custom_pill_url;

  useEffect(() => {
    if (!showDeal) return;
    if (sessionStorage.getItem(PEEK_STORAGE_KEY)) return;
    const showTimer = setTimeout(() => {
      setPeeking(true);
      toast(
        liveDeals.length > 1
          ? `🔥 ${liveDeals.length} deals are live right now!`
          : `🔥 ${t("deal.title")}!`,
        {
          duration: 4000,
          action: {
            label: t("deal.title"),
            onClick: () => setOpen(true),
          },
        }
      );
    }, PEEK_DELAY_MS);
    const hideTimer = setTimeout(() => {
      setPeeking(false);
      sessionStorage.setItem(PEEK_STORAGE_KEY, "1");
    }, PEEK_DELAY_MS + PEEK_DURATION_MS);
    peekTimers.current = [showTimer, hideTimer];
    return () => peekTimers.current.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveDeals.length > 0]);

  // this widget lives above [lang]/layout.tsx and never unmounts on
  // its own between page transitions — close the popup explicitly
  // when the visitor navigates (e.g. after clicking through)
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const anyPillVisible = showDeal || showWishlist || showCart || showCustom;
  if (!widgetEnabled || !anyPillVisible || pathname.startsWith("/admin")) {
    return null;
  }

  const config = POSITION_CONFIG[position];

  function onDealPillClick() {
    sessionStorage.setItem(PEEK_STORAGE_KEY, "1");
    peekTimers.current.forEach(clearTimeout);
    setPeeking(false);
    setOpen((v) => !v);
  }

  // manual dismiss for the peek callout (its own close button) — same
  // "don't show again this session" bookkeeping as the auto-hide timer
  function dismissPeek() {
    peekTimers.current.forEach(clearTimeout);
    setPeeking(false);
    sessionStorage.setItem(PEEK_STORAGE_KEY, "1");
  }

  // a manual minimize/restore for the whole icon rail — separate from
  // the one-time auto "peek", this is a plain toggle the visitor can
  // use any time to tuck the icons away or bring them back
  function toggleCollapse() {
    setOpen(false);
    setCollapsed((v) => !v);
  }

  // the peek callout floats out from whichever side has open screen
  // space, so it never has to squeeze the icon rail itself
  const toastSide: "left" | "right" = position.includes("Left")
    ? "right"
    : "left";

  // a fixed "deal" glyph for the launcher pill — the badge shown once
  // the popup is open still uses each deal's own flag_icon, but the
  // collapsed pill stays a single, always-recognizable symbol rather
  // than switching icon every time the admin changes a deal's flag.
  // Always the same size-12 circle — the one-time "peek" callout is a
  // separate floating bubble (below) so it never shifts this pill or
  // any of the others in the rail when it shows up.
  const dealPill = showDeal ? (
    <div className="relative">
      <button
        type="button"
        onClick={onDealPillClick}
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-deep)] to-[var(--brand-moss)] text-white shadow-xl transition-all hover:shadow-2xl"
        aria-label={t("deal.title")}
      >
        <span className="relative flex size-5 shrink-0 items-center justify-center">
          <Tag className="size-5" />
          {!open && liveDeals.length > 1 ? (
            <span className="absolute -top-1 -right-1 flex min-w-3.5 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] leading-[14px] font-bold text-white">
              {liveDeals.length}
            </span>
          ) : null}
          {!open && liveDeals.length === 1 ? (
            <span className="absolute -top-0.5 -right-0.5 size-2 animate-pulse rounded-full bg-red-500" />
          ) : null}
        </span>
      </button>
      {peeking ? (
        <div
          className={cn(
            "absolute top-1/2 flex -translate-y-1/2 items-center gap-1.5 rounded-full bg-gradient-to-br from-[var(--brand-deep)] to-[var(--brand-moss)] py-2 pr-3 pl-3 text-sm font-semibold whitespace-nowrap text-white shadow-xl",
            toastSide === "right" ? "left-full ml-2" : "right-full mr-2"
          )}
        >
          <Tag className="size-4 shrink-0" />
          {t("deal.floating.teaser")}
          <button
            type="button"
            onClick={dismissPeek}
            aria-label="Close"
            className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-black/70 text-white shadow ring-2 ring-[var(--brand-dark-secondary)] hover:bg-black/90"
          >
            <X className="size-2.5" />
          </button>
        </div>
      ) : null}
    </div>
  ) : null;

  const wishlistPill = showWishlist ? (
    <Link
      href="/wishlist"
      className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-deep)] to-[var(--brand-moss)] text-white shadow-xl transition-all hover:shadow-2xl"
      aria-label={`Wishlist, ${wishlistCount} items`}
    >
      <Heart className="size-5" />
      {wishlistCount > 0 ? (
        <span className="absolute -top-1 -right-1 flex min-w-3.5 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] leading-[14px] font-bold text-white">
          {wishlistCount > 99 ? "99+" : wishlistCount}
        </span>
      ) : null}
    </Link>
  ) : null;

  const cartPill = showCart ? (
    <Link
      href="/cart"
      className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-deep)] to-[var(--brand-moss)] text-white shadow-xl transition-all hover:shadow-2xl"
      aria-label={`Cart, ${cartCount} items`}
    >
      <ShoppingCart className="size-5" />
      {cartCount > 0 ? (
        <span className="absolute -top-1 -right-1 flex min-w-3.5 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] leading-[14px] font-bold text-white">
          {cartCount > 99 ? "99+" : cartCount}
        </span>
      ) : null}
    </Link>
  ) : null;

  const customPillIconKey = ws?.custom_pill_icon ?? "WhatsApp";
  const CustomPillIconComponent = CUSTOM_PILL_ICONS[customPillIconKey] ?? Link2;
  const customPill = showCustom ? (
    <Link
      href={ws!.custom_pill_url!}
      target={ws!.custom_pill_url!.startsWith("http") ? "_blank" : undefined}
      rel={
        ws!.custom_pill_url!.startsWith("http")
          ? "noopener noreferrer"
          : undefined
      }
      className={cn(
        "relative flex size-12 shrink-0 items-center justify-center rounded-full text-white shadow-xl transition-all hover:shadow-2xl",
        customPillIconKey === "WhatsApp"
          ? "bg-gradient-to-br from-[#25D366] to-[#128C7E]"
          : "bg-gradient-to-br from-[var(--brand-deep)] to-[var(--brand-moss)]"
      )}
      aria-label={ws!.custom_pill_label || "Custom link"}
    >
      <CustomPillIconComponent className="size-5" />
    </Link>
  ) : null;

  // small minimize/restore handle appended to the icon rail — same
  // solid brand-gradient fill as the other pills (not a translucent
  // one) so it stays visible over any page background, light or dark
  const collapseHandle = (
    <button
      type="button"
      onClick={toggleCollapse}
      aria-label={
        collapsed ? t("deal.floating.expand") : t("deal.floating.collapse")
      }
      className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-deep)] to-[var(--brand-moss)] text-white shadow-md ring-1 ring-white/15 transition-all hover:shadow-lg hover:ring-white/30"
    >
      {collapsed ? (
        <Maximize2 className="size-3.5" />
      ) : (
        <Minimize2 className="size-3.5" />
      )}
    </button>
  );

  const bubble = collapsed ? (
    collapseHandle
  ) : (
    <div className="flex flex-col items-center gap-2">
      {dealPill}
      {wishlistPill}
      {cartPill}
      {customPill}
      {collapseHandle}
    </div>
  );

  // "Middle" positions lay the popup out beside the icon-stack bubble
  // (flex-row) instead of above/below it (flex-col), so the popup's
  // max width must also leave room for the bubble's own width + gap,
  // not just the container's edge offset, or it overflows the
  // opposite viewport edge on narrow screens.
  const popupMaxWidthClass =
    config.direction === "flex-row"
      ? "w-[min(24rem,calc(100vw-5rem))]"
      : "w-[min(24rem,calc(100vw-2.5rem))]";

  const popup = open ? (
    <Card
      className={cn(
        "max-h-[80vh] gap-2 overflow-hidden border-0 bg-gradient-to-br from-[var(--brand-deep)] to-[var(--brand-dark-secondary)] py-3 text-white shadow-2xl",
        popupMaxWidthClass
      )}
    >
      <div className="flex items-center justify-between gap-2 px-3">
        <h2 className="text-sm font-bold tracking-tight">
          {t("deal.title")}
          {liveDeals.length > 1 ? ` (${liveDeals.length})` : ""}
        </h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white"
          aria-label="Close"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="space-y-1.5 overflow-y-auto px-3 pb-1">
        {liveDeals.map((deal) => (
          <DealBar
            key={deal.name}
            deal={deal}
            showWishlist={!!ws?.enable_wishlist}
          />
        ))}
      </div>
    </Card>
  ) : null;

  return (
    // "dark" is forced here, not inherited from the site's own
    // light/dark toggle — the widget's own gradient background is
    // always the dark brand palette, so shared components that key
    // off the site theme (e.g. AddToCart's quantity stepper, colored
    // via --primary) would otherwise render invisible dark-on-dark
    // whenever a visitor is in light mode.
    <div
      className={cn(
        "dark fixed z-40 flex gap-3",
        config.container,
        config.direction,
        config.align
      )}
    >
      {config.order === "bubble-first" ? (
        <>
          {bubble}
          {popup}
        </>
      ) : (
        <>
          {popup}
          {bubble}
        </>
      )}
    </div>
  );
}
