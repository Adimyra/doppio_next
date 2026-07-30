"use client";

import { useRef, useState } from "react";
import { useFrappePostCall } from "frappe-react-sdk";
import { Download, Plus, Search, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { ItemPicker } from "@/components/admin/item-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminStockEntries, useAdminStockLevels } from "@/lib/admin";

export default function AdminStockPage() {
  const [search, setSearch] = useState("");
  const { rows, totalCount, mutate: mutateLevels, isLoading } =
    useAdminStockLevels(true, search);
  const { entries, mutate: mutateEntries } = useAdminStockEntries(true);
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Stock</h1>
          <p className="text-muted-foreground">
            {totalCount} item{totalCount === 1 ? "" : "s"} with stock on hand.
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="size-4" />
          Adjust stock
        </Button>
      </div>

      {showForm ? (
        <StockEntryForm
          onDone={() => {
            setShowForm(false);
            mutateLevels();
            mutateEntries();
          }}
          onCancel={() => setShowForm(false)}
        />
      ) : null}

      <div className="relative max-w-sm">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or code..."
          className="pl-8"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading && !rows.length ? (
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
                    <th className="p-3 font-medium">Code</th>
                    <th className="p-3 font-medium">Warehouse</th>
                    <th className="p-3 text-right font-medium">Qty on hand</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((r) => (
                      <tr
                        key={`${r.item_code}-${r.warehouse}`}
                        className="border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="p-3 font-medium">{r.item_name}</td>
                        <td className="p-3 text-muted-foreground">
                          {r.item_code}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {r.warehouse}
                        </td>
                        <td
                          className={
                            "p-3 text-right font-medium " +
                            (r.actual_qty <= 0 ? "text-destructive" : "")
                          }
                        >
                          {r.actual_qty}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="p-8 text-center text-muted-foreground"
                      >
                        No stock found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <h2 className="mb-3 font-semibold">Recent stock entries</h2>
          <div className="space-y-2">
            {entries.length ? (
              entries.map((e) => (
                <div
                  key={e.name}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                >
                  <span className="font-medium">{e.name}</span>
                  <span className="text-muted-foreground">
                    {e.stock_entry_type}
                  </span>
                  <span className="text-muted-foreground">
                    {e.posting_date}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">No stock entries yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface StockRow {
  id: number;
  item: { code: string; name: string } | null;
  /** raw code from a CSV row that didn't match any book */
  unresolvedCode?: string;
  qty: string;
  rate: string;
}

const MAX_BULK_ROWS = 500;

function emptyRow(id: number): StockRow {
  return { id, item: null, qty: "", rate: "" };
}

/** Parse `item_code,qty[,rate]` lines — a header row is auto-detected
 *  (skipped) when its 2nd column isn't a number. */
function parseStockCsv(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  const first = lines[0].split(",");
  const startIdx =
    first.length >= 2 && Number.isNaN(Number(first[1].trim())) ? 1 : 0;
  return lines
    .slice(startIdx)
    .map((line) => {
      const cols = line.split(",").map((c) => c.trim());
      return { code: cols[0] ?? "", qty: cols[1] ?? "", rate: cols[2] ?? "" };
    })
    .filter((r) => r.code);
}

function StockEntryForm({
  onDone,
  onCancel,
}: {
  onDone: () => void;
  onCancel: () => void;
}) {
  const [type, setType] = useState<"Material Receipt" | "Material Issue">(
    "Material Receipt"
  );
  const nextId = useRef(1);
  const [rows, setRows] = useState<StockRow[]>([emptyRow(0)]);
  const [allowZeroValuation, setAllowZeroValuation] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { call: createStockEntry } = useFrappePostCall(
    "gitabook_next.website_api.admin_create_stock_entry"
  );
  const { call: bulkLookup } = useFrappePostCall(
    "gitabook_next.website_api.admin_bulk_lookup_items"
  );

  function addRow() {
    setRows((prev) => [...prev, emptyRow(nextId.current++)]);
  }

  function removeRow(id: number) {
    setRows((prev) => {
      const next = prev.filter((r) => r.id !== id);
      return next.length ? next : [emptyRow(nextId.current++)];
    });
  }

  function updateRow(id: number, patch: Partial<StockRow>) {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  }

  function onDownloadTemplate() {
    const csv = [
      "item_code,qty,rate",
      "YOUR-ITEM-CODE-1,10,150",
      "YOUR-ITEM-CODE-2,25,",
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stock-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onPickCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      let parsed = parseStockCsv(text);
      if (!parsed.length) {
        toast.error("No rows found in that CSV");
        return;
      }
      let truncated = false;
      if (parsed.length > MAX_BULK_ROWS) {
        truncated = true;
        parsed = parsed.slice(0, MAX_BULK_ROWS);
      }

      const res = await bulkLookup({
        item_codes: JSON.stringify(parsed.map((r) => r.code)),
      });
      const out = res?.message ?? res;
      const byCode = new Map<string, { item_code: string; item_name: string }>(
        (out?.items ?? []).map((it: { item_code: string; item_name: string }) => [
          it.item_code,
          it,
        ])
      );

      const newRows: StockRow[] = parsed.map((r) => {
        const match = byCode.get(r.code);
        return {
          id: nextId.current++,
          item: match ? { code: match.item_code, name: match.item_name } : null,
          unresolvedCode: match ? undefined : r.code,
          qty: r.qty,
          rate: r.rate,
        };
      });
      setRows(newRows);

      const notFound = out?.not_found?.length ?? 0;
      if (notFound) {
        toast.warning(
          `Imported ${newRows.length} rows — ${notFound} code(s) not found, fix or remove those rows before saving.`
        );
      } else {
        toast.success(`Imported ${newRows.length} rows from CSV`);
      }
      if (truncated) {
        toast.warning(`Only the first ${MAX_BULK_ROWS} rows were loaded`);
      }
    } catch {
      toast.error("Could not read that CSV file");
    } finally {
      setImporting(false);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const filled = rows.filter((r) => r.item || r.unresolvedCode || r.qty);
    if (!filled.length) {
      toast.error("Add at least one book");
      return;
    }
    const unresolved = filled.find((r) => !r.item);
    if (unresolved) {
      toast.error(
        unresolved.unresolvedCode
          ? `"${unresolved.unresolvedCode}" isn't a known book code — fix or remove that row`
          : "Every row needs a book selected"
      );
      return;
    }
    const badQty = filled.find((r) => !r.qty || Number(r.qty) <= 0);
    if (badQty) {
      toast.error(`Enter a positive quantity for ${badQty.item?.name}`);
      return;
    }

    setSaving(true);
    try {
      const res = await createStockEntry({
        entry: {
          stock_entry_type: type,
          allow_zero_valuation_rate: allowZeroValuation ? 1 : 0,
          items: filled.map((r) => ({
            item_code: r.item!.code,
            qty: Number(r.qty),
            ...(r.rate && Number(r.rate) > 0 ? { rate: Number(r.rate) } : {}),
          })),
        },
      });
      const out = res?.message ?? res;
      toast.success(
        `Stock updated for ${filled.length} book${filled.length === 1 ? "" : "s"} — ${out?.stock_entry ?? ""}`
      );
      onDone();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Could not update stock — please try again"
      );
    } finally {
      setSaving(false);
    }
  }

  const totalQty = rows.reduce((sum, r) => sum + (Number(r.qty) || 0), 0);

  return (
    <Card>
      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Label htmlFor="se-type" className="mb-1.5 text-sm">
              Type
            </Label>
            <select
              id="se-type"
              value={type}
              onChange={(e) =>
                setType(e.target.value as "Material Receipt" | "Material Issue")
              }
              className="border-input h-9 w-56 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <option value="Material Receipt">Add stock (receipt)</option>
              <option value="Material Issue">Remove stock (issue)</option>
            </select>
            <p className="mt-1 text-xs text-muted-foreground">
              Applies to every row below — all saved as one stock entry.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={onDownloadTemplate}>
              <Download className="size-4" />
              Download template
            </Button>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted">
              <Upload className="size-4" />
              {importing ? "Reading..." : "Import CSV"}
              <input
                ref={fileInput}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={onPickCsv}
                disabled={importing}
              />
            </label>
            <Button type="button" variant="outline" onClick={addRow}>
              <Plus className="size-4" />
              Add row
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          CSV format: <code>item_code,qty,rate</code> (rate optional) — one
          row per book, an optional header row is fine. Download the
          template below, replace the example codes with your own, then
          import it.
        </p>

        <label className="flex items-start gap-2 text-sm">
          <Checkbox
            checked={allowZeroValuation}
            onCheckedChange={(v) => setAllowZeroValuation(v === true)}
            className="mt-0.5"
          />
          <span>
            Allow zero valuation rate for rows without a rate
            <span className="block text-xs text-muted-foreground">
              Turn this on for a book that has never been bought/stocked
              before and you don&apos;t have a rate for it yet — otherwise
              rows left blank on a brand-new book will fail with
              &quot;Valuation Rate is required&quot;.
            </span>
          </span>
        </label>

        <form onSubmit={onSubmit} className="space-y-3">
          <div className="space-y-2">
            {rows.map((row, i) => (
              <div
                key={row.id}
                className="grid grid-cols-[1fr_90px_100px_auto] items-start gap-2 sm:grid-cols-[minmax(220px,1fr)_100px_110px_auto]"
              >
                <ItemPicker
                  selected={row.item}
                  onSelect={(item) =>
                    updateRow(row.id, { item, unresolvedCode: undefined })
                  }
                  hint={!row.item ? row.unresolvedCode : undefined}
                />
                <Input
                  type="number"
                  min="1"
                  placeholder="Qty"
                  aria-label={`Quantity for row ${i + 1}`}
                  value={row.qty}
                  onChange={(e) => updateRow(row.id, { qty: e.target.value })}
                />
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Rate (optional)"
                  aria-label={`Rate for row ${i + 1}`}
                  value={row.rate}
                  onChange={(e) => updateRow(row.id, { rate: e.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive"
                  aria-label="Remove row"
                  onClick={() => removeRow(row.id)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <p className="text-sm text-muted-foreground">
              {rows.length} row{rows.length === 1 ? "" : "s"}
              {totalQty ? ` · ${totalQty} total qty` : ""}
            </p>
            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save all"}
              </Button>
              <Button type="button" variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
