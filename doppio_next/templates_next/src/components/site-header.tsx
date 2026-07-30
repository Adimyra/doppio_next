"use client";

import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/i18n";
import { usePathname } from "next/navigation";
import { useFrappeAuth, useFrappePostCall } from "frappe-react-sdk";
import { toast } from "sonner";
import {
  CheckCircle2,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Search,
  ShoppingCart,
  UserRound,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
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
import { LogoutConfirmDialog } from "@/components/logout-dialog";
import { SearchTypeahead } from "@/components/search-typeahead";
import { ModeToggle } from "@/components/theme-provider";
import {
  SOCIAL_ICON_COMPONENTS,
  SOCIAL_ICON_COLORS,
} from "@/components/icons/social-icons";
import { useCart } from "@/lib/cart";
import {
  LanguageSwitcher,
  useI18n,
  type DictKey,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useWishlist } from "@/lib/wishlist";
import {
  brandImage,
  resolveItemUrl,
  useSessionUser,
  useWebsiteSettings,
  type TopBarItem,
} from "@/lib/website-settings";

/** Fallback nav used until Website Settings load (or when empty).
 *  Labels are dictionary keys, translated at render time. */
const DEFAULT_NAV: (TopBarItem & { labelKey?: DictKey })[] = [
  { label: "Home", labelKey: "nav.home", url: "/" },
  { label: "Shop", labelKey: "nav.shop", url: "/shop" },
  { label: "About", labelKey: "nav.about", url: "/about" },
  { label: "Contact", labelKey: "nav.contact", url: "/contact" },
];

function ItemAnchor({
  item,
  className,
  children,
}: {
  item: TopBarItem;
  className?: string;
  children: React.ReactNode;
}) {
  const { href, external } = resolveItemUrl(item.url);
  return external ? (
    <a
      href={href}
      className={className}
      target={item.open_in_new_tab ? "_blank" : undefined}
      rel={item.open_in_new_tab ? "noopener noreferrer" : undefined}
    >
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function NavDropdown({
  item,
  childItems,
  className,
}: {
  item: TopBarItem;
  childItems: TopBarItem[];
  className?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={className}>
          {item.label}
          <ChevronDown className="size-3.5 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {childItems.map((child) => (
          <DropdownMenuItem key={child.label} asChild>
            <ItemAnchor item={child}>{child.label}</ItemAnchor>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Hamburger menu for small screens — nav links + search. */
function MobileMenu({
  items,
  triggerClassName,
  showWishlist,
  cta,
}: {
  items: TopBarItem[];
  triggerClassName?: string;
  /** Wishlist lives here instead of the top bar on small screens —
   *  keeps the navbar's icon cluster from crowding/overlapping the
   *  logo on narrow phones. */
  showWishlist?: boolean;
  /** Website Settings "Call to Action" — same deal: an arbitrary-
   *  length label + button don't reliably fit the top bar on mobile,
   *  so it's reachable from here instead below ~640px. */
  cta?: { label: string; url: string };
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("sm:hidden", triggerClassName)}
          aria-label={t("nav.menu")}
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72">
        <SheetHeader>
          <SheetTitle>{t("nav.menu")}</SheetTitle>
        </SheetHeader>
        <div className="space-y-3 px-4">
          <SearchTypeahead onNavigate={() => setOpen(false)} />
          <LanguageSwitcher className="w-fit" />
        </div>
        <nav className="grid gap-1 px-4 pb-3">
          {items.map((item) => (
            <div key={item.label} onClick={() => setOpen(false)}>
              <ItemAnchor
                item={item}
                className="block rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent"
              >
                {item.label}
              </ItemAnchor>
            </div>
          ))}
          {showWishlist ? (
            <Link
              href="/wishlist"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent"
            >
              <Heart className="size-4" />
              {t("nav.wishlist")}
            </Link>
          ) : null}
        </nav>
        {cta ? (
          <div className="px-4 pb-6">
            <Button
              asChild
              size="sm"
              className="w-full"
              onClick={() => setOpen(false)}
            >
              {/^https?:\/\//.test(cta.url) ? (
                <a href={cta.url} target="_blank" rel="noopener noreferrer">
                  {cta.label}
                </a>
              ) : (
                <Link href={resolveItemUrl(cta.url).href}>{cta.label}</Link>
              )}
            </Button>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function CartButton({ className }: { className?: string }) {
  const { count } = useCart();
  return (
    <Button asChild variant="ghost" size="icon" className={cn("relative", className)}>
      <Link href="/cart" aria-label={`Cart, ${count} items`}>
        <ShoppingCart className="size-4" />
        {count > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}

/** Webshop Settings -> Enable Wishlist: navbar heart icon + count. */
function WishlistButtonNav({ className }: { className?: string }) {
  const { items, loggedIn } = useWishlist();
  const count = loggedIn ? items.length : 0;
  return (
    <Button asChild variant="ghost" size="icon" className={cn("relative", className)}>
      <Link href="/wishlist" aria-label={`Wishlist, ${count} items`}>
        <Heart className="size-4" />
        {count > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}

function UserMenu({
  ghostClassName,
  darkSurface,
}: {
  ghostClassName?: string;
  darkSurface?: boolean;
}) {
  const { t } = useI18n();
  const { sessionUser } = useSessionUser();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const initial = (sessionUser?.full_name ?? sessionUser?.user ?? "?")
    .slice(0, 1)
    .toUpperCase();

  return (
    <>
    <LogoutConfirmDialog open={confirmLogout} onOpenChange={setConfirmLogout} />
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn("rounded-full", ghostClassName)}
          size="icon"
        >
          <Avatar className="size-8">
            {sessionUser?.user_image ? (
              <AvatarImage
                src={sessionUser.user_image}
                alt={sessionUser.full_name ?? ""}
              />
            ) : null}
            <AvatarFallback
              className={
                darkSurface
                  ? "bg-white/20 text-white"
                  : "bg-primary/10 text-primary"
              }
            >
              {initial}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <span className="block truncate">{sessionUser?.full_name}</span>
          <span className="block truncate text-xs font-normal text-muted-foreground">
            {sessionUser?.user}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/my-account">
            <UserRound className="size-4" />
            {t("account.title")}
          </Link>
        </DropdownMenuItem>
        {sessionUser?.desk_access ? (
          <>
            <DropdownMenuItem asChild>
              <Link href="/admin">
                <LayoutDashboard className="size-4" />
                {t("nav.adminpanel")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              {/* Frappe Desk lives outside the SPA basePath */}
              <a href="/app">
                <LayoutDashboard className="size-4" />
                {t("nav.desk")}
              </a>
            </DropdownMenuItem>
          </>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => setConfirmLogout(true)}>
          <LogOut className="size-4" />
          {t("nav.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    </>
  );
}

/** Icon-only search for the tight sm–lg range, where the nav links and
 *  a full search box don't both fit without clashing. Tap the icon to
 *  expand a floating input (positioned absolute so it overlays rather
 *  than fighting the nav pills for flex space); tap outside to close. */
function CompactSearch({
  className,
  navGhost,
}: {
  className?: string;
  navGhost: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      {open ? (
        <div className="absolute top-1/2 right-0 z-50 w-[min(80vw,20rem)] -translate-y-1/2">
          <SearchTypeahead
            autoFocus
            onNavigate={() => setOpen(false)}
            inputClassName="h-8 text-sm bg-background text-foreground"
          />
        </div>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={navGhost}
          aria-label={t("shop.search")}
          onClick={() => setOpen(true)}
        >
          <Search className="size-4" />
        </Button>
      )}
    </div>
  );
}

export function SiteHeader() {
  const rawPathname = usePathname() ?? "/";
  // strip the language segment so active-link matching keeps working
  const pathname = rawPathname.replace(/^\/(en|hi)(?=\/|$)/, "") || "/";
  const { t } = useI18n();
  const { currentUser, isLoading } = useFrappeAuth();
  const ws = useWebsiteSettings();

  const items = (
    ws?.top_bar_items?.length ? ws.top_bar_items : DEFAULT_NAV
  ).map((item) => ({
    ...item,
    label:
      "labelKey" in item && item.labelKey
        ? t(item.labelKey as DictKey)
        : item.label,
  }));
  const topLevel = items.filter((item) => !item.parent_label);
  const childrenOf = (label: string) =>
    items.filter((item) => item.parent_label === label);

  // Navbar Logo overrides Brand Image / App Logo for the navbar only —
  // everywhere else (footer, admin sidebar) keeps using brandImage(ws).
  const logo = ws?.navbar_logo || brandImage(ws);

  // Custom navbar background from Adi Settings (Plain color / Gradient)
  const navbarBg =
    ws?.navbar_style === "Plain" && ws.navbar_color
      ? { background: ws.navbar_color }
      : ws?.navbar_style === "Gradient" &&
          ws.navbar_gradient_from &&
          ws.navbar_gradient_to
        ? {
            background: `linear-gradient(90deg, ${ws.navbar_gradient_from}, ${ws.navbar_gradient_to})`,
          }
        : undefined;
  const darkText = ws?.navbar_text === "Dark";
  // No admin override (Adi Settings → Navbar Style = Default) → Dark
  // Navbar in Light Mode decides the fallback: the deep brand maroon
  // (same as the emails/hero — a gold/metallic logo needs a dark,
  // saturated backing to read clearly) unless turned off, in which
  // case the original light cream navbar is used.
  const navbarDarkDefault = ws?.navbar_dark_bg !== 0;
  const isDarkSurface = navbarBg ? !darkText : navbarDarkDefault;
  const navGhost = isDarkSurface
    ? "text-white hover:bg-white/15 hover:text-white"
    : "text-[var(--brand-deep)] hover:bg-black/10 hover:text-[var(--brand-deep)]";
  const navActive = isDarkSurface ? "bg-white/20" : "bg-black/10";
  // Login/Signup/CTA buttons need their own contrast fix on a dark
  // navbar — --primary is the same maroon as the bg in light mode.
  const ctaOnDark = isDarkSurface
    ? "bg-[var(--brand-moss)] text-white hover:bg-[var(--brand-soft)]"
    : "";
  const outlineOnDark = isDarkSurface
    ? "border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
    : "";

  return (
    <>
      {ws?.banner_html ? (
        <div
          className="border-b bg-secondary/60 px-6 py-2 text-center text-sm [&_a]:text-primary [&_a]:underline"
          // Website Settings "Banner HTML" (site managers only)
          dangerouslySetInnerHTML={{ __html: ws.banner_html }}
        />
      ) : null}
    <header
      style={
        navbarBg ??
        (navbarDarkDefault
          ? {
              backgroundImage:
                "linear-gradient(to bottom, var(--brand-deep), var(--brand-dark-secondary))",
            }
          : undefined)
      }
      className={cn(
        "sticky top-0 z-40 border-b",
        navbarBg
          ? darkText
            ? "border-black/10 text-[var(--brand-deep)]"
            : "border-white/15 text-white"
          : navbarDarkDefault
            ? "border-black/20 text-white"
            : "bg-[var(--brand-tint)]/90 backdrop-blur dark:bg-background/80"
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-6">
          <MobileMenu
            items={topLevel}
            triggerClassName={navGhost}
            showWishlist={!!ws?.enable_wishlist}
            cta={
              ws?.call_to_action && ws?.call_to_action_url
                ? { label: ws.call_to_action, url: ws.call_to_action_url }
                : undefined
            }
          />
          <Link href="/" className="flex shrink-0 items-center gap-2">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logo}
                alt={ws?.app_name || "gbs"}
                className="h-6 w-auto max-w-[104px] object-contain sm:h-8 sm:max-w-none lg:h-9"
              />
            ) : (
              <span className="text-lg font-semibold">
                {ws?.app_name || "gbs"}
              </span>
            )}
          </Link>
          <nav className="hidden items-center gap-1 sm:flex">
            {topLevel.map((item) => {
              const kids = childrenOf(item.label);
              return kids.length ? (
                <NavDropdown
                  key={item.label}
                  item={item}
                  childItems={kids}
                  className={navGhost}
                />
              ) : (
                <Button
                  key={item.label}
                  asChild
                  variant="ghost"
                  size="sm"
                  className={cn(
                    navGhost,
                    pathname === resolveItemUrl(item.url).href && navActive
                  )}
                >
                  <ItemAnchor item={item}>{item.label}</ItemAnchor>
                </Button>
              );
            })}
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {ws?.navbar_search ? (
            <>
              {/* tight sm–lg range: icon only, expands on click, so it
                  never fights the nav pills for space */}
              <CompactSearch
                className="hidden sm:flex lg:hidden"
                navGhost={navGhost}
              />
              {/* plenty of room from lg up: full inline search box */}
              <SearchTypeahead
                className="hidden w-56 lg:block"
                inputClassName="h-8 text-sm"
              />
            </>
          ) : null}
          {/* AdiWebstore Settings → Show Language Switcher */}
          {ws?.show_language_switcher !== 0 ? (
            <LanguageSwitcher className="hidden sm:flex" />
          ) : null}
          {/* Webshop Settings → Enable Wishlist — hidden below sm; the
              MobileMenu sheet carries it there instead so the icon
              cluster doesn't crowd/overlap the logo on narrow phones */}
          {ws?.enable_wishlist ? (
            <WishlistButtonNav className={cn(navGhost, "hidden sm:inline-flex")} />
          ) : null}
          {/* AdiWebstore Settings → Show Cart Icon in Navbar */}
          {ws?.show_cart_icon !== 0 ? (
            <CartButton className={navGhost} />
          ) : null}
          <ModeToggle className={navGhost} />
          {ws?.call_to_action && ws?.call_to_action_url ? (
            // hidden below sm — an arbitrary-length label doesn't
            // reliably fit the top bar on mobile; MobileMenu carries
            // it there instead, always reachable via the hamburger
            <Button
              asChild
              size="sm"
              className={cn("hidden sm:inline-flex", ctaOnDark)}
            >
              {/^https?:\/\//.test(ws.call_to_action_url) ? (
                <a
                  href={ws.call_to_action_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {ws.call_to_action}
                </a>
              ) : (
                <Link href={resolveItemUrl(ws.call_to_action_url).href}>
                  {ws.call_to_action}
                </Link>
              )}
            </Button>
          ) : null}
          {isLoading ? (
            <Skeleton
              className={cn(
                "size-8 rounded-full",
                isDarkSurface && "bg-white/20"
              )}
            />
          ) : currentUser ? (
            <UserMenu ghostClassName={navGhost} darkSurface={isDarkSurface} />
          ) : (
            <>
              {!ws?.hide_login ? (
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className={outlineOnDark}
                >
                  <Link href="/login">{t("nav.login")}</Link>
                </Button>
              ) : null}
              {ws && !ws.disable_signup && !ws.hide_login ? (
                <Button asChild size="sm" className={ctaOnDark}>
                  <Link href="/login#signup">{t("nav.signup")}</Link>
                </Button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </header>
    </>
  );
}

const NEWSLETTER_KEY = "gbs-newsletter-email";

/** Newsletter band across the top of the footer. Remembers a successful
 *  signup in localStorage, so returning visitors see a "subscribed"
 *  confirmation instead of the form — with a way to use another email. */
function NewsletterBand({ dark }: { dark: boolean }) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [subscribedAs, setSubscribedAs] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { call: subscribe } = useFrappePostCall(
    "gitabook_next.website_api.subscribe"
  );

  useEffect(() => {
    setSubscribedAs(localStorage.getItem(NEWSLETTER_KEY));
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await subscribe({ email });
      toast.success(res?.message || t("newsletter.thanks"));
      localStorage.setItem(NEWSLETTER_KEY, email);
      setSubscribedAs(email);
      setEmail("");
    } catch {
      toast.error(t("newsletter.fail"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={cn("border-b", dark ? "border-white/10" : "")}>
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "mt-0.5 hidden size-10 shrink-0 items-center justify-center rounded-full sm:flex",
              dark
                ? "bg-white/10 text-[var(--brand-light)]"
                : "bg-primary/10 text-primary"
            )}
          >
            <Mail className="size-5" />
          </span>
          <div>
            <p
              className={cn(
                "text-base font-semibold",
                dark ? "text-white" : ""
              )}
            >
              {t("newsletter.title")}
            </p>
            <p
              className={cn(
                "mt-0.5 text-sm",
                dark ? "text-white/60" : "text-muted-foreground"
              )}
            >
              {t("newsletter.text")}
            </p>
          </div>
        </div>
        {subscribedAs ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-background px-4 py-3 text-foreground shadow-sm">
            <span className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="size-4 text-green-600" />
              {t("newsletter.subscribed")}
            </span>
            <span className="max-w-56 truncate text-xs text-muted-foreground">
              {subscribedAs}
            </span>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(NEWSLETTER_KEY);
                setSubscribedAs(null);
              }}
              className="text-xs text-primary hover:underline"
            >
              {t("newsletter.change")}
            </button>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row"
          >
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-10 bg-background text-foreground sm:w-64"
            />
            <Button
              type="submit"
              className={cn(
                "h-10",
                dark &&
                  "bg-[var(--brand-moss)] text-white hover:bg-[var(--brand-soft)]"
              )}
              disabled={submitting}
            >
              {submitting ? "..." : t("newsletter.subscribe")}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export function SiteFooter() {
  const { t } = useI18n();
  const ws = useWebsiteSettings();
  const logo = ws?.footer_logo || brandImage(ws);
  const footerItems = ws?.footer_items ?? [];
  const year = new Date().getFullYear();

  // Group by parent_label: parents (or loose links) become columns —
  // a parent label is a heading, never a link.
  const childrenOf = (label: string) =>
    footerItems.filter((item) => item.parent_label === label);
  const groups = footerItems
    .filter((item) => !item.parent_label && childrenOf(item.label).length)
    .map((item) => ({ heading: item.label, links: childrenOf(item.label) }));
  const loose = footerItems.filter(
    (item) => !item.parent_label && !childrenOf(item.label).length && item.url
  );
  const columns = [
    ...groups,
    ...(loose.length ? [{ heading: t("footer.links"), links: loose }] : []),
  ];
  const fallbackColumns = [
    {
      heading: t("footer.links"),
      links: [
        { label: t("nav.home"), url: "/" },
        { label: t("nav.about"), url: "/about" },
        { label: t("nav.contact"), url: "/contact" },
      ] as TopBarItem[],
    },
  ];

  // Footer signup = newsletter subscribers (Email Group "Website")
  const showNewsletter = !!ws && !ws.hide_footer_signup;

  // Footer Background Color always wins when set; otherwise Dark
  // Footer in Light Mode (on by default) picks the deep brand gradient,
  // matching the navbar — turn it off for the original light footer.
  const footerDarkDefault = ws?.footer_dark_bg !== 0;
  const footerIsDark = !!ws?.footer_color || footerDarkDefault;
  const footerStyle = ws?.footer_color
    ? { background: ws.footer_color }
    : footerDarkDefault
      ? {
          backgroundImage:
            "linear-gradient(to bottom, var(--brand-dark-secondary), var(--brand-dark-bg))",
        }
      : undefined;

  const muted = footerIsDark ? "text-white/60" : "text-muted-foreground";
  const heading = footerIsDark
    ? "text-white/50"
    : "text-foreground/70";
  const linkText = footerIsDark ? "text-white/70" : "text-muted-foreground";
  const linkHover = footerIsDark
    ? "hover:text-[var(--brand-light)]"
    : "hover:text-primary";
  const accent = footerIsDark ? "text-[var(--brand-light)]" : "text-primary";
  const brandGradient = footerIsDark
    ? "from-[var(--brand-light)] to-[var(--brand-moss)]"
    : "from-[var(--brand-deep)] to-[var(--brand-moss)] dark:from-[var(--brand-light)] dark:to-[var(--brand-moss)]";

  return (
    <footer
      className={cn(
        "border-t",
        footerIsDark
          ? "border-black/20 text-white"
          : "border-[var(--brand-light)]/40 bg-[var(--brand-light)]/30 dark:border-border dark:bg-secondary/40"
      )}
      style={footerStyle}
    >
      {showNewsletter ? <NewsletterBand dark={footerIsDark} /> : null}
      <div className="mx-auto grid max-w-6xl gap-x-8 gap-y-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href="/" className="inline-flex items-center gap-3">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logo}
                alt={ws?.app_name || "gbs"}
                className="h-9"
              />
            ) : null}
            {!ws?.hide_footer_app_name ? (
              <span
                className={cn(
                  "bg-gradient-to-r bg-clip-text text-xl font-bold tracking-tight text-transparent capitalize",
                  brandGradient
                )}
              >
                {ws?.app_name || "gbs"}
              </span>
            ) : null}
          </Link>
          {ws?.address ? (
            <div
              className={cn(
                "mt-4 max-w-xs text-sm leading-relaxed whitespace-pre-line [&_a]:underline",
                muted
              )}
              // Website Settings "Address" is sanitized rich text from the site
              dangerouslySetInnerHTML={{ __html: ws.address }}
            />
          ) : (
            <p className={cn("mt-4 max-w-xs text-sm leading-relaxed", muted)}>
              Built on Frappe with Next.js, Tailwind CSS and shadcn/ui.
            </p>
          )}
          {ws?.social_links?.length ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {ws.social_links.map((link, i) => {
                const Icon = SOCIAL_ICON_COMPONENTS[link.platform];
                const color = SOCIAL_ICON_COLORS[link.platform];
                return (
                  <a
                    key={`${link.platform}-${i}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={link.platform}
                    className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg shadow-sm transition-transform hover:scale-105"
                    style={
                      link.custom_icon
                        ? { backgroundColor: "var(--background)" }
                        : { backgroundColor: color || "var(--primary)" }
                    }
                  >
                    {link.custom_icon ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={link.custom_icon}
                        alt={link.platform}
                        className="size-full object-contain p-1.5"
                      />
                    ) : (
                      <Icon className="size-4 text-white" />
                    )}
                  </a>
                );
              })}
            </div>
          ) : null}
        </div>

        {(columns.length ? columns : fallbackColumns).map((column) => (
          <div key={column.heading}>
            <h3
              className={cn(
                "text-xs font-semibold tracking-wider uppercase",
                heading
              )}
            >
              {column.heading}
            </h3>
            <ul className={cn("mt-4 space-y-2.5 text-sm", linkText)}>
              {column.links.map((item) => (
                <li key={item.label}>
                  <ItemAnchor
                    item={item}
                    className={cn("transition-colors", linkHover)}
                  >
                    {item.label}
                  </ItemAnchor>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h3
            className={cn(
              "text-xs font-semibold tracking-wider uppercase",
              heading
            )}
          >
            {t("footer.touch")}
          </h3>
          <p className={cn("mt-4 text-sm leading-relaxed", muted)}>
            {ws?.footer_contact_text ||
              "Want a portal like this for your business? We build ERPNext + Next.js experiences."}
          </p>
          <a
            href={`mailto:${ws?.contact_email || "care@adimyra.com"}`}
            className={cn(
              "mt-2 inline-block text-sm font-medium hover:underline",
              accent
            )}
          >
            {ws?.contact_email || "care@adimyra.com"}
          </a>
        </div>
      </div>
      <div className={cn("border-t", footerIsDark ? "border-white/10" : "")}>
        <div
          className={cn(
            "mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-5 text-center text-xs sm:flex-row sm:text-left",
            footerIsDark ? "text-white/50" : "text-muted-foreground"
          )}
        >
          <p>
            ©{" "}
            {ws?.copyright
              ? ws.copyright
              : `${year} ${ws?.app_name || "gbs"}. ${t("footer.rights")}`}
          </p>
          <p>
            Powered by{" "}
            <a
              href="mailto:care@adimyra.com"
              className={cn("font-medium hover:underline", accent)}
            >
              {ws?.footer_powered || "Adimyra Systems Private Limited"}
            </a>{" "}
            · ERPNext + Next.js
          </p>
        </div>
      </div>
    </footer>
  );
}
