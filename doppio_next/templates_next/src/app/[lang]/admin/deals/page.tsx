"use client";

import { useEffect, useState } from "react";
import { useFrappePostCall } from "frappe-react-sdk";
import {
  Clock,
  Flame,
  Loader2,
  Pencil,
  Percent,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { ItemPicker } from "@/components/admin/item-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDeals, type AdminDealRow } from "@/lib/admin";
import {
  DEAL_BADGE_PRESETS,
  DEAL_FLAG_ICONS,
  type DealFlagIcon,
} from "@/lib/shop";
import { appAsset, cn } from "@/lib/utils";

const selectClass =
  "border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

const FLAG_ICON_COMPONENTS: Record<DealFlagIcon, LucideIcon> = {
  Flame,
  Zap,
  Clock,
  Star,
  Percent,
  Tag,
  Sparkles,
};

function FlagIconPreview({ icon }: { icon: DealFlagIcon }) {
  const Icon = FLAG_ICON_COMPONENTS[icon] ?? Flame;
  return <Icon className="size-4 text-primary" />;
}

/** "2026-07-21 17:00:13.439262" (server) <-> "2026-07-21T17:00" (the
 *  <input type="datetime-local"> the browser needs) — both directions
 *  are plain string slicing, no timezone math, since the server and
 *  the browser here always agree on the site's local time. */
function toInputValue(serverDatetime: string): string {
  return serverDatetime.replace(" ", "T").slice(0, 16);
}
function toServerValue(inputValue: string): string {
  return inputValue.replace("T", " ") + ":00";
}

function StatusBadge({ deal }: { deal: AdminDealRow }) {
  if (deal.is_live) {
    return (
      <Badge className="bg-[var(--brand-moss)] text-white">Live</Badge>
    );
  }
  if (!deal.is_active) return <Badge variant="secondary">Turned off</Badge>;
  if (!deal.item_published) {
    return <Badge variant="destructive">Book not published</Badge>;
  }
  return <Badge variant="secondary">Expired</Badge>;
}

export default function AdminDealsPage() {
  const { deals, mutate, isLoading } = useAdminDeals(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [item, setItem] = useState<{ code: string; name: string } | null>(
    null
  );
  const [badgeText, setBadgeText] = useState("Deal of the Day");
  const [flagIcon, setFlagIcon] = useState<DealFlagIcon>("Flame");
  const [endDatetime, setEndDatetime] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const { call: saveDeal } = useFrappePostCall(
    "gitabook_next.website_api.admin_save_deal"
  );
  const { call: deleteDeal } = useFrappePostCall(
    "gitabook_next.website_api.admin_delete_deal"
  );

  function resetForm() {
    setEditing(null);
    setItem(null);
    setBadgeText("Deal of the Day");
    setFlagIcon("Flame");
    setEndDatetime("");
    setIsActive(true);
  }

  function onPreset(preset: { text: string; icon: DealFlagIcon }) {
    setBadgeText(preset.text);
    setFlagIcon(preset.icon);
  }

  function onEdit(deal: AdminDealRow) {
    setEditing(deal.name);
    setItem({ code: deal.item_code, name: deal.item_name });
    setBadgeText(deal.badge_text || "Deal of the Day");
    setFlagIcon(deal.flag_icon || "Flame");
    setEndDatetime(toInputValue(deal.end_datetime));
    setIsActive(!!deal.is_active);
  }

  async function onSave() {
    if (!item) {
      toast.error("Pick a book for this deal");
      return;
    }
    if (!endDatetime) {
      toast.error("Set when this deal ends");
      return;
    }
    setSaving(true);
    try {
      await saveDeal({
        deal: {
          name: editing ?? undefined,
          item_code: item.code,
          badge_text: badgeText.trim() || "Deal of the Day",
          flag_icon: flagIcon,
          end_datetime: toServerValue(endDatetime),
          is_active: isActive ? 1 : 0,
        },
      });
      toast.success(editing ? "Deal updated" : "Deal created");
      resetForm();
      mutate();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message ? err.message : "Could not save"
      );
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(name: string) {
    try {
      await deleteDeal({ name });
      toast.success("Deal removed");
      if (editing === name) resetForm();
      mutate();
    } catch {
      toast.error("Could not remove that deal");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Deal of the Day</h1>
        <p className="text-muted-foreground">
          Feature a book with a countdown on the homepage, right after New
          Arrivals.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-2 font-semibold">
            <Tag className="size-4 text-primary" />
            {editing ? "Edit deal" : "New deal"}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="grid gap-2 lg:col-span-2">
              <Label>Book</Label>
              <ItemPicker selected={item} onSelect={setItem} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="deal-badge">Badge text</Label>
              <Input
                id="deal-badge"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="e.g. Flash Sale"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="deal-flag">Flag icon</Label>
              <div className="flex items-center gap-2">
                <FlagIconPreview icon={flagIcon} />
                <select
                  id="deal-flag"
                  value={flagIcon}
                  onChange={(e) =>
                    setFlagIcon(e.target.value as DealFlagIcon)
                  }
                  className={selectClass}
                >
                  {DEAL_FLAG_ICONS.map((icon) => (
                    <option key={icon} value={icon}>
                      {icon}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="deal-end">Deal ends at</Label>
              <Input
                id="deal-end"
                type="datetime-local"
                value={endDatetime}
                onChange={(e) => setEndDatetime(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">
              Quick picks:
            </span>
            {DEAL_BADGE_PRESETS.map((preset) => (
              <button
                key={preset.text}
                type="button"
                onClick={() => onPreset(preset)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors hover:bg-accent",
                  badgeText === preset.text && flagIcon === preset.icon
                    ? "border-primary bg-accent"
                    : "border-input"
                )}
              >
                <FlagIconPreview icon={preset.icon} />
                {preset.text}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={isActive}
              onCheckedChange={(v) => setIsActive(v === true)}
            />
            Active
            <span className="text-xs text-muted-foreground">
              (still only shows once the book itself is published)
            </span>
          </label>
          <div className="flex gap-2">
            <Button onClick={onSave} disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              {editing ? "Save deal" : "Create deal"}
            </Button>
            {editing ? (
              <Button variant="ghost" onClick={resetForm} disabled={saving}>
                Cancel
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading && !deals.length ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="p-3 font-medium">Book</th>
                    <th className="p-3 font-medium">Badge</th>
                    <th className="p-3 font-medium">Ends at</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {deals.length ? (
                    deals.map((deal) => (
                      <tr
                        key={deal.name}
                        className="border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="relative aspect-[3/4] w-9 shrink-0 overflow-hidden rounded bg-muted">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={
                                  deal.image ||
                                  appAsset("category-default-1.jpg")
                                }
                                alt={deal.item_name}
                                className="size-full object-cover"
                              />
                            </div>
                            <span className="font-medium">
                              {deal.item_name}
                            </span>
                          </div>
                        </td>
                        <td className="p-3 text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <FlagIconPreview icon={deal.flag_icon || "Flame"} />
                            {deal.badge_text || "—"}
                          </span>
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {deal.end_datetime.slice(0, 16)}
                        </td>
                        <td className="p-3">
                          <StatusBadge deal={deal} />
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => onEdit(deal)}
                            >
                              <Pencil className="size-3.5" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => onDelete(deal.name)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-8 text-center text-muted-foreground"
                      >
                        No deals yet — create one above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
