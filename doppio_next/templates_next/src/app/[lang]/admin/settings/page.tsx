"use client";

import { useEffect, useState } from "react";
import { useFrappeFileUpload, useFrappePostCall } from "frappe-react-sdk";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  useAdminAdiSettings,
  useAdminAdiwebstoreSettings,
  useAdminWebshopSettings,
  type AdiSettingsForm,
  type AdiWebstoreCodCharge,
  type AdiWebstorePaymentMethod,
  type AdiWebstoreSettingsForm,
  type AdiWebstoreSocialLink,
  type WebshopSettingsForm,
} from "@/lib/admin";
import { cn } from "@/lib/utils";

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<"webshop" | "adi" | "adiwebstore">(
    "webshop"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Full storefront configuration — Webshop Settings, Adi Settings and
          AdiWebstore Settings.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["webshop", "Webshop Settings"],
            ["adi", "Adi Settings"],
            ["adiwebstore", "AdiWebstore Settings"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              tab === key
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-background text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "webshop" ? <WebshopSettingsTab /> : null}
      {tab === "adi" ? <AdiSettingsTab /> : null}
      {tab === "adiwebstore" ? <AdiWebstoreSettingsTab /> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared field helpers                                                */
/* ------------------------------------------------------------------ */

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <h2 className="font-semibold">{title}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {children}
        </div>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor} className="text-sm">
        {label}
      </Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function ToggleField({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  return (
    <div className="grid gap-1.5">
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={checked} onCheckedChange={(v) => onChange(v === true)} />
        {label}
      </label>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

const selectClass =
  "border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const hex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000";
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={hex}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 shrink-0 cursor-pointer rounded border p-0.5"
        />
        <Input value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
    </Field>
  );
}

function ImageField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const { upload, loading } = useFrappeFileUpload();
  async function onSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const uploaded = await upload(file, { isPrivate: false });
      onChange(uploaded.file_url);
      toast.success("Image uploaded");
    } catch {
      toast.error("Could not upload the image, please try again");
    }
  }
  return (
    <Field label={label}>
      <div className="flex items-center gap-3">
        <div className="relative size-12 shrink-0 overflow-hidden rounded bg-muted">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="size-full object-cover" />
          ) : null}
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted">
          {loading ? <Loader2 className="size-4 animate-spin" /> : null}
          {loading ? "Uploading..." : "Upload"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onSelect}
            disabled={loading}
          />
        </label>
      </div>
    </Field>
  );
}

/* ------------------------------------------------------------------ */
/* Webshop Settings                                                    */
/* ------------------------------------------------------------------ */

function WebshopSettingsTab() {
  const { settings, mutate, isLoading } = useAdminWebshopSettings(true);
  const [form, setForm] = useState<WebshopSettingsForm>({});
  const [saving, setSaving] = useState(false);
  const { call: save } = useFrappePostCall(
    "gitabook_next.website_api.admin_save_webshop_settings"
  );

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  function set<K extends keyof WebshopSettingsForm>(
    field: K,
    value: WebshopSettingsForm[K]
  ) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function onSave() {
    setSaving(true);
    try {
      const res = await save({ values: form });
      const out = res?.message ?? res;
      setForm(out);
      toast.success("Webshop Settings saved");
      mutate();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message ? err.message : "Could not save"
      );
    } finally {
      setSaving(false);
    }
  }

  if (isLoading && !settings) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionCard title="Filters &amp; Categories">
        <ToggleField
          label="Hide Variants"
          checked={!!form.hide_variants}
          onChange={(v) => set("hide_variants", v ? 1 : 0)}
        />
        <ToggleField
          label="Enable Variant Selection"
          checked={!!form.enable_variants}
          onChange={(v) => set("enable_variants", v ? 1 : 0)}
        />
        <ToggleField
          label="Enable Field Filters (Categories)"
          checked={!!form.enable_field_filters}
          onChange={(v) => set("enable_field_filters", v ? 1 : 0)}
        />
        <ToggleField
          label="Enable Attribute Filters"
          checked={!!form.enable_attribute_filters}
          onChange={(v) => set("enable_attribute_filters", v ? 1 : 0)}
        />
        <ToggleField
          label="Enable Shopping Cart"
          checked={!!form.enabled}
          onChange={(v) => set("enabled", v ? 1 : 0)}
        />
      </SectionCard>

      <SectionCard title="Display Settings">
        <ToggleField
          label="Show Price"
          checked={!!form.show_price}
          onChange={(v) => set("show_price", v ? 1 : 0)}
        />
        <ToggleField
          label="Hide Price for Guest"
          checked={!!form.hide_price_for_guest}
          onChange={(v) => set("hide_price_for_guest", v ? 1 : 0)}
        />
        <ToggleField
          label="Show Stock Availability"
          checked={!!form.show_stock_availability}
          onChange={(v) => set("show_stock_availability", v ? 1 : 0)}
        />
        <ToggleField
          label="Show Stock Quantity"
          checked={!!form.show_quantity_in_website}
          onChange={(v) => set("show_quantity_in_website", v ? 1 : 0)}
        />
        <ToggleField
          label="Allow items not in stock to be added to cart"
          checked={!!form.allow_items_not_in_stock}
          onChange={(v) => set("allow_items_not_in_stock", v ? 1 : 0)}
        />
        <ToggleField
          label="Show Apply Coupon Code"
          checked={!!form.show_apply_coupon_code_in_website}
          onChange={(v) =>
            set("show_apply_coupon_code_in_website", v ? 1 : 0)
          }
        />
        <ToggleField
          label="Show Contact Us Button"
          checked={!!form.show_contact_us_button}
          onChange={(v) => set("show_contact_us_button", v ? 1 : 0)}
        />
        <ToggleField
          label="Show Public Attachments"
          checked={!!form.show_attachments}
          onChange={(v) => set("show_attachments", v ? 1 : 0)}
        />
        <ToggleField
          label="Login Required to View Products"
          checked={!!form.login_required_to_view_products}
          onChange={(v) => set("login_required_to_view_products", v ? 1 : 0)}
        />
      </SectionCard>

      <SectionCard title="Shopping Cart">
        <Field label="Company">
          <Input
            value={form.company ?? ""}
            onChange={(e) => set("company", e.target.value)}
          />
        </Field>
        <Field label="Price List">
          <Input
            value={form.price_list ?? ""}
            onChange={(e) => set("price_list", e.target.value)}
          />
        </Field>
        <Field label="Default Customer Group">
          <Input
            value={form.default_customer_group ?? ""}
            onChange={(e) => set("default_customer_group", e.target.value)}
          />
        </Field>
        <Field
          label="Quotation Series"
          hint="Naming series, e.g. SAL-QTN-.YYYY.-"
        >
          <Input
            value={form.quotation_series ?? ""}
            onChange={(e) => set("quotation_series", e.target.value)}
          />
        </Field>
        <Field label="Products per Page">
          <Input
            type="number"
            value={form.products_per_page ?? ""}
            onChange={(e) => set("products_per_page", Number(e.target.value))}
          />
        </Field>
        <Field label="Slideshow (Website Slideshow)">
          <Input
            value={form.slideshow ?? ""}
            onChange={(e) => set("slideshow", e.target.value)}
          />
        </Field>
        <ToggleField
          label="Allow non-website items in cart/quotation"
          checked={!!form.allow_non_website_items_in_cart_quotation}
          onChange={(v) =>
            set("allow_non_website_items_in_cart_quotation", v ? 1 : 0)
          }
        />
      </SectionCard>

      <SectionCard title="Checkout Settings">
        <ToggleField
          label="Enable Checkout"
          checked={!!form.enable_checkout}
          onChange={(v) => set("enable_checkout", v ? 1 : 0)}
        />
        <Field label="Payment Success Url">
          <select
            value={form.payment_success_url ?? ""}
            onChange={(e) => set("payment_success_url", e.target.value)}
            className={selectClass}
          >
            <option value="">—</option>
            <option value="Orders">Orders</option>
            <option value="Invoices">Invoices</option>
            <option value="My Account">My Account</option>
          </select>
        </Field>
        <Field label="Payment Gateway Account">
          <Input
            value={form.payment_gateway_account ?? ""}
            onChange={(e) => set("payment_gateway_account", e.target.value)}
          />
        </Field>
        <ToggleField
          label="Save Quotations as Draft"
          checked={!!form.save_quotations_as_draft}
          onChange={(v) => set("save_quotations_as_draft", v ? 1 : 0)}
        />
        <ToggleField
          label="Show Price in Quotation"
          checked={!!form.show_price_in_quotation}
          onChange={(v) => set("show_price_in_quotation", v ? 1 : 0)}
        />
      </SectionCard>

      <SectionCard title="Add-ons">
        <ToggleField
          label="Enable Wishlist"
          checked={!!form.enable_wishlist}
          onChange={(v) => set("enable_wishlist", v ? 1 : 0)}
        />
        <ToggleField
          label="Enable Reviews and Ratings"
          checked={!!form.enable_reviews}
          onChange={(v) => set("enable_reviews", v ? 1 : 0)}
        />
        <ToggleField
          label="Enable Recommendations"
          checked={!!form.enable_recommendations}
          onChange={(v) => set("enable_recommendations", v ? 1 : 0)}
        />
      </SectionCard>

      <SectionCard title="Guest Display &amp; Search">
        <Field label="Redirect on Action" hint="e.g. /login">
          <Input
            value={form.redirect_on_action ?? ""}
            onChange={(e) => set("redirect_on_action", e.target.value)}
          />
        </Field>
        <ToggleField
          label="Enable Redisearch"
          checked={!!form.is_redisearch_enabled}
          onChange={(v) => set("is_redisearch_enabled", v ? 1 : 0)}
          hint="Needs a Redis Stack module — leave off unless that's configured."
        />
      </SectionCard>

      <div className="flex justify-end">
        <Button onClick={onSave} disabled={saving} size="lg">
          {saving ? <Loader2 className="size-4 animate-spin" /> : null}
          Save Webshop Settings
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Adi Settings (Website Settings -> Adi Settings tab)                 */
/* ------------------------------------------------------------------ */

function AdiSettingsTab() {
  const { settings, mutate, isLoading } = useAdminAdiSettings(true);
  const [form, setForm] = useState<AdiSettingsForm>({});
  const [saving, setSaving] = useState(false);
  const { call: save } = useFrappePostCall(
    "gitabook_next.website_api.admin_save_adi_settings"
  );

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  function set<K extends keyof AdiSettingsForm>(
    field: K,
    value: AdiSettingsForm[K]
  ) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function onSave() {
    setSaving(true);
    try {
      const res = await save({ values: form });
      const out = res?.message ?? res;
      setForm(out);
      toast.success("Adi Settings saved");
      mutate();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message ? err.message : "Could not save"
      );
    } finally {
      setSaving(false);
    }
  }

  if (isLoading && !settings) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionCard title="Theme &amp; Homepage">
        <Field label="Default Website Theme">
          <select
            value={form.default_website_theme ?? "Light"}
            onChange={(e) => set("default_website_theme", e.target.value)}
            className={selectClass}
          >
            <option value="Light">Light</option>
            <option value="Dark">Dark</option>
          </select>
        </Field>
        <Field
          label="Homepage Design"
          hint="Preview each design at /demos"
        >
          <select
            value={form.homepage_design ?? "classic"}
            onChange={(e) => set("homepage_design", e.target.value)}
            className={selectClass}
          >
            {[
              "classic",
              "bookstore",
              "ecommerce",
              "portal",
              "personal",
              "erpnext",
              "custom",
            ].map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Homepage Title">
          <Input
            value={form.homepage_title ?? ""}
            onChange={(e) => set("homepage_title", e.target.value)}
          />
        </Field>
        <Field label="Homepage Tagline">
          <Input
            value={form.homepage_tagline ?? ""}
            onChange={(e) => set("homepage_tagline", e.target.value)}
          />
        </Field>
        <Field label="CTA Label">
          <Input
            value={form.homepage_cta_label ?? ""}
            onChange={(e) => set("homepage_cta_label", e.target.value)}
          />
        </Field>
        <Field label="CTA URL">
          <Input
            value={form.homepage_cta_url ?? ""}
            onChange={(e) => set("homepage_cta_url", e.target.value)}
          />
        </Field>
      </SectionCard>

      <SectionCard title="Navbar &amp; Footer">
        <Field label="Navbar Style">
          <select
            value={form.navbar_style ?? "Default"}
            onChange={(e) => set("navbar_style", e.target.value)}
            className={selectClass}
          >
            <option value="Default">Default</option>
            <option value="Plain">Plain</option>
            <option value="Gradient">Gradient</option>
          </select>
        </Field>
        <Field label="Navbar Text">
          <select
            value={form.navbar_text ?? "Light"}
            onChange={(e) => set("navbar_text", e.target.value)}
            className={selectClass}
          >
            <option value="Light">Light</option>
            <option value="Dark">Dark</option>
          </select>
        </Field>
        {form.navbar_style === "Plain" ? (
          <ColorField
            label="Navbar Color"
            value={form.navbar_color ?? ""}
            onChange={(v) => set("navbar_color", v)}
          />
        ) : null}
        {form.navbar_style === "Gradient" ? (
          <>
            <ColorField
              label="Navbar Gradient From"
              value={form.navbar_gradient_from ?? ""}
              onChange={(v) => set("navbar_gradient_from", v)}
            />
            <ColorField
              label="Navbar Gradient To"
              value={form.navbar_gradient_to ?? ""}
              onChange={(v) => set("navbar_gradient_to", v)}
            />
          </>
        ) : null}
        <ToggleField
          label="Dark Navbar in Light Mode"
          checked={form.navbar_dark_bg !== 0}
          onChange={(v) => set("navbar_dark_bg", v ? 1 : 0)}
        />
        <ImageField
          label="Navbar Logo"
          value={form.navbar_logo ?? ""}
          onChange={(v) => set("navbar_logo", v)}
        />
        <ToggleField
          label="Hide App Name in Footer"
          checked={!!form.hide_footer_app_name}
          onChange={(v) => set("hide_footer_app_name", v ? 1 : 0)}
        />
        <ToggleField
          label="Dark Footer in Light Mode"
          checked={form.footer_dark_bg !== 0}
          onChange={(v) => set("footer_dark_bg", v ? 1 : 0)}
        />
        <ColorField
          label="Footer Background Color"
          value={form.footer_color ?? ""}
          onChange={(v) => set("footer_color", v)}
        />
        <Field label="Footer Contact Email">
          <Input
            value={form.contact_email ?? ""}
            onChange={(e) => set("contact_email", e.target.value)}
          />
        </Field>
        <Field label="Footer Contact Text">
          <Input
            value={form.footer_contact_text ?? ""}
            onChange={(e) => set("footer_contact_text", e.target.value)}
          />
        </Field>
      </SectionCard>

      <SectionCard title="Brand Colors">
        <ColorField
          label="Brand Primary Color"
          value={form.brand_primary_color ?? ""}
          onChange={(v) => set("brand_primary_color", v)}
        />
        <ColorField
          label="Brand Secondary Color"
          value={form.brand_secondary_color ?? ""}
          onChange={(v) => set("brand_secondary_color", v)}
        />
      </SectionCard>

      <SectionCard title="Signup Terms">
        <ToggleField
          label="Require Terms on Signup"
          checked={!!form.require_terms}
          onChange={(v) => set("require_terms", v ? 1 : 0)}
        />
        <div className="sm:col-span-2 lg:col-span-3">
          <Field label="Terms &amp; Conditions Content">
            <Textarea
              value={form.terms_content ?? ""}
              onChange={(e) => set("terms_content", e.target.value)}
              rows={5}
            />
          </Field>
        </div>
      </SectionCard>

      <div className="flex justify-end">
        <Button onClick={onSave} disabled={saving} size="lg">
          {saving ? <Loader2 className="size-4 animate-spin" /> : null}
          Save Adi Settings
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* AdiWebstore Settings                                                 */
/* ------------------------------------------------------------------ */

function emptyPaymentMethod(): AdiWebstorePaymentMethod {
  return { enabled: 1, title: "", payment_type: "UPI" };
}

function emptyCodCharge(): AdiWebstoreCodCharge {
  return { account_head: "", charge_name: "", charge_amount: 0, max_amount: 0 };
}

function emptySocialLink(): AdiWebstoreSocialLink {
  return { platform: "Facebook", url: "" };
}

function AdiWebstoreSettingsTab() {
  const { settings, mutate, isLoading } = useAdminAdiwebstoreSettings(true);
  const [form, setForm] = useState<AdiWebstoreSettingsForm>({});
  const [saving, setSaving] = useState(false);
  const { call: save } = useFrappePostCall(
    "gitabook_next.website_api.admin_save_adiwebstore_settings"
  );

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  function set<K extends keyof AdiWebstoreSettingsForm>(
    field: K,
    value: AdiWebstoreSettingsForm[K]
  ) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function setMethodRow(i: number, patch: Partial<AdiWebstorePaymentMethod>) {
    setForm((f) => ({
      ...f,
      payment_methods: (f.payment_methods ?? []).map((row, idx) =>
        idx === i ? { ...row, ...patch } : row
      ),
    }));
  }

  function setChargeRow(i: number, patch: Partial<AdiWebstoreCodCharge>) {
    setForm((f) => ({
      ...f,
      cod_charges: (f.cod_charges ?? []).map((row, idx) =>
        idx === i ? { ...row, ...patch } : row
      ),
    }));
  }

  function setSocialLinkRow(i: number, patch: Partial<AdiWebstoreSocialLink>) {
    setForm((f) => ({
      ...f,
      social_links: (f.social_links ?? []).map((row, idx) =>
        idx === i ? { ...row, ...patch } : row
      ),
    }));
  }

  async function onSave() {
    setSaving(true);
    try {
      const res = await save({ values: form });
      const out = res?.message ?? res;
      setForm(out);
      toast.success("AdiWebstore Settings saved");
      mutate();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message ? err.message : "Could not save"
      );
    } finally {
      setSaving(false);
    }
  }

  if (isLoading && !settings) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  const methods = form.payment_methods ?? [];
  const charges = form.cod_charges ?? [];
  const socialLinks = form.social_links ?? [];

  return (
    <div className="space-y-4">
      <SectionCard title="Shop Page">
        <Field label="Price List" hint="Falls back to Webshop Settings, then Standard Selling">
          <Input
            value={form.price_list ?? ""}
            onChange={(e) => set("price_list", e.target.value)}
          />
        </Field>
        <Field label="Products per Page">
          <Input
            type="number"
            value={form.products_per_page ?? ""}
            onChange={(e) => set("products_per_page", Number(e.target.value))}
          />
        </Field>
        <Field label="Homepage Slideshow">
          <Input
            value={form.homepage_slideshow ?? ""}
            onChange={(e) => set("homepage_slideshow", e.target.value)}
          />
        </Field>
        <Field label="Slideshow Style">
          <select
            value={form.slideshow_style ?? "Showcase"}
            onChange={(e) => set("slideshow_style", e.target.value)}
            className={selectClass}
          >
            <option value="Showcase">Showcase</option>
            <option value="Banner">Banner</option>
            <option value="Photo">Photo</option>
          </select>
        </Field>
        <Field label="Homepage Category Limit">
          <Input
            type="number"
            value={form.homepage_category_limit ?? ""}
            onChange={(e) =>
              set("homepage_category_limit", Number(e.target.value))
            }
          />
        </Field>
        <Field
          label="Homepage New Arrivals Limit"
          hint="Shown initially, and loaded per click of Load more"
        >
          <Input
            type="number"
            value={form.homepage_new_arrivals_limit ?? ""}
            onChange={(e) =>
              set("homepage_new_arrivals_limit", Number(e.target.value))
            }
          />
        </Field>
        <ToggleField
          label="Show Cart Icon in Navbar"
          checked={form.show_cart_icon !== 0}
          onChange={(v) => set("show_cart_icon", v ? 1 : 0)}
        />
        <ToggleField
          label="Show Language Switcher (EN | हिं)"
          checked={form.show_language_switcher !== 0}
          onChange={(v) => set("show_language_switcher", v ? 1 : 0)}
        />
        <Field label="Default Language">
          <select
            value={form.default_language ?? "English"}
            onChange={(e) => set("default_language", e.target.value)}
            className={selectClass}
          >
            <option value="English">English</option>
            <option value="Hindi">Hindi</option>
          </select>
        </Field>
      </SectionCard>

      <SectionCard title="Floating Deal Widget">
        <ToggleField
          label="Enable Deal Floating Widget"
          checked={form.enable_deal_floating_widget !== 0}
          onChange={(v) => set("enable_deal_floating_widget", v ? 1 : 0)}
          hint="A small corner bubble on every page linking to the live Deal of the Day, with its own popup and Add to Cart."
        />
        <Field label="Widget Position">
          <select
            value={form.deal_widget_position ?? "Middle Right"}
            onChange={(e) =>
              set(
                "deal_widget_position",
                e.target.value as AdiWebstoreSettingsForm["deal_widget_position"]
              )
            }
            className={selectClass}
          >
            <option value="Top Left">Top Left</option>
            <option value="Top Right">Top Right</option>
            <option value="Top Center">Top Center</option>
            <option value="Middle Left">Middle Left</option>
            <option value="Middle Right">Middle Right</option>
            <option value="Bottom Left">Bottom Left</option>
            <option value="Bottom Right">Bottom Right</option>
          </select>
        </Field>
        <ToggleField
          label="Show Deal Icon"
          checked={form.show_deal_pill !== 0}
          onChange={(v) => set("show_deal_pill", v ? 1 : 0)}
          hint="Opens the Deal of the Day popup. Only appears when a deal is live."
        />
        <ToggleField
          label="Show Wishlist Icon"
          checked={form.show_wishlist_pill !== 0}
          onChange={(v) => set("show_wishlist_pill", v ? 1 : 0)}
          hint="Also requires Wishlist to be enabled in Webshop Settings."
        />
        <ToggleField
          label="Show Cart Icon"
          checked={form.show_cart_pill !== 0}
          onChange={(v) => set("show_cart_pill", v ? 1 : 0)}
        />
        <ToggleField
          label="Show Custom Icon"
          checked={form.show_custom_pill === 1}
          onChange={(v) => set("show_custom_pill", v ? 1 : 0)}
          hint="An extra icon linking anywhere you like — WhatsApp, an offers page, etc."
        />
        {form.show_custom_pill === 1 ? (
          <>
            <Field
              label="Custom Icon"
              hint="WhatsApp renders in its brand green; the others use the site's own colors."
            >
              <select
                value={form.custom_pill_icon ?? "WhatsApp"}
                onChange={(e) =>
                  set(
                    "custom_pill_icon",
                    e.target.value as AdiWebstoreSettingsForm["custom_pill_icon"]
                  )
                }
                className={selectClass}
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Link">Link</option>
                <option value="Phone">Phone</option>
                <option value="Mail">Mail</option>
                <option value="Message">Message</option>
              </select>
            </Field>
            <Field label="Custom Icon Label">
              <Input
                value={form.custom_pill_label ?? ""}
                onChange={(e) => set("custom_pill_label", e.target.value)}
                placeholder="e.g. Chat on WhatsApp"
              />
            </Field>
            <Field
              label="Custom Icon URL"
              hint="Internal path (/offers) or full URL (https://wa.me/...)."
            >
              <Input
                value={form.custom_pill_url ?? ""}
                onChange={(e) => set("custom_pill_url", e.target.value)}
                placeholder="/offers or https://wa.me/91..."
              />
            </Field>
          </>
        ) : null}
      </SectionCard>

      <SectionCard title="Mobile Number Prompt">
        <ToggleField
          label="Ask Mobile Number"
          checked={form.ask_mobile_number !== 0}
          onChange={(v) => set("ask_mobile_number", v ? 1 : 0)}
        />
        <Field label="Re-ask Interval (Minutes)">
          <Input
            type="number"
            value={form.ask_mobile_interval ?? ""}
            onChange={(e) =>
              set("ask_mobile_interval", Number(e.target.value))
            }
          />
        </Field>
      </SectionCard>

      <SectionCard title="Cart &amp; Checkout">
        <Field label="Company">
          <Input
            value={form.company ?? ""}
            onChange={(e) => set("company", e.target.value)}
          />
        </Field>
        <Field label="Default Customer Group">
          <Input
            value={form.default_customer_group ?? ""}
            onChange={(e) => set("default_customer_group", e.target.value)}
          />
        </Field>
        <Field label="Delivery Days">
          <Input
            type="number"
            value={form.delivery_days ?? ""}
            onChange={(e) => set("delivery_days", Number(e.target.value))}
          />
        </Field>
        <Field label="Shipping Rule">
          <Input
            value={form.shipping_rule ?? ""}
            onChange={(e) => set("shipping_rule", e.target.value)}
          />
        </Field>
        <div className="sm:col-span-2 lg:col-span-3">
          <Field label="Checkout Note">
            <Textarea
              value={form.checkout_note ?? ""}
              onChange={(e) => set("checkout_note", e.target.value)}
              rows={2}
            />
          </Field>
        </div>
        <ToggleField
          label="GST Included in Item Price"
          checked={form.gst_included_in_price !== 0}
          onChange={(v) => set("gst_included_in_price", v ? 1 : 0)}
        />
      </SectionCard>

      <SectionCard title="Homepage Hero">
        <ImageField
          label="Hero Photo"
          value={form.hero_photo ?? ""}
          onChange={(v) => set("hero_photo", v)}
        />
        <ToggleField
          label="Full Width"
          checked={!!form.hero_full_width}
          onChange={(v) => set("hero_full_width", v ? 1 : 0)}
        />
        <ToggleField
          label="Maintain Image Aspect Ratio"
          checked={!!form.hero_keep_aspect}
          onChange={(v) => set("hero_keep_aspect", v ? 1 : 0)}
        />
        <Field label="Hero Title">
          <Input
            value={form.hero_title ?? ""}
            onChange={(e) => set("hero_title", e.target.value)}
          />
        </Field>
        <Field label="Hero Tagline">
          <Input
            value={form.hero_tagline ?? ""}
            onChange={(e) => set("hero_tagline", e.target.value)}
          />
        </Field>
        <Field label="Primary Button Label">
          <Input
            value={form.hero_primary_label ?? ""}
            onChange={(e) => set("hero_primary_label", e.target.value)}
          />
        </Field>
        <Field label="Primary Button URL">
          <Input
            value={form.hero_primary_url ?? ""}
            onChange={(e) => set("hero_primary_url", e.target.value)}
          />
        </Field>
        <Field label="Secondary Button Label">
          <Input
            value={form.hero_secondary_label ?? ""}
            onChange={(e) => set("hero_secondary_label", e.target.value)}
          />
        </Field>
        <Field label="Secondary Button URL">
          <Input
            value={form.hero_secondary_url ?? ""}
            onChange={(e) => set("hero_secondary_url", e.target.value)}
          />
        </Field>
      </SectionCard>

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Payment Methods</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                set("payment_methods", [...methods, emptyPaymentMethod()])
              }
            >
              <Plus className="size-4" />
              Add method
            </Button>
          </div>
          <div className="space-y-3">
            {methods.length ? (
              methods.map((m, i) => (
                <div key={i} className="space-y-3 rounded-lg border p-3">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Title">
                      <Input
                        value={m.title ?? ""}
                        onChange={(e) =>
                          setMethodRow(i, { title: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Payment Type">
                      <select
                        value={m.payment_type ?? "UPI"}
                        onChange={(e) =>
                          setMethodRow(i, { payment_type: e.target.value })
                        }
                        className={selectClass}
                      >
                        {[
                          "UPI",
                          "Razorpay",
                          "Cash on Delivery",
                          "Card",
                          "Bank Transfer",
                          "Other",
                        ].map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Offer Tag">
                      <Input
                        value={m.offer_tag ?? ""}
                        onChange={(e) =>
                          setMethodRow(i, { offer_tag: e.target.value })
                        }
                      />
                    </Field>
                    <ToggleField
                      label="Enabled"
                      checked={m.enabled !== 0}
                      onChange={(v) => setMethodRow(i, { enabled: v ? 1 : 0 })}
                    />
                    {m.payment_type === "UPI" ? (
                      <Field label="UPI ID">
                        <Input
                          value={m.upi_id ?? ""}
                          onChange={(e) =>
                            setMethodRow(i, { upi_id: e.target.value })
                          }
                        />
                      </Field>
                    ) : null}
                    <div className="sm:col-span-2 lg:col-span-3">
                      <Field label="Instructions">
                        <Textarea
                          value={m.instructions ?? ""}
                          onChange={(e) =>
                            setMethodRow(i, { instructions: e.target.value })
                          }
                          rows={2}
                        />
                      </Field>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() =>
                      set(
                        "payment_methods",
                        methods.filter((_, idx) => idx !== i)
                      )
                    }
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No payment methods yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <SectionCard title="Cash on Delivery">
        <Field label="COD Applicable Max Amount" hint="Blank = no limit">
          <Input
            type="number"
            value={form.cod_max_amount ?? ""}
            onChange={(e) => set("cod_max_amount", Number(e.target.value))}
          />
        </Field>
      </SectionCard>

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">COD Charges</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => set("cod_charges", [...charges, emptyCodCharge()])}
            >
              <Plus className="size-4" />
              Add tier
            </Button>
          </div>
          <div className="space-y-3">
            {charges.length ? (
              charges.map((c, i) => (
                <div
                  key={i}
                  className="grid items-end gap-3 rounded-lg border p-3 sm:grid-cols-2 lg:grid-cols-5"
                >
                  <Field label="Account Head">
                    <Input
                      value={c.account_head ?? ""}
                      onChange={(e) =>
                        setChargeRow(i, { account_head: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Charge Name">
                    <Input
                      value={c.charge_name ?? ""}
                      onChange={(e) =>
                        setChargeRow(i, { charge_name: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Charge Amount">
                    <Input
                      type="number"
                      value={c.charge_amount ?? ""}
                      onChange={(e) =>
                        setChargeRow(i, {
                          charge_amount: Number(e.target.value),
                        })
                      }
                    />
                  </Field>
                  <Field label="For Amount Less Than">
                    <Input
                      type="number"
                      value={c.max_amount ?? ""}
                      onChange={(e) =>
                        setChargeRow(i, { max_amount: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() =>
                      set(
                        "cod_charges",
                        charges.filter((_, idx) => idx !== i)
                      )
                    }
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No COD charge tiers yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <SectionCard title="Razorpay">
        <Field label="Key ID">
          <Input
            value={form.razorpay_key_id ?? ""}
            onChange={(e) => set("razorpay_key_id", e.target.value)}
          />
        </Field>
        <Field label="Key Secret">
          <Input
            type="password"
            value={form.razorpay_key_secret ?? ""}
            onChange={(e) => set("razorpay_key_secret", e.target.value)}
          />
        </Field>
      </SectionCard>

      <SectionCard title="SEO">
        <Field label="Site Meta Title" hint="Falls back to site name">
          <Input
            value={form.seo_title ?? ""}
            onChange={(e) => set("seo_title", e.target.value)}
          />
        </Field>
        <Field label="Meta Keywords">
          <Input
            value={form.seo_keywords ?? ""}
            onChange={(e) => set("seo_keywords", e.target.value)}
          />
        </Field>
        <ImageField
          label="Social Share Image (OG)"
          value={form.seo_og_image ?? ""}
          onChange={(v) => set("seo_og_image", v)}
        />
        <div className="sm:col-span-2 lg:col-span-3">
          <Field label="Site Meta Description">
            <Textarea
              value={form.seo_description ?? ""}
              onChange={(e) => set("seo_description", e.target.value)}
              rows={2}
            />
          </Field>
        </div>
      </SectionCard>

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Footer — Social Links</h2>
              <p className="text-sm text-muted-foreground">
                Shown as icons in the site footer, right after the address.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                set("social_links", [...socialLinks, emptySocialLink()])
              }
            >
              <Plus className="size-4" />
              Add link
            </Button>
          </div>
          <div className="space-y-3">
            {socialLinks.length ? (
              socialLinks.map((link, i) => (
                <div key={i} className="flex items-end gap-3 rounded-lg border p-3">
                  <div className="grid flex-1 gap-3 sm:grid-cols-2">
                    <Field label="Platform">
                      <select
                        value={link.platform ?? "Facebook"}
                        onChange={(e) =>
                          setSocialLinkRow(i, {
                            platform: e.target
                              .value as AdiWebstoreSocialLink["platform"],
                          })
                        }
                        className={selectClass}
                      >
                        {[
                          "Facebook",
                          "Instagram",
                          "Twitter / X",
                          "YouTube",
                          "LinkedIn",
                          "WhatsApp",
                          "Telegram",
                          "Website",
                        ].map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Link">
                      <Input
                        value={link.url ?? ""}
                        onChange={(e) =>
                          setSocialLinkRow(i, { url: e.target.value })
                        }
                        placeholder="https://instagram.com/yourshop"
                      />
                    </Field>
                    <div className="sm:col-span-2">
                      <ImageField
                        label="Custom Icon (optional — falls back to the platform's own logo)"
                        value={link.custom_icon ?? ""}
                        onChange={(v) => setSocialLinkRow(i, { custom_icon: v })}
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() =>
                      set(
                        "social_links",
                        socialLinks.filter((_, idx) => idx !== i)
                      )
                    }
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No social links yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={onSave} disabled={saving} size="lg">
          {saving ? <Loader2 className="size-4 animate-spin" /> : null}
          Save AdiWebstore Settings
        </Button>
      </div>
    </div>
  );
}
