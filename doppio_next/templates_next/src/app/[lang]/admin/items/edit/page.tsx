"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFrappeFileUpload, useFrappePostCall } from "frappe-react-sdk";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Link, useLangRouter } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAdminItem, useAdminItemGroups } from "@/lib/admin";

export default function AdminItemEditPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <AdminItemEditContent />
    </Suspense>
  );
}

function AdminItemEditContent() {
  const params = useSearchParams();
  const code = params.get("code");
  const router = useLangRouter();
  const { item, isLoading } = useAdminItem(code);
  const groups = useAdminItemGroups(true);
  const { call: saveItem } = useFrappePostCall(
    "gitabook_next.website_api.admin_save_item"
  );
  const { upload: uploadImage, loading: uploadingImage } =
    useFrappeFileUpload();

  const [form, setForm] = useState({
    item_name: "",
    item_name_hi: "",
    item_group: "",
    gst_hsn_code: "49011010",
    stock_uom: "Nos",
    description: "",
    short_description: "",
    web_long_description: "",
    image: "",
    price: "",
    published: true,
  });
  const [newItemCode, setNewItemCode] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setForm({
        item_name: item.item_name || "",
        item_name_hi: item.item_name_hi || "",
        item_group: item.item_group || "",
        gst_hsn_code: item.gst_hsn_code || "49011010",
        stock_uom: item.stock_uom || "Nos",
        description: item.description || "",
        short_description: item.short_description || "",
        web_long_description: item.web_long_description || "",
        image: item.image || "",
        price: item.price != null ? String(item.price) : "",
        published: item.published,
      });
    }
  }, [item]);

  function set<K extends keyof typeof form>(field: K) {
    return (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) =>
      setForm((f) => ({
        ...f,
        [field]: e.target.type === "checkbox"
          ? (e.target as HTMLInputElement).checked
          : e.target.value,
      }));
  }

  async function onImageSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const uploaded = await uploadImage(file, { isPrivate: false });
      setForm((f) => ({ ...f, image: uploaded.file_url }));
      toast.success("Image uploaded");
    } catch {
      toast.error("Could not upload the image, please try again");
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!code && !newItemCode.trim()) {
      toast.error("Please enter an item code");
      return;
    }
    setSaving(true);
    try {
      await saveItem({
        item: { ...form, item_code: code || newItemCode.trim() },
        item_code: code || undefined,
      });
      toast.success(code ? "Item updated" : "Item created");
      router.push("/admin/items");
    } catch (err) {
      const messages = (err as { _server_messages?: string })
        ?._server_messages;
      let text = "Could not save the item — please try again.";
      try {
        if (messages) {
          const first = JSON.parse(JSON.parse(messages)[0]);
          if (first.message) text = first.message.replace(/<[^>]+>/g, "");
        }
      } catch {
        /* keep default text */
      }
      toast.error(text);
    } finally {
      setSaving(false);
    }
  }

  if (code && isLoading) return <Skeleton className="h-96 rounded-xl" />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/admin/items">
          <ArrowLeft className="size-4" />
          Back to items
        </Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {code ? "Edit item" : "Add item"}
        </h1>
        {code ? <p className="text-muted-foreground">{code}</p> : null}
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {!code ? (
                <div>
                  <Label htmlFor="item-code" className="mb-1.5 text-sm">
                    Item code *
                  </Label>
                  <Input
                    id="item-code"
                    value={newItemCode}
                    onChange={(e) => setNewItemCode(e.target.value)}
                    required
                  />
                </div>
              ) : null}
              <div>
                <Label htmlFor="item-name" className="mb-1.5 text-sm">
                  Title *
                </Label>
                <Input
                  id="item-name"
                  value={form.item_name}
                  onChange={set("item_name")}
                  required
                />
              </div>
              <div>
                <Label htmlFor="item-name-hi" className="mb-1.5 text-sm">
                  Title (Hindi)
                </Label>
                <Input
                  id="item-name-hi"
                  value={form.item_name_hi}
                  onChange={set("item_name_hi")}
                />
              </div>
              <div>
                <Label htmlFor="item-group" className="mb-1.5 text-sm">
                  Category *
                </Label>
                <select
                  id="item-group"
                  required
                  value={form.item_group}
                  onChange={set("item_group")}
                  className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <option value="" disabled>
                    Select category...
                  </option>
                  {groups.map((g) => (
                    <option key={g.name} value={g.name}>
                      {g.item_group_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="item-price" className="mb-1.5 text-sm">
                  Price (₹)
                </Label>
                <Input
                  id="item-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={set("price")}
                />
              </div>
              <div>
                <Label htmlFor="item-hsn" className="mb-1.5 text-sm">
                  GST HSN/SAC code *
                </Label>
                <Input
                  id="item-hsn"
                  value={form.gst_hsn_code}
                  onChange={set("gst_hsn_code")}
                  required
                />
              </div>
              <div>
                <Label htmlFor="item-uom" className="mb-1.5 text-sm">
                  Unit
                </Label>
                <Input
                  id="item-uom"
                  value={form.stock_uom}
                  onChange={set("stock_uom")}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="item-short-desc" className="mb-1.5 text-sm">
                Short description
              </Label>
              <Textarea
                id="item-short-desc"
                rows={2}
                value={form.short_description}
                onChange={set("short_description")}
              />
            </div>
            <div>
              <Label htmlFor="item-long-desc" className="mb-1.5 text-sm">
                Full description
              </Label>
              <Textarea
                id="item-long-desc"
                rows={6}
                value={form.web_long_description}
                onChange={set("web_long_description")}
              />
            </div>

            <div>
              <Label className="mb-1.5 text-sm">Cover image</Label>
              <div className="flex items-center gap-4">
                {form.image ? (
                  <div className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg border bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.image}
                      alt=""
                      className="size-full object-cover"
                    />
                  </div>
                ) : null}
                <div>
                  <Input
                    type="file"
                    accept="image/*"
                    disabled={uploadingImage}
                    onChange={onImageSelected}
                  />
                  {uploadingImage ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2 className="size-3.5 animate-spin" />
                      Uploading...
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.published}
                onChange={set("published")}
                className="size-4 rounded border-input"
              />
              Published on the storefront
            </label>

            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : code ? "Save changes" : "Create item"}
              </Button>
              <Button asChild variant="ghost">
                <Link href="/admin/items">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
