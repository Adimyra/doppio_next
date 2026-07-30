"use client";

import { Fragment, useState } from "react";
import { useFrappeFileUpload, useFrappePostCall } from "frappe-react-sdk";
import { Link } from "@/lib/i18n";
import {
  ChevronDown,
  ChevronRight,
  Globe,
  Loader2,
  Pencil,
  Plus,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminGroupItems,
  useAdminItemGroupsOverview,
  useAdminItems,
  type AdminItemGroupRow,
} from "@/lib/admin";
import { appAsset, cn } from "@/lib/utils";

const PAGE_LENGTH = 20;

export default function AdminItemsPage() {
  const [tab, setTab] = useState<"items" | "groups">("items");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Items</h1>
          <p className="text-muted-foreground">
            Manage your book catalog and its categories.
          </p>
        </div>
        {tab === "items" ? (
          <Button asChild>
            <Link href="/admin/items/edit">
              <Plus className="size-4" />
              Add item
            </Link>
          </Button>
        ) : null}
      </div>

      <div className="flex gap-2">
        {(
          [
            ["items", "Items"],
            ["groups", "Item Groups"],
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

      {tab === "items" ? <ItemsTab /> : <ItemGroupsTab />}
    </div>
  );
}

function ItemsTab() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const { items, totalCount, isLoading } = useAdminItems(
    true,
    search,
    page * PAGE_LENGTH,
    PAGE_LENGTH
  );
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_LENGTH));

  return (
    <div className="space-y-6">
      <p className="text-muted-foreground">
        {totalCount} book{totalCount === 1 ? "" : "s"} in the catalog.
      </p>

      <div className="relative max-w-sm">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          placeholder="Search by name or code..."
          className="pl-8"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading && !items.length ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-2/3" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="p-3 font-medium">Book</th>
                    <th className="p-3 font-medium">Code</th>
                    <th className="p-3 font-medium">Group</th>
                    <th className="p-3 font-medium">Price</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {items.length ? (
                    items.map((item) => (
                      <tr
                        key={item.item_code}
                        className="border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="relative aspect-[3/4] w-9 shrink-0 overflow-hidden rounded bg-muted">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={
                                  item.image ||
                                  appAsset("category-default-1.jpg")
                                }
                                alt={item.item_name}
                                className="size-full object-cover"
                              />
                            </div>
                            <span className="font-medium">
                              {item.item_name}
                            </span>
                          </div>
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {item.item_code}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {item.item_group}
                        </td>
                        <td className="p-3">
                          {item.formatted_price ?? (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1.5">
                            <Badge
                              variant={item.published ? "default" : "secondary"}
                              className={
                                item.published
                                  ? "bg-[var(--brand-moss)] text-white"
                                  : ""
                              }
                            >
                              {item.published ? "Published" : "Unpublished"}
                            </Badge>
                            {item.disabled ? (
                              <Badge variant="destructive">Disabled</Badge>
                            ) : null}
                          </div>
                        </td>
                        <td className="p-3 text-right">
                          <Button asChild variant="outline" size="sm">
                            <Link
                              href={`/admin/items/edit?code=${encodeURIComponent(item.item_code)}`}
                            >
                              Edit
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-8 text-center text-muted-foreground"
                      >
                        No items found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {page + 1} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ItemGroupsTab() {
  const { groups, mutate, isLoading } = useAdminItemGroupsOverview(true);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [groupName, setGroupName] = useState("");
  const [groupNameHi, setGroupNameHi] = useState("");
  const [image, setImage] = useState("");
  const [showInWebsite, setShowInWebsite] = useState(true);
  const [saving, setSaving] = useState(false);
  const { call: saveGroup } = useFrappePostCall(
    "gitabook_next.website_api.admin_save_item_group"
  );
  const { upload: uploadImage, loading: uploadingImage } =
    useFrappeFileUpload();

  function resetForm() {
    setEditing(null);
    setGroupName("");
    setGroupNameHi("");
    setImage("");
    setShowInWebsite(true);
  }

  function onEdit(g: AdminItemGroupRow) {
    setEditing(g.name);
    setGroupName(g.item_group_name);
    setGroupNameHi(g.group_name_hi ?? "");
    setImage(g.image ?? "");
    setShowInWebsite(!!g.show_in_website);
  }

  async function onImageSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const uploaded = await uploadImage(file, { isPrivate: false });
      setImage(uploaded.file_url);
      toast.success("Image uploaded");
    } catch {
      toast.error("Could not upload the image, please try again");
    }
  }

  async function onSave() {
    if (!groupName.trim()) {
      toast.error("Group name is required");
      return;
    }
    setSaving(true);
    try {
      await saveGroup({
        name: editing ?? undefined,
        item_group_name: groupName.trim(),
        group_name_hi: groupNameHi.trim(),
        image: image || undefined,
        show_in_website: showInWebsite ? 1 : 0,
      });
      toast.success(editing ? "Group updated" : "Group created");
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

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-2 font-semibold">
            <Globe className="size-4 text-primary" />
            {editing ? `Edit group — ${editing}` : "New item group"}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="grid gap-2">
              <Label htmlFor="ig-name">Group name</Label>
              <Input
                id="ig-name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Puranas"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ig-name-hi">Group name (Hindi)</Label>
              <Input
                id="ig-name-hi"
                value={groupNameHi}
                onChange={(e) => setGroupNameHi(e.target.value)}
                placeholder="e.g. पुराण"
              />
            </div>
            <div className="grid gap-2">
              <Label>Image</Label>
              <div className="flex items-center gap-3">
                <div className="relative size-12 shrink-0 overflow-hidden rounded bg-muted">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : null}
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted">
                  {uploadingImage ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}
                  {uploadingImage ? "Uploading..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onImageSelected}
                    disabled={uploadingImage}
                  />
                </label>
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Show in website</Label>
              <label className="flex h-9 items-center gap-2 text-sm">
                <Checkbox
                  checked={showInWebsite}
                  onCheckedChange={(v) => setShowInWebsite(v === true)}
                />
                Visible in shop navigation and filters
              </label>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={onSave} disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              {editing ? "Save group" : "Create group"}
            </Button>
            {editing ? (
              <Button variant="ghost" onClick={resetForm} disabled={saving}>
                Cancel
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div className="relative max-w-sm">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search groups by name..."
          className="pl-8"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading && !groups.length ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="p-3" />
                    <th className="p-3 font-medium">Group</th>
                    <th className="p-3 font-medium">Hindi name</th>
                    <th className="p-3 text-center font-medium">
                      Parent category
                    </th>
                    <th className="p-3 text-right font-medium">Items</th>
                    <th className="p-3 font-medium">Show in website</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const q = search.trim().toLowerCase();
                    const filtered = q
                      ? groups.filter(
                          (g) =>
                            g.item_group_name.toLowerCase().includes(q) ||
                            (g.group_name_hi ?? "").toLowerCase().includes(q)
                        )
                      : groups;
                    if (!filtered.length) {
                      return (
                        <tr>
                          <td
                            colSpan={7}
                            className="p-8 text-center text-muted-foreground"
                          >
                            {groups.length
                              ? "No groups match that search."
                              : "No item groups yet."}
                          </td>
                        </tr>
                      );
                    }
                    return filtered.map((g) => (
                      <Fragment key={g.name}>
                        <tr
                          key={g.name}
                          className="border-b last:border-0 hover:bg-muted/40"
                        >
                          <td className="p-3">
                            <button
                              type="button"
                              aria-label={
                                expanded === g.name
                                  ? "Collapse items"
                                  : "Show items in this group"
                              }
                              onClick={() =>
                                setExpanded((cur) =>
                                  cur === g.name ? null : g.name
                                )
                              }
                              className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                            >
                              {expanded === g.name ? (
                                <ChevronDown className="size-4" />
                              ) : (
                                <ChevronRight className="size-4" />
                              )}
                            </button>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <div className="relative size-8 shrink-0 overflow-hidden rounded bg-muted">
                                {g.image ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={g.image}
                                    alt=""
                                    className="size-full object-cover"
                                  />
                                ) : null}
                              </div>
                              <span className="font-medium">
                                {g.item_group_name}
                              </span>
                            </div>
                          </td>
                          <td className="p-3 text-muted-foreground">
                            {g.group_name_hi || "—"}
                          </td>
                          <td className="p-3 text-center">
                            <Checkbox checked={!!g.is_group} disabled />
                          </td>
                          <td className="p-3 text-right">{g.item_count}</td>
                          <td className="p-3">
                            <Badge
                              variant={g.show_in_website ? "default" : "secondary"}
                              className={
                                g.show_in_website
                                  ? "bg-[var(--brand-moss)] text-white"
                                  : ""
                              }
                            >
                              {g.show_in_website ? "Visible" : "Hidden"}
                            </Badge>
                          </td>
                          <td className="p-3 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => onEdit(g)}
                            >
                              <Pencil className="size-3.5" />
                              Edit
                            </Button>
                          </td>
                        </tr>
                        {expanded === g.name ? (
                          <tr key={`${g.name}-items`} className="border-b last:border-0">
                            <td />
                            <td colSpan={6} className="bg-muted/30 p-3">
                              <GroupItemsPanel
                                itemGroup={g.name}
                                allGroups={groups}
                                onMoved={mutate}
                              />
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/** Items inside one group, shown inline when its row is expanded.
 *  Every item's checkbox starts checked ("stays in this group") —
 *  unchecking it opens a group picker so the admin can move it
 *  somewhere else instead of just pulling it out with nowhere to go. */
function GroupItemsPanel({
  itemGroup,
  allGroups,
  onMoved,
}: {
  itemGroup: string;
  allGroups: AdminItemGroupRow[];
  onMoved: () => void;
}) {
  const { items, isLoading, mutate } = useAdminGroupItems(itemGroup);
  const [movingCode, setMovingCode] = useState<string | null>(null);
  const [targetGroup, setTargetGroup] = useState("");
  const [moving, setMoving] = useState(false);
  const { call: moveItem } = useFrappePostCall(
    "gitabook_next.website_api.admin_move_item_group"
  );

  async function confirmMove() {
    if (!movingCode || !targetGroup) return;
    setMoving(true);
    try {
      await moveItem({ item_code: movingCode, item_group: targetGroup });
      toast.success(`Moved to ${targetGroup}`);
      setMovingCode(null);
      setTargetGroup("");
      mutate();
      onMoved();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message ? err.message : "Could not move item"
      );
    } finally {
      setMoving(false);
    }
  }

  if (isLoading && !items.length) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-2/3" />
      </div>
    );
  }
  if (!items.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No items in this group.
      </p>
    );
  }

  const otherGroups = allGroups.filter((g) => g.name !== itemGroup);

  return (
    <div className="space-y-2">
      {items.map((it) => (
        <div
          key={it.item_code}
          className="flex flex-wrap items-center gap-3 rounded-lg border bg-background p-2"
        >
          <Checkbox
            checked={movingCode !== it.item_code}
            onCheckedChange={(v) => {
              if (v === false) {
                setMovingCode(it.item_code);
                setTargetGroup("");
              } else if (movingCode === it.item_code) {
                setMovingCode(null);
              }
            }}
          />
          <div className="relative size-8 shrink-0 overflow-hidden rounded bg-muted">
            {it.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={it.image} alt="" className="size-full object-cover" />
            ) : null}
          </div>
          <span className="flex-1 text-sm font-medium">{it.item_name}</span>
          <span className="text-xs text-muted-foreground">
            {it.item_code}
          </span>
          {movingCode === it.item_code ? (
            <div className="flex items-center gap-2">
              <select
                value={targetGroup}
                onChange={(e) => setTargetGroup(e.target.value)}
                className="h-8 rounded-md border bg-background px-2 text-sm"
              >
                <option value="">Move to group...</option>
                {otherGroups.map((g) => (
                  <option key={g.name} value={g.name}>
                    {g.item_group_name}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                disabled={!targetGroup || moving}
                onClick={confirmMove}
              >
                {moving ? <Loader2 className="size-4 animate-spin" /> : null}
                Move
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setMovingCode(null)}
              >
                <X className="size-3.5" />
              </Button>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
