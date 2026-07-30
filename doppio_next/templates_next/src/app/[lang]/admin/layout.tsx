"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useFrappeAuth } from "frappe-react-sdk";
import {
  BookOpen,
  IndianRupee,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageCircle,
  Newspaper,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Send,
  Settings,
  Store,
  Tag,
  UserRound,
  Users,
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LogoutConfirmDialog } from "@/components/logout-dialog";
import { ModeToggle } from "@/components/theme-provider";
import { Link, useLangRouter } from "@/lib/i18n";
import {
  brandImage,
  useSessionUser,
  useWebsiteSettings,
} from "@/lib/website-settings";
import { cn } from "@/lib/utils";

// Sidebar entries grouped for the separator; `section` matches the
// backend's ADMIN_SECTION_ROLES map — items the user's roles don't
// unlock are hidden (System Manager sees everything).
interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact: boolean;
  section: string;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Shop",
    items: [
      {
        href: "/admin",
        label: "Dashboard",
        icon: LayoutDashboard,
        exact: true,
        section: "sales",
      },
      {
        href: "/admin/items",
        label: "Items",
        icon: BookOpen,
        exact: false,
        section: "sales",
      },
      {
        href: "/admin/orders",
        label: "Orders",
        icon: Receipt,
        exact: false,
        section: "sales",
      },
      {
        href: "/admin/customers",
        label: "Customers",
        icon: Users,
        exact: false,
        section: "sales",
      },
      {
        href: "/admin/stock",
        label: "Stock",
        icon: Package,
        exact: false,
        section: "stock",
      },
      {
        href: "/admin/accounting",
        label: "Accounting",
        icon: IndianRupee,
        exact: false,
        section: "sales",
      },
    ],
  },
  {
    label: "Content",
    items: [
      {
        href: "/admin/newsletter",
        label: "Newsletter",
        icon: Send,
        exact: false,
        section: "newsletter",
      },
      {
        href: "/admin/contact",
        label: "Contact Queries",
        icon: MessageCircle,
        exact: false,
        section: "contact",
      },
      {
        href: "/admin/blog",
        label: "Blog",
        icon: Newspaper,
        exact: false,
        section: "blog",
      },
      {
        href: "/admin/deals",
        label: "Deal of the Day",
        icon: Tag,
        exact: false,
        section: "deals",
      },
    ],
  },
  {
    label: "Configuration",
    items: [
      {
        href: "/admin/settings",
        label: "Settings",
        icon: Settings,
        exact: false,
        section: "settings",
      },
    ],
  },
];

const COLLAPSE_KEY = "admin-sidebar-collapsed";

function useActivePath() {
  const rawPathname = usePathname() ?? "/admin";
  return rawPathname.replace(/^\/(en|hi)(?=\/|$)/, "") || "/admin";
}

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

/** NAV groups with only the items the user's sections unlock. */
function useAllowedNav() {
  const { sessionUser } = useSessionUser();
  const sections = sessionUser?.admin_sections;
  return NAV_GROUPS.map((group) => ({
    label: group.label,
    items: group.items.filter(
      (item) => !sections || sections.includes(item.section)
    ),
  })).filter((group) => group.items.length);
}

function Logo({ collapsed }: { collapsed: boolean }) {
  const ws = useWebsiteSettings();
  const logo = brandImage(ws);
  const name = ws?.app_name || "Shop";

  return (
    <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={name} className="size-7 shrink-0 rounded object-contain" />
      ) : (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-sm font-bold text-primary">
          {name.slice(0, 1).toUpperCase()}
        </span>
      )}
      {!collapsed ? (
        <span className="min-w-0">
          <span className="block truncate leading-tight font-semibold">
            {name}
          </span>
          <span className="block text-[11px] leading-tight font-medium tracking-wide text-muted-foreground">
            Admin Panel
          </span>
        </span>
      ) : null}
    </Link>
  );
}

function NavLinks({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = useActivePath();
  const groups = useAllowedNav();
  return (
    <nav className="flex-1 space-y-1 p-3">
      {groups.map((group, groupIndex) => (
        <div key={group.label}>
          {groupIndex > 0 ? (
            <div className="my-3 border-t pt-3">
              {!collapsed ? (
                <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {group.label}
                </p>
              ) : null}
            </div>
          ) : null}
          <div className="space-y-1">
            {group.items.map((item) => {
              const active = isActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    collapsed && "justify-center",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <item.icon className="size-4 shrink-0" />
                  {!collapsed ? item.label : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function UserMenu() {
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
          className="flex h-auto items-center gap-2 rounded-full px-1.5 py-1"
        >
          <Avatar className="size-8">
            {sessionUser?.user_image ? (
              <AvatarImage
                src={sessionUser.user_image}
                alt={sessionUser.full_name ?? ""}
              />
            ) : null}
            <AvatarFallback className="bg-primary/10 text-primary">
              {initial}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">
            {sessionUser?.full_name ?? sessionUser?.user}
          </span>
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
            My Account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href="/">
            <Store className="size-4" />
            Back to site
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          {/* Frappe Desk lives outside the SPA basePath */}
          <a href="/app">
            <LayoutDashboard className="size-4" />
            Desk
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => setConfirmLogout(true)}>
          <LogOut className="size-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    </>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { currentUser, isLoading } = useFrappeAuth();
  const { sessionUser } = useSessionUser();
  const router = useLangRouter();
  const pathname = useActivePath();
  const allowedGroups = useAllowedNav();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      return next;
    });
  }

  useEffect(() => {
    if (!isLoading && !currentUser) router.replace("/login");
  }, [isLoading, currentUser, router]);

  useEffect(() => {
    if (currentUser && sessionUser && !sessionUser.desk_access) {
      router.replace("/");
    }
  }, [currentUser, sessionUser, router]);

  // a role-limited user landing on a section they can't open gets
  // bounced to their first allowed section (e.g. a Newsletter Manager
  // hitting /admin goes to /admin/newsletter)
  useEffect(() => {
    if (!sessionUser?.admin_sections) return;
    const allowed = allowedGroups.flatMap((g) => g.items);
    if (!allowed.length) return;
    const current = NAV_GROUPS.flatMap((g) => g.items).find((item) =>
      isActive(pathname, item)
    );
    if (current && !allowed.some((item) => item.href === current.href)) {
      router.replace(allowed[0].href);
    }
  }, [sessionUser, pathname, allowedGroups, router]);

  if (isLoading || !currentUser || !sessionUser || !sessionUser.desk_access) {
    // clear "we're loading / checking access" state — a bare dark page
    // here read as broken while the auth round-trips ran
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading Admin Panel...</p>
      </div>
    );
  }

  if (sessionUser.admin_sections && !sessionUser.admin_sections.length) {
    // desk user whose roles unlock no admin section
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <p className="text-lg font-semibold">No admin access</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Your account has no admin panel role yet. Ask an administrator
          for Sales Manager, Newsletter Manager or Blogger access.
        </p>
        <Button asChild variant="outline" className="mt-2">
          <a href="/">Back to site</a>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-muted/20">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r bg-background transition-[width] duration-200 md:flex",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center border-b px-4",
            collapsed && "justify-center px-2"
          )}
        >
          <Logo collapsed={collapsed} />
        </div>
        <NavLinks collapsed={collapsed} />
        <div className="border-t p-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleCollapsed}
            className={cn(
              "w-full text-muted-foreground",
              collapsed ? "justify-center px-0" : "justify-start"
            )}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" />
            ) : (
              <>
                <PanelLeftClose className="size-4" />
                Collapse
              </>
            )}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur">
          <div className="flex items-center gap-2 md:hidden">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <PanelLeftOpen className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SheetHeader className="h-14 flex-row items-center border-b px-4">
                  <SheetTitle asChild>
                    <Logo collapsed={false} />
                  </SheetTitle>
                </SheetHeader>
                <NavLinks
                  collapsed={false}
                  onNavigate={() => setMobileOpen(false)}
                />
              </SheetContent>
            </Sheet>
            <Logo collapsed={false} />
          </div>
          <div className="hidden md:block" />
          <div className="flex items-center gap-1.5">
            <ModeToggle />
            <UserMenu />
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
