"use client";

import { useState } from "react";
import { useFrappePostCall } from "frappe-react-sdk";
import {
  Landmark,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminGstSummary,
  useAdminModesOfPayment,
  useAdminPaymentEntries,
  useAdminProfitAndLoss,
} from "@/lib/admin";
import { cn } from "@/lib/utils";

function inr(value: number) {
  return `₹ ${Math.abs(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function MoneyCard({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  tone?: "default" | "good" | "bad";
}) {
  return (
    <Card className="h-full">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg",
              tone === "good"
                ? "bg-green-600/10"
                : tone === "bad"
                  ? "bg-destructive/10"
                  : "bg-primary/10"
            )}
          >
            <Icon
              className={cn(
                "size-4",
                tone === "good"
                  ? "text-green-700 dark:text-green-400"
                  : tone === "bad"
                    ? "text-destructive"
                    : "text-primary"
              )}
            />
          </span>
        </div>
        <p className="mt-2 text-2xl font-bold tracking-tight break-words">
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

export default function AdminAccountingPage() {
  const { pnl } = useAdminProfitAndLoss(true);
  const { gst } = useAdminGstSummary(true);
  const { entries, mutate } = useAdminPaymentEntries(true);
  const [showForm, setShowForm] = useState(false);

  const income = pnl?.summary.find((s) => s.label?.includes("Income"));
  const expense = pnl?.summary.find((s) => s.label?.includes("Expense"));
  const profit = pnl?.summary.find((s) => s.label?.includes("Profit"));
  const profitPositive = (profit?.value ?? 0) >= 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Accounting</h1>
        <p className="text-muted-foreground">
          {pnl
            ? `Last 30 days (${pnl.from_date} to ${pnl.to_date}), straight from your books.`
            : "Last 30 days, straight from your books."}
        </p>
      </div>

      {!pnl || !gst ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MoneyCard
            icon={Wallet}
            label="Income"
            value={inr(income?.value ?? 0)}
          />
          <MoneyCard
            icon={TrendingDown}
            label="Expenses"
            value={inr(expense?.value ?? 0)}
          />
          <MoneyCard
            icon={profitPositive ? TrendingUp : TrendingDown}
            label={profitPositive ? "Net profit" : "Net loss"}
            value={inr(profit?.value ?? 0)}
            tone={profitPositive ? "good" : "bad"}
          />
          <MoneyCard
            icon={Landmark}
            label="GST collected"
            value={gst.formatted_total}
          />
        </div>
      )}

      {gst ? (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-x-8 gap-y-2 p-5 text-sm">
            <span className="font-semibold">GST breakup</span>
            <span className="text-muted-foreground">
              CGST <span className="font-medium text-foreground">{inr(gst.cgst)}</span>
            </span>
            <span className="text-muted-foreground">
              SGST <span className="font-medium text-foreground">{inr(gst.sgst)}</span>
            </span>
            <span className="text-muted-foreground">
              IGST <span className="font-medium text-foreground">{inr(gst.igst)}</span>
            </span>
            <span className="ml-auto text-xs text-muted-foreground">
              Reference only — file the actual GSTR return from Desk or the
              GST portal.
            </span>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Payment Entries</h2>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="size-4" />
          Record payment
        </Button>
      </div>

      {showForm ? (
        <RecordPaymentForm
          onDone={() => {
            setShowForm(false);
            mutate();
          }}
          onCancel={() => setShowForm(false)}
        />
      ) : null}

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="p-3 font-medium">Entry</th>
                  <th className="p-3 font-medium">Date</th>
                  <th className="p-3 font-medium">Party</th>
                  <th className="p-3 font-medium">Mode</th>
                  <th className="p-3 font-medium">Reference</th>
                  <th className="p-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {entries.length ? (
                  entries.map((e) => (
                    <tr
                      key={e.name}
                      className="border-b last:border-0 hover:bg-muted/40"
                    >
                      <td className="p-3 font-medium">{e.name}</td>
                      <td className="p-3 text-muted-foreground">{e.date}</td>
                      <td className="p-3">{e.party}</td>
                      <td className="p-3 text-muted-foreground">
                        {e.mode_of_payment}
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {e.reference_no}
                      </td>
                      <td className="p-3 text-right font-medium">
                        {e.formatted_amount}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-8 text-center text-muted-foreground"
                    >
                      No payment entries yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function RecordPaymentForm({
  onDone,
  onCancel,
}: {
  onDone: () => void;
  onCancel: () => void;
}) {
  const modes = useAdminModesOfPayment(true);
  const [customer, setCustomer] = useState("");
  const [amount, setAmount] = useState("");
  const [modeOfPayment, setModeOfPayment] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [saving, setSaving] = useState(false);
  const { call: createPaymentEntry } = useFrappePostCall(
    "gitabook_next.website_api.admin_create_payment_entry"
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!customer.trim() || !amount || Number(amount) <= 0 || !modeOfPayment) {
      toast.error("Customer, amount and mode of payment are required");
      return;
    }
    setSaving(true);
    try {
      await createPaymentEntry({
        payment: {
          customer: customer.trim(),
          amount: Number(amount),
          mode_of_payment: modeOfPayment,
          reference_no: referenceNo || undefined,
        },
      });
      toast.success("Payment recorded");
      setCustomer("");
      setAmount("");
      setReferenceNo("");
      onDone();
    } catch {
      toast.error(
        "Could not record the payment — check the customer name and try again"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-4">
          <div>
            <Label htmlFor="pay-customer" className="mb-1.5 text-sm">
              Customer
            </Label>
            <Input
              id="pay-customer"
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="Exact customer name"
              required
            />
          </div>
          <div>
            <Label htmlFor="pay-amount" className="mb-1.5 text-sm">
              Amount (₹)
            </Label>
            <Input
              id="pay-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="pay-mode" className="mb-1.5 text-sm">
              Mode of payment
            </Label>
            <select
              id="pay-mode"
              value={modeOfPayment}
              onChange={(e) => setModeOfPayment(e.target.value)}
              required
              className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <option value="" disabled>
                Select...
              </option>
              {modes.map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="pay-ref" className="mb-1.5 text-sm">
              Reference (optional)
            </Label>
            <Input
              id="pay-ref"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
            />
          </div>
          <div className="flex items-end gap-2 sm:col-span-4">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Record payment"}
            </Button>
            <Button type="button" variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
