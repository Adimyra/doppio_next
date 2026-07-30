"use client";

import { useFrappeAuth, useFrappeGetCall } from "frappe-react-sdk";

/** AdiWebstore Settings' "Widget Position" Select options. */
export type DealWidgetPosition =
  | "Top Left"
  | "Top Right"
  | "Top Center"
  | "Middle Left"
  | "Middle Right"
  | "Bottom Left"
  | "Bottom Right";

/** AdiWebstore Settings' "Custom Icon" Select options. */
export type CustomPillIcon = "WhatsApp" | "Link" | "Phone" | "Mail" | "Message";

/** AdiWebstore Social Link's "Platform" Select options. */
export type SocialLinkPlatform =
  | "Facebook"
  | "Instagram"
  | "Twitter / X"
  | "YouTube"
  | "LinkedIn"
  | "WhatsApp"
  | "Telegram"
  | "Website";

export interface SocialLink {
  platform: SocialLinkPlatform;
  url: string;
  /** optional admin-uploaded icon — falls back to the platform's own
   *  logo when not set */
  custom_icon?: string;
}

export interface TopBarItem {
  label: string;
  url?: string;
  parent_label?: string;
  right?: 0 | 1;
  open_in_new_tab?: 0 | 1;
}

export interface WebsiteSettings {
  app_name?: string;
  title_prefix?: string;
  banner_html?: string;
  show_account_deletion_link?: 0 | 1;
  app_logo?: string;
  banner_image?: string;
  favicon?: string;
  disable_signup?: 0 | 1;
  hide_login?: 0 | 1;
  show_footer_on_login?: 0 | 1;
  hide_footer_signup?: 0 | 1;
  navbar_search?: 0 | 1;
  copyright?: string;
  address?: string;
  footer_logo?: string;
  footer_powered?: string;
  default_website_theme?: "Light" | "Dark" | "";
  homepage_design?: string;
  homepage_title?: string;
  homepage_tagline?: string;
  homepage_cta_label?: string;
  homepage_cta_url?: string;
  call_to_action?: string;
  call_to_action_url?: string;
  navbar_style?: "Default" | "Plain" | "Gradient" | "";
  navbar_color?: string;
  navbar_gradient_from?: string;
  navbar_gradient_to?: string;
  navbar_text?: "Light" | "Dark" | "";
  /** Adi Settings: dark brand navbar even in light site theme (default on) */
  navbar_dark_bg?: 0 | 1;
  /** Adi Settings: dark brand footer even in light site theme (default on) */
  footer_dark_bg?: 0 | 1;
  /** Adi Settings: optional flat footer background override */
  footer_color?: string;
  contact_email?: string;
  footer_contact_text?: string;
  brand_primary_color?: string;
  brand_secondary_color?: string;
  require_terms?: 0 | 1;
  terms_content?: string;
  /** from AdiWebstore Settings — reassurance line on checkout */
  checkout_note?: string;
  /** from AdiWebstore Settings — navbar cart icon toggle */
  show_cart_icon?: 0 | 1;
  /** from AdiWebstore Settings — mobile number popup toggle */
  ask_mobile_number?: 0 | 1;
  /** from AdiWebstore Settings — popup re-ask interval in minutes */
  ask_mobile_interval?: number;
  /** from AdiWebstore Settings — EN|हिं toggle in the navbar */
  show_language_switcher?: 0 | 1;
  /** from AdiWebstore Settings — language for first-time visitors */
  default_language?: "English" | "Hindi";
  /** from AdiWebstore Settings — show the floating Deal of the Day bubble */
  enable_deal_floating_widget?: 0 | 1;
  /** from AdiWebstore Settings — corner/edge the widget docks to */
  deal_widget_position?: DealWidgetPosition;
  /** from AdiWebstore Settings — per-icon visibility on the floating widget */
  show_deal_pill?: 0 | 1;
  show_wishlist_pill?: 0 | 1;
  show_cart_pill?: 0 | 1;
  show_custom_pill?: 0 | 1;
  custom_pill_icon?: CustomPillIcon;
  custom_pill_label?: string;
  custom_pill_url?: string;
  /** from AdiWebstore Settings → SEO tab */
  seo_title?: string;
  seo_description?: string;
  seo_keywords?: string;
  seo_og_image?: string;
  /** absolute base URL of the Frappe site (canonical origin) */
  site_url?: string;
  /** System Settings: what the login field accepts besides email */
  login_with_username?: 0 | 1;
  login_with_mobile?: 0 | 1;
  /** navbar-only logo override (falls back to brandImage) */
  navbar_logo?: string;
  /** footer shows only the logo, no app name text */
  hide_footer_app_name?: 0 | 1;
  top_bar_items?: TopBarItem[];
  footer_items?: TopBarItem[];
  /** from AdiWebstore Settings — footer social icon row */
  social_links?: SocialLink[];
  /** Webshop Settings -> Display Settings, mirrored 1:1 for the SPA */
  hide_variants?: 0 | 1;
  enable_variants?: 0 | 1;
  show_price?: 0 | 1;
  hide_price_for_guest?: 0 | 1;
  login_required_to_view_products?: 0 | 1;
  show_stock_availability?: 0 | 1;
  show_quantity_in_website?: 0 | 1;
  allow_items_not_in_stock?: 0 | 1;
  show_apply_coupon_code_in_website?: 0 | 1;
  show_contact_us_button?: 0 | 1;
  show_attachments?: 0 | 1;
  enable_wishlist?: 0 | 1;
  enable_reviews?: 0 | 1;
  enable_recommendations?: 0 | 1;
}

/**
 * Website Settings from the Frappe site (guest-accessible subset).
 * Returns null while loading — callers keep their static fallbacks
 * until the settings arrive, so nothing flashes or breaks offline.
 */
export function useWebsiteSettings(): WebsiteSettings | null {
  const { data } = useFrappeGetCall<{ message: WebsiteSettings }>(
    "gitabook_next.website_api.get_website_settings",
    undefined,
    "website-settings",
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return data?.message ?? null;
}

export interface SessionUser {
  user: string;
  email: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  user_image?: string;
  username?: string;
  mobile_no?: string;
  phone?: string;
  desk_access?: boolean;
  admin_sections?: string[];
}

/** Profile of the logged-in user (null while loading or logged out). */
export function useSessionUser(): {
  sessionUser: SessionUser | null;
  refresh: () => void;
} {
  const { currentUser } = useFrappeAuth();
  const { data, mutate } = useFrappeGetCall<{ message: SessionUser }>(
    "gitabook_next.website_api.get_session_user",
    undefined,
    // null key skips the request entirely while logged out
    currentUser ? "session-user" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    sessionUser: currentUser ? (data?.message ?? null) : null,
    refresh: () => void mutate(),
  };
}

/** Brand image for headers: Website Settings "Brand Image" wins, then App Logo. */
export function brandImage(ws: WebsiteSettings | null): string | undefined {
  return ws?.banner_image || ws?.app_logo || undefined;
}

/**
 * Resolve a Top Bar Item url for the SPA.
 * - absolute http(s) urls are used as-is (external)
 * - "/home" and "/index" mean the SPA home
 * - other site-relative urls become SPA routes (Next adds the basePath)
 */
export function resolveItemUrl(url?: string): {
  href: string;
  external: boolean;
} {
  if (!url) return { href: "#", external: false };
  if (/^https?:\/\//.test(url)) return { href: url, external: true };
  const path = url.startsWith("/") ? url : `/${url}`;
  if (path === "/home" || path === "/index") {
    return { href: "/", external: false };
  }
  return { href: path, external: false };
}
