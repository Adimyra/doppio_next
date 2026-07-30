"use client";

import { useFrappeGetCall } from "frappe-react-sdk";

import type { DealFlagIcon, OrderDetail } from "@/lib/shop";
import type {
  CustomPillIcon,
  DealWidgetPosition,
  SocialLinkPlatform,
} from "@/lib/website-settings";

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

export interface AdminRecentOrder {
  name: string;
  customer_name: string;
  date: string;
  grand_total: number;
  formatted_total: string;
  status: string;
  payment_status?: string;
}

export interface AdminDashboardStats {
  total_sales: number;
  formatted_total_sales: string;
  orders_count: number;
  pending_payment_count: number;
  customers_count: number;
  today_orders_count: number;
  today_sales: number;
  formatted_today_sales: string;
  trend: { date: string; total: number }[];
  recent_orders: AdminRecentOrder[];
}

export function useAdminDashboardStats(enabled: boolean) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: AdminDashboardStats;
  }>(
    "gitabook_next.website_api.admin_dashboard_stats",
    undefined,
    enabled ? "admin-dashboard-stats" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { stats: data?.message ?? null, mutate, isLoading };
}

/* ------------------------------------------------------------------ */
/* Items                                                               */
/* ------------------------------------------------------------------ */

export interface AdminItemRow {
  item_code: string;
  item_name: string;
  item_group?: string;
  image?: string;
  disabled: boolean;
  published: boolean;
  formatted_price?: string | null;
}

export interface AdminItemList {
  total_count: number;
  items: AdminItemRow[];
}

export function useAdminItems(
  enabled: boolean,
  search: string,
  start: number,
  pageLength: number
) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: AdminItemList;
  }>(
    "gitabook_next.website_api.admin_list_items",
    { search: search || undefined, start, page_length: pageLength },
    enabled ? `admin-items-${search}-${start}-${pageLength}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    items: data?.message?.items ?? [],
    totalCount: data?.message?.total_count ?? 0,
    mutate,
    isLoading,
  };
}

export interface AdminItemGroup {
  name: string;
  item_group_name: string;
}

export function useAdminItemGroups(enabled: boolean): AdminItemGroup[] {
  const { data } = useFrappeGetCall<{ message: AdminItemGroup[] }>(
    "gitabook_next.website_api.admin_list_item_groups",
    undefined,
    enabled ? "admin-item-groups" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return data?.message ?? [];
}

export interface AdminItemGroupRow {
  name: string;
  item_group_name: string;
  group_name_hi?: string;
  image?: string;
  show_in_website: 0 | 1;
  is_group: 0 | 1;
  item_count: number;
}

export function useAdminItemGroupsOverview(enabled: boolean) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: AdminItemGroupRow[];
  }>(
    "gitabook_next.website_api.admin_item_groups_overview",
    undefined,
    enabled ? "admin-item-groups-overview" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { groups: data?.message ?? [], mutate, isLoading };
}

export interface AdminGroupItemRow {
  item_code: string;
  item_name: string;
  image?: string;
}

export function useAdminGroupItems(itemGroup: string | null) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: AdminGroupItemRow[];
  }>(
    "gitabook_next.website_api.admin_list_group_items",
    { item_group: itemGroup ?? "" },
    itemGroup ? `admin-group-items-${itemGroup}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { items: data?.message ?? [], mutate, isLoading };
}

export interface AdminItemDetail {
  item_code: string;
  item_name: string;
  item_name_hi?: string;
  description?: string;
  image?: string;
  item_group: string;
  stock_uom: string;
  gst_hsn_code?: string;
  disabled: boolean;
  published: boolean;
  short_description?: string;
  web_long_description?: string;
  price?: number | null;
}

export function useAdminItem(
  itemCode: string | null
): { item: AdminItemDetail | null; isLoading: boolean } {
  const { data, isLoading } = useFrappeGetCall<{ message: AdminItemDetail }>(
    "gitabook_next.website_api.admin_get_item",
    { item_code: itemCode ?? "" },
    itemCode ? `admin-item-${itemCode}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { item: data?.message ?? null, isLoading };
}

/* ------------------------------------------------------------------ */
/* Orders                                                               */
/* ------------------------------------------------------------------ */

export interface AdminOrderRow {
  name: string;
  customer_name: string;
  date: string;
  grand_total: number;
  formatted_total: string;
  status: string;
  docstatus: number;
  payment_method?: string;
  payment_status?: string;
}

export interface AdminOrderList {
  total_count: number;
  orders: AdminOrderRow[];
}

export interface AdminOrdersQuery {
  search?: string;
  status?: string;
  quickFilter?: "today" | "pending_payment" | "";
  fromDate?: string;
  toDate?: string;
  sortBy?: "creation" | "transaction_date" | "grand_total";
  sortOrder?: "asc" | "desc";
  start?: number;
  pageLength?: number;
}

export function useAdminOrders(enabled: boolean, query: AdminOrdersQuery) {
  const {
    search = "",
    status = "",
    quickFilter = "",
    fromDate = "",
    toDate = "",
    sortBy = "creation",
    sortOrder = "desc",
    start = 0,
    pageLength = 20,
  } = query;
  const key = [
    search,
    status,
    quickFilter,
    fromDate,
    toDate,
    sortBy,
    sortOrder,
    start,
    pageLength,
  ].join("-");
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: AdminOrderList;
  }>(
    "gitabook_next.website_api.admin_list_orders",
    {
      search: search || undefined,
      status: status || undefined,
      quick_filter: quickFilter || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      sort_by: sortBy,
      sort_order: sortOrder,
      start,
      page_length: pageLength,
    },
    enabled ? `admin-orders-${key}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    orders: data?.message?.orders ?? [],
    totalCount: data?.message?.total_count ?? 0,
    mutate,
    isLoading,
  };
}

/** Same shape as the customer-facing useOrderDetail — admin isn't
 *  restricted to their own orders. */
export function useAdminOrderDetail(name: string | null) {
  const { data, isLoading, mutate } = useFrappeGetCall<{
    message: OrderDetail;
  }>(
    "gitabook_next.website_api.admin_get_order_detail",
    { name: name ?? "" },
    name ? `admin-order-detail-${name}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { order: data?.message ?? null, isLoading, mutate };
}

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

export interface AdminCustomerRow {
  name: string;
  customer_name: string;
  customer_group?: string;
  mobile_no?: string;
  email_id?: string;
  orders_count: number;
  formatted_total_spent: string;
}

export interface AdminCustomerList {
  total_count: number;
  customers: AdminCustomerRow[];
}

export function useAdminCustomers(
  enabled: boolean,
  search: string,
  start: number,
  pageLength: number
) {
  const { data, isLoading } = useFrappeGetCall<{ message: AdminCustomerList }>(
    "gitabook_next.website_api.admin_list_customers",
    { search: search || undefined, start, page_length: pageLength },
    enabled ? `admin-customers-${search}-${start}-${pageLength}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    customers: data?.message?.customers ?? [],
    totalCount: data?.message?.total_count ?? 0,
    isLoading,
  };
}

export interface AdminCustomerDetail {
  name: string;
  customer_name: string;
  customer_group?: string;
  territory?: string;
  mobile_no?: string;
  email_id?: string;
}

export function useAdminCustomer(name: string | null) {
  const { data, isLoading } = useFrappeGetCall<{
    message: AdminCustomerDetail;
  }>(
    "gitabook_next.website_api.admin_get_customer",
    { name: name ?? "" },
    name ? `admin-customer-${name}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { customer: data?.message ?? null, isLoading };
}

export interface AdminOption {
  name: string;
}

export function useAdminCustomerGroups(enabled: boolean): AdminOption[] {
  const { data } = useFrappeGetCall<{ message: AdminOption[] }>(
    "gitabook_next.website_api.admin_list_customer_groups",
    undefined,
    enabled ? "admin-customer-groups" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return data?.message ?? [];
}

export function useAdminTerritories(enabled: boolean): AdminOption[] {
  const { data } = useFrappeGetCall<{ message: AdminOption[] }>(
    "gitabook_next.website_api.admin_list_territories",
    undefined,
    enabled ? "admin-territories" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return data?.message ?? [];
}

/* ------------------------------------------------------------------ */
/* Stock                                                                */
/* ------------------------------------------------------------------ */

export interface AdminStockRow {
  item_code: string;
  item_name: string;
  warehouse: string;
  actual_qty: number;
}

export function useAdminStockLevels(enabled: boolean, search: string) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: { total_count: number; rows: AdminStockRow[] };
  }>(
    "gitabook_next.website_api.admin_stock_levels",
    { search: search || undefined },
    enabled ? `admin-stock-levels-${search}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    rows: data?.message?.rows ?? [],
    totalCount: data?.message?.total_count ?? 0,
    mutate,
    isLoading,
  };
}

export interface AdminStockEntryRow {
  name: string;
  stock_entry_type: string;
  posting_date: string;
}

export function useAdminStockEntries(enabled: boolean) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: { total_count: number; entries: AdminStockEntryRow[] };
  }>(
    "gitabook_next.website_api.admin_list_stock_entries",
    undefined,
    enabled ? "admin-stock-entries" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    entries: data?.message?.entries ?? [],
    totalCount: data?.message?.total_count ?? 0,
    mutate,
    isLoading,
  };
}

/* ------------------------------------------------------------------ */
/* Accounting                                                           */
/* ------------------------------------------------------------------ */

export function useAdminModesOfPayment(enabled: boolean): AdminOption[] {
  const { data } = useFrappeGetCall<{ message: AdminOption[] }>(
    "gitabook_next.website_api.admin_list_modes_of_payment",
    undefined,
    enabled ? "admin-modes-of-payment" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return data?.message ?? [];
}

export interface AdminPaymentEntryRow {
  name: string;
  date: string;
  party: string;
  payment_type: string;
  mode_of_payment?: string;
  formatted_amount: string;
  reference_no?: string;
}

export function useAdminPaymentEntries(enabled: boolean) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: { total_count: number; entries: AdminPaymentEntryRow[] };
  }>(
    "gitabook_next.website_api.admin_list_payment_entries",
    undefined,
    enabled ? "admin-payment-entries" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    entries: data?.message?.entries ?? [],
    totalCount: data?.message?.total_count ?? 0,
    mutate,
    isLoading,
  };
}

export interface AdminPnLLine {
  label: string | null;
  value: number;
  formatted: string;
}

export function useAdminProfitAndLoss(enabled: boolean) {
  const { data, isLoading } = useFrappeGetCall<{
    message: {
      from_date: string;
      to_date: string;
      summary: AdminPnLLine[];
    };
  }>(
    "gitabook_next.website_api.admin_profit_and_loss_summary",
    undefined,
    enabled ? "admin-pnl" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { pnl: data?.message ?? null, isLoading };
}

export interface AdminGstSummary {
  from_date: string;
  to_date: string;
  cgst: number;
  sgst: number;
  igst: number;
  cess: number;
  total: number;
  formatted_total: string;
}

export function useAdminGstSummary(enabled: boolean) {
  const { data, isLoading } = useFrappeGetCall<{ message: AdminGstSummary }>(
    "gitabook_next.website_api.admin_gst_summary",
    undefined,
    enabled ? "admin-gst-summary" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { gst: data?.message ?? null, isLoading };
}

/* ------------------------------------------------------------------ */
/* Newsletter                                                          */
/* ------------------------------------------------------------------ */

export interface AdminNewsletterRow {
  name: string;
  subject: string;
  email_sent: 0 | 1;
  email_sent_at?: string;
  total_recipients: number;
  creation: string;
  delivered: number;
  failed: number;
  pending: number;
  groups: string[];
  published: 0 | 1;
  send_webview_link: 0 | 1;
  web_url?: string | null;
}

export interface AdminEmailGroup {
  name: string;
  title?: string;
  welcome_email_template?: string | null;
  confirmation_email_template?: string | null;
  welcome_back_template?: string | null;
  subscribed: number;
  unsubscribed: number;
}

export function useAdminNewsletterOverview(enabled: boolean) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: {
      newsletters: AdminNewsletterRow[];
      groups: AdminEmailGroup[];
      default_sender_email?: string;
      default_sender_name?: string;
      email_templates?: string[];
      default_email_template?: string | null;
    };
  }>(
    "gitabook_next.website_api.admin_newsletter_overview",
    undefined,
    enabled ? "admin-newsletter-overview" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    newsletters: data?.message?.newsletters ?? [],
    groups: data?.message?.groups ?? [],
    defaultSenderEmail: data?.message?.default_sender_email ?? "",
    defaultSenderName: data?.message?.default_sender_name ?? "",
    emailTemplates: data?.message?.email_templates ?? [],
    defaultEmailTemplate: data?.message?.default_email_template ?? "",
    isLoading,
    mutate,
  };
}

export interface AdminSubscriberRow {
  name: string;
  email: string;
  email_group: string;
  unsubscribed: 0 | 1;
  creation: string;
}

export function useAdminSubscribers(
  enabled: boolean,
  query: {
    group?: string;
    status?: "subscribed" | "unsubscribed" | "";
    search?: string;
    start?: number;
    pageLength?: number;
  }
) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: { total_count: number; members: AdminSubscriberRow[] };
  }>(
    "gitabook_next.website_api.admin_newsletter_subscribers",
    {
      group: query.group || undefined,
      status: query.status || undefined,
      search: query.search || undefined,
      start: query.start ?? 0,
      page_length: query.pageLength ?? 20,
    },
    enabled
      ? `admin-subscribers-${query.group}-${query.status}-${query.search}-${query.start}`
      : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    members: data?.message?.members ?? [],
    totalCount: data?.message?.total_count ?? 0,
    isLoading,
    mutate,
  };
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export interface WebshopSettingsForm {
  products_per_page?: number;
  hide_variants?: 0 | 1;
  enable_field_filters?: 0 | 1;
  enable_attribute_filters?: 0 | 1;
  enabled?: 0 | 1;
  show_attachments?: 0 | 1;
  show_price?: 0 | 1;
  show_stock_availability?: 0 | 1;
  enable_variants?: 0 | 1;
  show_contact_us_button?: 0 | 1;
  show_quantity_in_website?: 0 | 1;
  show_apply_coupon_code_in_website?: 0 | 1;
  allow_items_not_in_stock?: 0 | 1;
  company?: string;
  price_list?: string;
  default_customer_group?: string;
  quotation_series?: string;
  enable_checkout?: 0 | 1;
  payment_success_url?: string;
  save_quotations_as_draft?: 0 | 1;
  payment_gateway_account?: string;
  slideshow?: string;
  enable_wishlist?: 0 | 1;
  enable_reviews?: 0 | 1;
  enable_recommendations?: 0 | 1;
  show_price_in_quotation?: 0 | 1;
  is_redisearch_enabled?: 0 | 1;
  hide_price_for_guest?: 0 | 1;
  redirect_on_action?: string;
  login_required_to_view_products?: 0 | 1;
  allow_non_website_items_in_cart_quotation?: 0 | 1;
}

export function useAdminWebshopSettings(enabled: boolean) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: WebshopSettingsForm;
  }>(
    "gitabook_next.website_api.admin_get_webshop_settings",
    undefined,
    enabled ? "admin-webshop-settings" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { settings: data?.message ?? null, mutate, isLoading };
}

export interface AdiSettingsForm {
  default_website_theme?: string;
  homepage_design?: string;
  homepage_title?: string;
  homepage_tagline?: string;
  homepage_cta_label?: string;
  homepage_cta_url?: string;
  navbar_style?: string;
  navbar_color?: string;
  navbar_gradient_from?: string;
  navbar_gradient_to?: string;
  navbar_text?: string;
  navbar_dark_bg?: 0 | 1;
  contact_email?: string;
  footer_contact_text?: string;
  footer_dark_bg?: 0 | 1;
  footer_color?: string;
  brand_primary_color?: string;
  brand_secondary_color?: string;
  require_terms?: 0 | 1;
  terms_content?: string;
  hide_footer_app_name?: 0 | 1;
  navbar_logo?: string;
}

export function useAdminAdiSettings(enabled: boolean) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: AdiSettingsForm;
  }>(
    "gitabook_next.website_api.admin_get_adi_settings",
    undefined,
    enabled ? "admin-adi-settings" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { settings: data?.message ?? null, mutate, isLoading };
}

export interface AdiWebstorePaymentMethod {
  enabled?: 0 | 1;
  title?: string;
  payment_type?: string;
  offer_tag?: string;
  icon?: string;
  qr_image?: string;
  upi_id?: string;
  instructions?: string;
}

export interface AdiWebstoreCodCharge {
  account_head?: string;
  charge_name?: string;
  charge_amount?: number;
  max_amount?: number;
}

export interface AdiWebstoreSocialLink {
  platform?: SocialLinkPlatform;
  url?: string;
  custom_icon?: string;
}

export interface AdiWebstoreSettingsForm {
  price_list?: string;
  products_per_page?: number;
  homepage_slideshow?: string;
  slideshow_style?: string;
  homepage_category_limit?: number;
  homepage_new_arrivals_limit?: number;
  enable_deal_floating_widget?: 0 | 1;
  deal_widget_position?: DealWidgetPosition;
  show_deal_pill?: 0 | 1;
  show_wishlist_pill?: 0 | 1;
  show_cart_pill?: 0 | 1;
  show_custom_pill?: 0 | 1;
  custom_pill_icon?: CustomPillIcon;
  custom_pill_label?: string;
  custom_pill_url?: string;
  show_cart_icon?: 0 | 1;
  show_language_switcher?: 0 | 1;
  default_language?: string;
  ask_mobile_number?: 0 | 1;
  ask_mobile_interval?: number;
  company?: string;
  default_customer_group?: string;
  delivery_days?: number;
  checkout_note?: string;
  shipping_rule?: string;
  gst_included_in_price?: 0 | 1;
  hero_photo?: string;
  hero_full_width?: 0 | 1;
  hero_title?: string;
  hero_tagline?: string;
  hero_primary_label?: string;
  hero_primary_url?: string;
  hero_secondary_label?: string;
  hero_secondary_url?: string;
  hero_keep_aspect?: 0 | 1;
  razorpay_key_id?: string;
  razorpay_key_secret?: string;
  cod_max_amount?: number;
  seo_title?: string;
  seo_description?: string;
  seo_keywords?: string;
  seo_og_image?: string;
  payment_methods?: AdiWebstorePaymentMethod[];
  cod_charges?: AdiWebstoreCodCharge[];
  social_links?: AdiWebstoreSocialLink[];
}

export function useAdminAdiwebstoreSettings(enabled: boolean) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: AdiWebstoreSettingsForm;
  }>(
    "gitabook_next.website_api.admin_get_adiwebstore_settings",
    undefined,
    enabled ? "admin-adiwebstore-settings" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { settings: data?.message ?? null, mutate, isLoading };
}

/* ------------------------------------------------------------------ */
/* Deal of the Day                                                     */
/* ------------------------------------------------------------------ */

export interface AdminDealRow {
  name: string;
  item_code: string;
  item_name: string;
  image?: string;
  badge_text?: string;
  flag_icon?: DealFlagIcon;
  end_datetime: string;
  is_active: 0 | 1;
  item_published: boolean;
  is_live: boolean;
}

export function useAdminDeals(enabled: boolean) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: AdminDealRow[];
  }>(
    "gitabook_next.website_api.admin_list_deals",
    undefined,
    enabled ? "admin-deals" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { deals: data?.message ?? [], mutate, isLoading };
}

/* ------------------------------------------------------------------ */
/* Contact Queries                                                     */
/* ------------------------------------------------------------------ */

export type ContactQueryStatus = "Open" | "Replied" | "Closed";

export interface AdminContactQueryRow {
  name: string;
  sender_name?: string;
  sender_email: string;
  sender_phone?: string;
  query_type?: string;
  subject: string;
  status: ContactQueryStatus;
  lead?: string;
  replied_by?: string;
  last_replied_on?: string | null;
  creation: string;
}

export function useAdminContactQueries(enabled: boolean) {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: AdminContactQueryRow[];
  }>(
    "gitabook_next.website_api.admin_list_contact_queries",
    undefined,
    enabled ? "admin-contact-queries" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { queries: data?.message ?? [], mutate, isLoading };
}

export interface ContactQueryThreadMessage {
  name: string;
  sender: string;
  recipients?: string;
  subject: string;
  content: string;
  creation: string;
}

export interface AdminContactQueryDetail extends AdminContactQueryRow {
  message: string;
  thread: ContactQueryThreadMessage[];
}

export function useAdminContactQueryDetail(name: string | null) {
  const { data, isLoading, mutate } = useFrappeGetCall<{
    message: AdminContactQueryDetail;
  }>(
    "gitabook_next.website_api.admin_get_contact_query",
    { name: name ?? "" },
    name ? `admin-contact-query-${name}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { query: data?.message ?? null, isLoading, mutate };
}
