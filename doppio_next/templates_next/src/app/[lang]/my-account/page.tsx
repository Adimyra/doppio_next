"use client";

import { useEffect, useRef, useState } from "react";
import { useFrappeGetCall, useFrappePostCall } from "frappe-react-sdk";
import { useI18n, useLangRouter } from "@/lib/i18n";
import {
  Camera,
  Check,
  Mail,
  Newspaper,
  ChevronLeft,
  ChevronRight,
  FileText,
  LifeBuoy,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { FadeIn } from "@/components/motion";
import { LogoutConfirmDialog } from "@/components/logout-dialog";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { INDIAN_STATES } from "@/lib/india-states";
import {
  useMyAddressesManaged,
  type SavedAddress,
} from "@/lib/shop";
import { cn } from "@/lib/utils";
import { useRequireAuth } from "@/lib/use-require-auth";
import { useSessionUser, useWebsiteSettings } from "@/lib/website-settings";

interface PortalSection {
  title: string;
  doctype?: string;
  /** branded SPA page (language-aware) */
  route?: string;
  /** server-rendered page outside the SPA */
  href?: string;
}

interface PortalListRow {
  name: string;
  date: string;
  subject?: string;
  status?: string;
  total?: number;
  currency?: string;
}

interface PortalList {
  has_status: boolean;
  has_total: boolean;
  has_subject: boolean;
  rows: PortalListRow[];
}

function sectionIcon(section: PortalSection) {
  if (section.route === "/newsletters") return Mail;
  if (section.route === "/blog") return Newspaper;
  const doctype = section.doctype ?? "";
  if (doctype === "Issue") return LifeBuoy;
  if (doctype === "Address") return MapPin;
  if (doctype.includes("Invoice")) return FileText;
  return Package;
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

type UsernameCheck =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "available" }
  | { state: "taken" }
  | { state: "invalid" };

function ProfileSection() {
  const { t } = useI18n();
  const ws = useWebsiteSettings();
  const { sessionUser, refresh } = useSessionUser();
  const { call: updateProfile } = useFrappePostCall(
    "gitabook_next.website_api.update_my_profile"
  );
  const { call: checkUsername } = useFrappePostCall(
    "gitabook_next.website_api.check_username_availability"
  );
  const { call: updatePhoto } = useFrappePostCall(
    "gitabook_next.website_api.update_my_profile_image"
  );

  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [mobileNo, setMobileNo] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [usernameCheck, setUsernameCheck] = useState<UsernameCheck>({
    state: "idle",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sessionUser) {
      setFirstName(sessionUser.first_name ?? "");
      setLastName(sessionUser.last_name ?? "");
      setMobileNo(sessionUser.mobile_no ?? "");
      setPhone(sessionUser.phone ?? "");
      setUsername(sessionUser.username ?? "");
      setUsernameCheck({ state: "idle" });
    }
  }, [sessionUser]);

  // live availability check, debounced while the user types
  useEffect(() => {
    const value = username.trim().toLowerCase();
    // unchanged from the saved username — nothing to check
    if (!editing || value === (sessionUser?.username ?? "")) {
      setUsernameCheck({ state: "idle" });
      return;
    }
    if (!/^[a-z0-9][a-z0-9._]{2,29}$/.test(value)) {
      setUsernameCheck({ state: "invalid" });
      return;
    }
    setUsernameCheck({ state: "checking" });
    const handle = setTimeout(async () => {
      try {
        const res = await checkUsername({ username: value });
        const out = res?.message ?? res;
        setUsernameCheck({ state: out?.available ? "available" : "taken" });
      } catch {
        setUsernameCheck({ state: "idle" });
      }
    }, 450);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, editing, sessionUser?.username]);

  async function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t("account.phototoobig"));
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      await updatePhoto({
        filename: file.name,
        content: dataUrl.split(",", 2)[1] ?? "",
      });
      refresh();
      toast.success(t("account.toast.photoupdated"));
    } catch {
      toast.error(t("account.toast.photofail"));
    } finally {
      setUploading(false);
    }
  }

  const usernameBlocked =
    usernameCheck.state === "taken" ||
    usernameCheck.state === "invalid" ||
    usernameCheck.state === "checking";

  async function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (usernameBlocked) return;
    setSaving(true);
    try {
      await updateProfile({
        first_name: firstName,
        last_name: lastName,
        mobile_no: mobileNo,
        phone,
        username: username.trim().toLowerCase(),
      });
      refresh();
      setEditing(false);
      toast.success(t("account.toast.profileupdated"));
    } catch {
      toast.error(t("account.toast.profilefail"));
    } finally {
      setSaving(false);
    }
  }

  if (!sessionUser) {
    return (
      <Card>
        <CardContent className="flex items-center gap-4 py-8">
          <Skeleton className="size-16 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <div className="relative shrink-0">
            <Avatar className="size-16">
              {sessionUser.user_image ? (
                <AvatarImage
                  src={sessionUser.user_image}
                  alt={sessionUser.full_name ?? ""}
                />
              ) : null}
              <AvatarFallback className="bg-primary/10 text-xl text-primary">
                {(sessionUser.full_name ?? "?").slice(0, 1).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              aria-label={t("account.changephoto")}
              title={t("account.changephoto")}
              className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-sm transition-transform hover:scale-105 disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Camera className="size-3.5" />
              )}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={onPickPhoto}
            />
          </div>
          <div className="min-w-0">
            <CardTitle className="truncate text-xl">
              {sessionUser.full_name}
            </CardTitle>
            <CardDescription className="truncate">
              {sessionUser.username ? (
                <span className="font-medium text-primary">
                  {sessionUser.username}
                </span>
              ) : null}
              {sessionUser.username ? " · " : ""}
              {sessionUser.email}
            </CardDescription>
          </div>
        </div>
        {!editing ? (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil className="size-4" />
            {t("account.editprofile")}
          </Button>
        ) : null}
      </CardHeader>
      <Separator />
      <CardContent className="pt-6">
        {editing ? (
          <form onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="first-name">{t("account.firstname")}</Label>
              <Input
                id="first-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="last-name">{t("account.lastname")}</Label>
              <Input
                id="last-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="mobile-no">{t("account.mobile")}</Label>
              <Input
                id="mobile-no"
                type="tel"
                value={mobileNo}
                onChange={(e) => setMobileNo(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">{t("account.phone")}</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t("account.phoneph")}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="username">{t("account.username")}</Label>
              <div className="relative max-w-sm">
                <UserRound className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="username"
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value.toLowerCase())
                  }
                  className="pr-9 pl-9"
                  autoComplete="off"
                  spellCheck={false}
                />
                <span className="absolute top-1/2 right-3 -translate-y-1/2">
                  {usernameCheck.state === "checking" ? (
                    <Loader2 className="size-4 animate-spin text-muted-foreground" />
                  ) : usernameCheck.state === "available" ? (
                    <Check className="size-4 text-green-600" />
                  ) : usernameCheck.state === "taken" ||
                    usernameCheck.state === "invalid" ? (
                    <X className="size-4 text-destructive" />
                  ) : null}
                </span>
              </div>
              <p
                className={cn(
                  "text-xs",
                  usernameCheck.state === "available"
                    ? "font-medium text-green-600"
                    : usernameCheck.state === "taken"
                      ? "font-medium text-destructive"
                      : "text-muted-foreground"
                )}
              >
                {usernameCheck.state === "available"
                  ? `✓ "${username.trim().toLowerCase()}" — ${t("account.usernameavailable")}`
                  : usernameCheck.state === "taken"
                    ? t("account.usernametaken")
                    : usernameCheck.state === "checking"
                      ? t("account.usernamechecking")
                      : t("account.usernamehint")}
              </p>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={saving || usernameBlocked}>
                {saving ? t("account.saving") : t("account.save")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditing(false)}
              >
                {t("common.cancel")}
              </Button>
            </div>
          </form>
        ) : (
          <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
            {[
              [t("account.firstname"), sessionUser.first_name],
              [t("account.lastname"), sessionUser.last_name],
              [t("account.username"), sessionUser.username ?? ""],
              [t("account.email"), sessionUser.email],
              [t("account.mobile"), sessionUser.mobile_no],
              [t("account.phone"), sessionUser.phone],
              [
                t("account.deskaccess"),
                sessionUser.desk_access
                  ? t("account.deskyes")
                  : t("account.deskno"),
              ],
            ].map(([label, value]) => (
              <div key={label as string}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 font-medium">
                  {value || <span className="text-muted-foreground">—</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {ws?.show_account_deletion_link ? (
          <>
            <Separator className="my-6" />
            <p className="text-sm text-muted-foreground">
              {t("account.wantleave")}{" "}
              {/* Frappe's data-deletion web form, outside the SPA basePath */}
              <a
                href="/request-to-delete-data?new=1"
                className="font-medium text-destructive hover:underline"
              >
                {t("account.requestdeletion")}
              </a>
            </p>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Addresses                                                           */
/* ------------------------------------------------------------------ */

function AddressesSection() {
  const { t } = useI18n();
  const { addresses, mutate } = useMyAddressesManaged(true);
  const [mode, setMode] = useState<"list" | "add" | { edit: SavedAddress }>(
    "list"
  );
  const { call: setDefault } = useFrappePostCall(
    "gitabook_next.website_api.set_default_address"
  );
  const { call: removeAddress } = useFrappePostCall(
    "gitabook_next.website_api.remove_my_address"
  );

  async function onSetDefault(name: string) {
    try {
      await setDefault({ name });
      mutate();
      toast.success(t("account.toast.defaultupdated"));
    } catch {
      toast.error(t("account.toast.defaultfail"));
    }
  }

  async function onRemove(name: string) {
    try {
      await removeAddress({ name });
      mutate();
      toast.success(t("account.toast.removed"));
    } catch {
      toast.error(t("account.toast.removefail"));
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center gap-3">
        <div className="inline-flex size-10 items-center justify-center rounded-lg bg-primary/10">
          <MapPin className="size-5 text-primary" />
        </div>
        <div>
          <CardTitle>{t("account.addresses")}</CardTitle>
          <CardDescription>{t("account.addresses.sub")}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        {mode !== "list" ? (
          <AddressForm
            initial={typeof mode === "object" ? mode.edit : undefined}
            onSaved={() => {
              setMode("list");
              mutate();
            }}
            onCancel={() => setMode("list")}
          />
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              className="w-fit"
              onClick={() => setMode("add")}
            >
              <Plus className="size-4" />
              {t("checkout.addnewaddress")}
            </Button>
            {addresses.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((address) => (
                  <div
                    key={address.name}
                    className="rounded-lg border p-4 text-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium">
                        {address.full_name || address.name}
                      </p>
                      {address.is_default ? (
                        <Badge className="bg-[var(--brand-moss)] text-white">
                          {t("account.default")}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      {address.address_line1}
                      {address.address_line2
                        ? `, ${address.address_line2}`
                        : ""}
                    </p>
                    <p className="text-muted-foreground">
                      {[address.city, address.state, address.pincode]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    {address.phone ? (
                      <p className="text-muted-foreground">{address.phone}</p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setMode({ edit: address })}
                      >
                        <Pencil className="size-3.5" />
                        {t("account.edit")}
                      </Button>
                      {!address.is_default ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onSetDefault(address.name)}
                        >
                          {t("account.setdefault")}
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        onClick={() => onRemove(address.name)}
                      >
                        <Trash2 className="size-3.5" />
                        {t("account.remove")}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-muted-foreground">
                {t("account.noaddresses")}
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function AddressForm({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: SavedAddress;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState({
    full_name: initial?.full_name ?? "",
    phone: initial?.phone ?? "",
    address_line1: initial?.address_line1 ?? "",
    address_line2: initial?.address_line2 ?? "",
    city: initial?.city ?? "",
    state: initial?.state ?? "",
    pincode: initial?.pincode ?? "",
  });
  const [makeDefault, setMakeDefault] = useState(false);
  const [saving, setSaving] = useState(false);
  const { call: addAddress } = useFrappePostCall(
    "gitabook_next.website_api.add_my_address"
  );
  const { call: updateAddress } = useFrappePostCall(
    "gitabook_next.website_api.update_my_address"
  );

  function set(field: keyof typeof form) {
    return (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      if (initial) {
        await updateAddress({ name: initial.name, address: form });
        toast.success(t("account.toast.addrupdated"));
      } else {
        await addAddress({ address: form, make_default: makeDefault });
        toast.success(t("account.toast.addradded"));
      }
      onSaved();
    } catch {
      toast.error(t("account.toast.addrfail"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="addr-name" className="mb-1.5 text-sm">
            {t("checkout.fullname")}
          </Label>
          <Input
            id="addr-name"
            value={form.full_name}
            onChange={set("full_name")}
            required
          />
        </div>
        <div>
          <Label htmlFor="addr-phone" className="mb-1.5 text-sm">
            {t("checkout.phone")}
          </Label>
          <Input
            id="addr-phone"
            type="tel"
            value={form.phone}
            onChange={set("phone")}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="addr-line1" className="mb-1.5 text-sm">
            {t("checkout.address1")}
          </Label>
          <Input
            id="addr-line1"
            value={form.address_line1}
            onChange={set("address_line1")}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="addr-line2" className="mb-1.5 text-sm">
            {t("checkout.address2")}
          </Label>
          <Input
            id="addr-line2"
            value={form.address_line2}
            onChange={set("address_line2")}
          />
        </div>
        <div>
          <Label htmlFor="addr-city" className="mb-1.5 text-sm">
            {t("checkout.city")}
          </Label>
          <Input
            id="addr-city"
            value={form.city}
            onChange={set("city")}
            required
          />
        </div>
        <div>
          <Label htmlFor="addr-state" className="mb-1.5 text-sm">
            {t("checkout.state")}
          </Label>
          <select
            id="addr-state"
            required
            value={form.state}
            onChange={set("state")}
            className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="" disabled>
              {t("checkout.selectstate")}
            </option>
            {INDIAN_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="addr-pincode" className="mb-1.5 text-sm">
            {t("checkout.pincode")}
          </Label>
          <Input
            id="addr-pincode"
            inputMode="numeric"
            pattern="[0-9]{6}"
            title="6-digit PIN code"
            value={form.pincode}
            onChange={set("pincode")}
            required
          />
        </div>
      </div>

      {!initial ? (
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={makeDefault}
            onChange={(e) => setMakeDefault(e.target.checked)}
            className="size-4 rounded border-input"
          />
          {t("account.makedefault")}
        </label>
      ) : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving
            ? t("account.saving")
            : initial
              ? t("account.save")
              : t("account.addaddress")}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Raise issue (shown on the Issues section)                           */
/* ------------------------------------------------------------------ */

function RaiseIssueForm({ onCreated }: { onCreated: () => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { call: raiseIssue } = useFrappePostCall(
    "gitabook_next.website_api.raise_issue"
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await raiseIssue({ subject, description });
      toast.success(t("account.toast.issueraised"));
      setSubject("");
      setDescription("");
      setOpen(false);
      onCreated();
    } catch {
      toast.error(t("account.toast.issuefail"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        {t("account.raiseissue")}
      </Button>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="grid w-full gap-3 rounded-lg border p-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="issue-subject">{t("account.subject")}</Label>
        <Input
          id="issue-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={t("account.subjectph")}
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="issue-description">{t("account.description")}</Label>
        <textarea
          id="issue-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          placeholder={t("account.descriptionph")}
          className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={submitting}>
          {submitting ? t("account.submitting") : t("account.submit")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setOpen(false)}
        >
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Generic doctype section                                             */
/* ------------------------------------------------------------------ */

function DoctypeSection({ section }: { section: PortalSection & { doctype: string } }) {
  const { t } = useI18n();
  const router = useLangRouter();
  const { data, mutate } = useFrappeGetCall<{ message: PortalList }>(
    "gitabook_next.website_api.get_portal_list",
    { doctype: section.doctype },
    `portal-list-${section.doctype}`,
    { revalidateOnFocus: false }
  );
  const list = data?.message;
  const Icon = sectionIcon(section);
  // only Orders has a detail page today
  const isOrders = section.doctype === "Sales Order";

  function openRow(name: string) {
    if (isOrders) router.push(`/order?name=${encodeURIComponent(name)}`);
  }

  /* ---- Mobile: one app-style card per row, no sideways scrolling --- */
  const mobileList = !list ? (
    <div className="space-y-3 lg:hidden">
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  ) : (
    <div className="space-y-3 lg:hidden">
      {section.doctype === "Issue" ? (
        <RaiseIssueForm onCreated={() => void mutate()} />
      ) : null}
      {list.rows.length ? (
        list.rows.map((row) => (
          <button
            key={row.name}
            type="button"
            onClick={() => openRow(row.name)}
            disabled={!isOrders}
            className={cn(
              "block w-full rounded-xl border bg-card p-4 text-left",
              isOrders && "active:bg-accent"
            )}
          >
            <span className="flex items-start justify-between gap-2">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  {row.name}
                </span>
                {list.has_subject && row.subject ? (
                  <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                    {row.subject}
                  </span>
                ) : null}
              </span>
              {isOrders ? (
                <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              ) : null}
            </span>
            <span className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{row.date}</span>
              <span className="flex items-center gap-2">
                {list.has_status && row.status ? (
                  <Badge variant="secondary">{row.status}</Badge>
                ) : null}
                {list.has_total && row.total != null ? (
                  <span className="text-sm font-semibold">
                    ₹ {Number(row.total).toLocaleString("en-IN")}
                  </span>
                ) : null}
              </span>
            </span>
          </button>
        ))
      ) : (
        <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
          {t("account.nothing")}
        </p>
      )}
    </div>
  );

  return (
    <>
    {mobileList}
    <Card className="hidden lg:block">
      <CardHeader className="flex-row items-center gap-3">
        <div className="inline-flex size-10 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="size-5 text-primary" />
        </div>
        <div>
          <CardTitle>{section.title}</CardTitle>
          <CardDescription>
            {t("account.recent").replace("{0}", section.title.toLowerCase())}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        {section.doctype === "Issue" ? (
          <RaiseIssueForm onCreated={() => void mutate()} />
        ) : null}
        {!list ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-2/3" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("account.id")}</TableHead>
                {list.has_subject ? (
                  <TableHead>{t("account.tabletitle")}</TableHead>
                ) : null}
                <TableHead>{t("account.date")}</TableHead>
                {list.has_status ? (
                  <TableHead>{t("account.status")}</TableHead>
                ) : null}
                {list.has_total ? (
                  <TableHead className="text-right">
                    {t("cart.total")}
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.rows.length ? (
                list.rows.map((row) => (
                  <TableRow
                    key={row.name}
                    onClick={
                      isOrders
                        ? () =>
                            router.push(
                              `/order?name=${encodeURIComponent(row.name)}`
                            )
                        : undefined
                    }
                    className={isOrders ? "cursor-pointer hover:bg-muted/50" : undefined}
                  >
                    <TableCell className="font-medium">{row.name}</TableCell>
                    {list.has_subject ? (
                      <TableCell className="max-w-64 truncate">
                        {row.subject}
                      </TableCell>
                    ) : null}
                    <TableCell>{row.date}</TableCell>
                    {list.has_status ? (
                      <TableCell>
                        {row.status ? (
                          <Badge variant="secondary">{row.status}</Badge>
                        ) : null}
                      </TableCell>
                    ) : null}
                    {list.has_total ? (
                      <TableCell className="text-right">
                        {row.total != null
                          ? `${row.currency ?? ""} ${row.total}`
                          : null}
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={
                      2 +
                      (list.has_subject ? 1 : 0) +
                      (list.has_status ? 1 : 0) +
                      (list.has_total ? 1 : 0)
                    }
                    className="py-8 text-center text-muted-foreground"
                  >
                    {t("account.nothing")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

/** lg breakpoint media query — null until known (client only). */
function useIsDesktop(): boolean | null {
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isDesktop;
}

export default function MyAccountPage() {
  const { t } = useI18n();
  const { currentUser } = useRequireAuth();
  const { sessionUser } = useSessionUser();
  const isDesktop = useIsDesktop();
  const router = useLangRouter();
  // null = the app-style menu screen on mobile (desktop shows Profile)
  const [active, setActive] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const { data } = useFrappeGetCall<{ message: PortalSection[] }>(
    "gitabook_next.website_api.get_portal_sections",
    undefined,
    currentUser ? "portal-sections" : null,
    { revalidateOnFocus: false }
  );
  const sections = data?.message ?? [];

  if (!currentUser || isDesktop === null) {
    return null;
  }

  const navItems = [
    {
      key: "profile",
      title: t("account.profile"),
      icon: UserRound,
      route: undefined as string | undefined,
      href: undefined as string | undefined,
    },
    ...sections.map((section) => ({
      key: section.doctype ?? section.route ?? section.href ?? section.title,
      title: section.title,
      icon: sectionIcon(section),
      route: section.route,
      href: section.href,
    })),
  ];

  const activeKey = active ?? "profile";
  const activeSection = sections.find(
    (s): s is PortalSection & { doctype: string } => s.doctype === activeKey
  );
  const activeItem = navItems.find((item) => item.key === activeKey);

  function openSection(key: string) {
    setActive(key);
    window.scrollTo({ top: 0 });
  }

  function onItemClick(item: (typeof navItems)[number]) {
    if (item.route) {
      router.push(item.route);
      return;
    }
    if (item.href) {
      window.location.href = item.href;
      return;
    }
    openSection(item.key);
  }

  const sectionContent =
    activeKey === "profile" ? (
      <ProfileSection />
    ) : activeSection?.doctype === "Address" ? (
      <AddressesSection />
    ) : activeSection ? (
      <DoctypeSection section={activeSection} />
    ) : null;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <LogoutConfirmDialog
        open={confirmLogout}
        onOpenChange={setConfirmLogout}
      />

      {isDesktop ? (
        /* ---------- Desktop: sidebar + content ---------- */
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
          <FadeIn>
            <h1 className="text-3xl font-bold tracking-tight">
              {t("account.title")}
            </h1>
            <p className="mt-1 text-muted-foreground">
              {t("account.subtitle")}
            </p>
          </FadeIn>

          <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr]">
            <FadeIn delay={0.05}>
              <nav className="flex flex-col gap-1">
                {navItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onItemClick(item)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
                      activeKey === item.key
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <item.icon className="size-4" />
                    {item.title}
                  </button>
                ))}
              </nav>
            </FadeIn>

            <FadeIn delay={0.1} key={activeKey}>
              {sectionContent}
            </FadeIn>
          </div>
        </main>
      ) : active === null ? (
        /* ---------- Mobile: app-style menu screen ---------- */
        <main className="flex-1 px-4 py-6">
          <FadeIn>
            <h1 className="text-2xl font-bold tracking-tight">
              {t("account.title")}
            </h1>

            {/* user card → Profile */}
            <button
              type="button"
              onClick={() => openSection("profile")}
              className="mt-5 flex w-full items-center gap-3 rounded-2xl border bg-card p-4 text-left active:bg-accent"
            >
              <Avatar className="size-12">
                {sessionUser?.user_image ? (
                  <AvatarImage
                    src={sessionUser.user_image}
                    alt={sessionUser.full_name ?? ""}
                  />
                ) : null}
                <AvatarFallback className="bg-primary/10 text-lg text-primary">
                  {(sessionUser?.full_name ?? "?").slice(0, 1).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  {sessionUser?.full_name}
                </span>
                <span className="block truncate text-sm text-muted-foreground">
                  {sessionUser?.email}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>

            {/* menu list */}
            <div className="mt-4 overflow-hidden rounded-2xl border bg-card">
              {navItems.map((item, i) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onItemClick(item)}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-medium active:bg-accent",
                    i > 0 && "border-t"
                  )}
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <item.icon className="size-4 text-primary" />
                  </span>
                  <span className="flex-1">{item.title}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>

            {/* log out */}
            <div className="mt-4 overflow-hidden rounded-2xl border bg-card">
              <button
                type="button"
                onClick={() => setConfirmLogout(true)}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-medium text-destructive active:bg-destructive/10"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10">
                  <LogOut className="size-4 text-destructive" />
                </span>
                {t("nav.logout")}
              </button>
            </div>
          </FadeIn>
        </main>
      ) : (
        /* ---------- Mobile: section screen with back button ---------- */
        <main className="flex-1 px-4 py-4">
          <button
            type="button"
            onClick={() => {
              setActive(null);
              window.scrollTo({ top: 0 });
            }}
            className="mb-3 flex items-center gap-1 text-sm font-medium text-muted-foreground"
          >
            <ChevronLeft className="size-4" />
            {t("account.title")}
          </button>
          <h1 className="mb-4 text-xl font-bold tracking-tight">
            {activeItem?.title}
          </h1>
          <FadeIn key={activeKey}>{sectionContent}</FadeIn>
        </main>
      )}

      <SiteFooter />
    </div>
  );
}
