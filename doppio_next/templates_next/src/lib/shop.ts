"use client";

import { useFrappeGetCall } from "frappe-react-sdk";

/* ------------------------------------------------------------------ */
/* Types + hooks for the Next.js storefront (bookstore home + /shop).  */
/* Data comes from gitabook_next.website_api shop endpoints.           */
/* ------------------------------------------------------------------ */

export interface ShopPrice {
  rate: number;
  currency: string;
  formatted: string;
}

export interface ShopProduct {
  name: string;
  title: string;
  /** Hindi name (Item.item_name_hi) — falls back to title */
  title_hi?: string;
  item_code: string;
  route?: string;
  image?: string;
  item_group?: string;
  /** Hindi group name — falls back to item_group */
  item_group_hi?: string;
  short_description?: string;
  price?: ShopPrice | null;
  /** total qty across warehouses — Webshop Settings "Show Stock ..." */
  stock_qty?: number;
  in_stock?: boolean;
}

/** Pick the display name for the active language (blank hi → main). */
export function localName(
  lang: string,
  main?: string | null,
  hi?: string | null
): string {
  return (lang === "hi" && hi) || main || "";
}

export interface ShopGroup {
  name: string;
  label: string;
  /** Hindi label (Item Group.group_name_hi) — falls back to label */
  label_hi?: string;
  image?: string;
  route?: string;
  count: number;
}

export interface ShopSlide {
  image: string;
  heading?: string;
  description?: string;
}

export interface HeroConfig {
  photo?: string;
  title?: string;
  tagline?: string;
  primary_label?: string;
  primary_url?: string;
  secondary_label?: string;
  secondary_url?: string;
  full_width?: 0 | 1;
  keep_aspect?: 0 | 1;
}

/** Bilingual admin text: "English {हिंदी}" — Hindi mode shows the
 *  braced part when present, every other case shows the English. */
export function biText(lang: string, raw?: string | null): string {
  if (!raw) return "";
  const match = raw.match(/\{([^}]*)\}/);
  const english = raw.replace(/\{[^}]*\}/g, "").replace(/\s{2,}/g, " ").trim();
  if (lang === "hi" && match && match[1].trim()) return match[1].trim();
  return english;
}

export interface ShopHome {
  slides: ShopSlide[];
  /** from AdiWebstore Settings — "Showcase" | "Banner" | "Photo" */
  slideshow_style?: string;
  /** Photo-hero config from AdiWebstore Settings → Homepage */
  hero?: HeroConfig;
  groups: ShopGroup[];
  products: ShopProduct[];
  /** total published books — lets "New Arrivals" know if Load More has anything left */
  products_total?: number;
  /** from AdiWebstore Settings — how many category cards to show */
  category_limit?: number;
  /** from AdiWebstore Settings — New Arrivals shown initially, and
   *  loaded per "Load more" click */
  new_arrivals_limit?: number;
}

export interface ShopProducts {
  items: ShopProduct[];
  total: number;
  groups: ShopGroup[];
}

export interface ShopAttachment {
  file_name: string;
  file_url: string;
}

export interface ShopProductDetail extends ShopProduct {
  description?: string;
  uom?: string;
  /** all images: website image, slideshow slides, item image */
  images?: string[];
  /** Webshop Settings "Show Attachments" — public files on the Item */
  attachments?: ShopAttachment[];
}

export function useShopHome(): ShopHome | null {
  const { data } = useFrappeGetCall<{ message: ShopHome }>(
    "gitabook_next.website_api.get_shop_home",
    undefined,
    "shop-home",
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return data?.message ?? null;
}

/** Deal of the Day doctype's "Flag Icon" Select options. */
export const DEAL_FLAG_ICONS = [
  "Flame",
  "Zap",
  "Clock",
  "Star",
  "Percent",
  "Tag",
  "Sparkles",
] as const;
export type DealFlagIcon = (typeof DEAL_FLAG_ICONS)[number];

/** Quick-pick badge presets for the admin form — one click fills in
 *  both the text and a matching icon; the text stays freely editable
 *  afterward (e.g. to change "10% OFF" to "25% OFF"). */
export const DEAL_BADGE_PRESETS: { text: string; icon: DealFlagIcon }[] = [
  { text: "Deal of the Day", icon: "Flame" },
  { text: "Hot Deal", icon: "Flame" },
  { text: "Flash Sale", icon: "Zap" },
  { text: "10% OFF", icon: "Percent" },
  { text: "20% OFF", icon: "Percent" },
  { text: "30% OFF", icon: "Percent" },
  { text: "50% OFF", icon: "Percent" },
  { text: "Limited Stock", icon: "Clock" },
  { text: "Best Seller", icon: "Star" },
  { text: "New Arrival", icon: "Sparkles" },
  { text: "Special Offer", icon: "Tag" },
];

export interface DealOfTheDay {
  name: string;
  badge_text: string;
  flag_icon: DealFlagIcon;
  /** "YYYY-MM-DD HH:mm:ss" in the site's local time */
  end_datetime: string;
  product: ShopProduct;
}

/** Currently live "Deal of the Day" entries — already filtered
 *  server-side to active + not-expired + book published. */
export function useDealsOfTheDay(): { deals: DealOfTheDay[]; isLoading: boolean } {
  const { data, isLoading } = useFrappeGetCall<{ message: DealOfTheDay[] }>(
    "gitabook_next.website_api.get_deals_of_the_day",
    undefined,
    "deals-of-the-day",
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { deals: data?.message ?? [], isLoading };
}

export function useShopProducts(params: {
  group?: string;
  search?: string;
  start?: number;
  pageLength?: number;
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
}): { data: ShopProducts | null; isLoading: boolean } {
  const { data, isLoading } = useFrappeGetCall<{ message: ShopProducts }>(
    "gitabook_next.website_api.get_shop_products",
    {
      group: params.group || undefined,
      search: params.search || undefined,
      start: params.start ?? 0,
      page_length: params.pageLength ?? 24,
      sort: params.sort || "new",
      min_price: params.minPrice || undefined,
      max_price: params.maxPrice || undefined,
    },
    // page length MUST be part of the key — "Load more" bumps it, and
    // an unchanged key would silently serve the old cached page
    `shop-products-${params.group ?? ""}-${params.search ?? ""}-${
      params.start ?? 0
    }-${params.pageLength ?? 24}-${params.sort ?? "new"}-${
      params.minPrice ?? ""
    }-${params.maxPrice ?? ""}`,
    { revalidateOnFocus: false, keepPreviousData: true }
  );
  return { data: data?.message ?? null, isLoading };
}

export interface ShopPaymentMethod {
  id: string;
  title: string;
  payment_type:
    | "UPI"
    | "Razorpay"
    | "Cash on Delivery"
    | "Card"
    | "Bank Transfer"
    | "Other";
  offer_tag?: string;
  icon?: string;
  qr_image?: string;
  upi_id?: string;
  instructions?: string;
  /** Cash on Delivery only — the tiered fee for the current cart total,
   *  null when no tier applies (or the method isn't COD). */
  cod_charge?: { amount: number; formatted: string; name: string } | null;
}

export interface ShippingEstimate {
  rule: string;
  label: string;
  based_on: string;
  value?: number | null;
  amount: number;
  formatted: string;
}

export interface CheckoutInfo {
  payment_methods: ShopPaymentMethod[];
  shipping?: ShippingEstimate | null;
  checkout_note?: string;
}

/** Payment methods + shipping estimate for the current cart. */
export function useCheckoutInfo(
  lines: { item_code: string; qty: number }[]
): CheckoutInfo | null {
  const key = lines.map((l) => `${l.item_code}x${l.qty}`).join(",");
  const { data } = useFrappeGetCall<{ message: CheckoutInfo }>(
    "gitabook_next.website_api.get_checkout_info",
    { items: JSON.stringify(lines) },
    `checkout-info-${key}`,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return data?.message ?? null;
}

export interface SavedAddress {
  name: string;
  full_name?: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state?: string;
  pincode?: string;
  phone?: string;
  is_default?: boolean;
}

/** Saved addresses of the logged-in shopper (empty for guests). */
export function useMyAddresses(loggedIn: boolean): SavedAddress[] {
  const { data } = useFrappeGetCall<{ message: SavedAddress[] }>(
    "gitabook_next.website_api.get_my_addresses",
    undefined,
    loggedIn ? "my-addresses" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return data?.message ?? [];
}

/** Same data as useMyAddresses, plus a `mutate` for the My Account
 *  Addresses manager to refresh the list after add/edit/remove. */
export function useMyAddressesManaged(loggedIn: boolean) {
  const { data, mutate } = useFrappeGetCall<{ message: SavedAddress[] }>(
    "gitabook_next.website_api.get_my_addresses",
    undefined,
    loggedIn ? "my-addresses" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { addresses: data?.message ?? [], mutate };
}

export interface OrderItem {
  item_code: string;
  item_name: string;
  image?: string;
  qty: number;
  rate: number;
  amount: number;
  formatted_rate: string;
  formatted_amount: string;
}

export interface OrderTax {
  description: string;
  amount: number;
  formatted: string;
}

export interface OrderDeliveryNote {
  name: string;
  posting_date?: string | null;
  status: string;
  per_billed?: number;
}

export interface OrderShipment {
  name: string;
  status: string;
  service_provider?: string;
  carrier?: string;
  carrier_service?: string;
  awb_number?: string;
  tracking_url?: string;
  tracking_status?: string;
  tracking_status_info?: string;
}

export interface OrderDetail {
  name: string;
  status: string;
  docstatus: number;
  transaction_date: string;
  delivery_date?: string | null;
  currency: string;
  customer_name: string;
  contact_email?: string;
  contact_mobile?: string;
  address_display?: string;
  shipping_address?: string;
  webstore_payment_method?: string;
  webstore_payment_status?: string;
  webstore_payment_reference?: string;
  webstore_payment_proof?: string;
  items: OrderItem[];
  taxes: OrderTax[];
  net_total: number;
  formatted_net_total: string;
  grand_total: number;
  formatted_grand_total: string;
  sales_invoice?: string | null;
  delivery_notes: OrderDeliveryNote[];
  shipments: OrderShipment[];
}

/** Full detail for one of the logged-in shopper's own orders. */
export function useOrderDetail(name: string | null): OrderDetail | null {
  const { data } = useFrappeGetCall<{ message: OrderDetail }>(
    "gitabook_next.website_api.get_order_detail",
    { name: name ?? "" },
    name ? `order-detail-${name}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return data?.message ?? null;
}

export function useShopProduct(
  name: string | null
): ShopProductDetail | null {
  const { data } = useFrappeGetCall<{ message: ShopProductDetail }>(
    "gitabook_next.website_api.get_shop_product",
    { name: name ?? "" },
    name ? `shop-product-${name}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return data?.message ?? null;
}
