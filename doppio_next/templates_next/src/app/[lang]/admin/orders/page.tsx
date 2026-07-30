"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Link } from "@/lib/i18n";
import { ArrowDownUp, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOrders, type AdminOrdersQuery } from "@/lib/admin";
import { cn } from "@/lib/utils";

const PAGE_LENGTH = 20;
const STATUSES = [
  "",
  "Draft",
  "To Deliver and Bill",
  "To Bill",
  "To Deliver",
  "Completed",
  "Cancelled",
  "Closed",
];
const QUICK_FILTERS = [
  { value: "", label: "All" },
  { value: "today", label: "Today" },
  { value: "pending_payment", label: "Pending payment" },
] as const;

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <AdminOrdersContent />
    </Suspense>
  );
}

function AdminOrdersContent() {
  const params = useSearchParams();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [quickFilter, setQuickFilter] = useState<
    AdminOrdersQuery["quickFilter"]
  >((params.get("quick") as AdminOrdersQuery["quickFilter"]) || "");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState<AdminOrdersQuery["sortBy"]>("creation");
  const [sortOrder, setSortOrder] =
    useState<AdminOrdersQuery["sortOrder"]>("desc");
  const [page, setPage] = useState(0);

  const { orders, totalCount, isLoading } = useAdminOrders(true, {
    search,
    status,
    quickFilter,
    fromDate,
    toDate,
    sortBy,
    sortOrder,
    start: page * PAGE_LENGTH,
    pageLength: PAGE_LENGTH,
  });
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_LENGTH));

  function resetPage() {
    setPage(0);
  }

  function toggleSort(field: NonNullable<AdminOrdersQuery["sortBy"]>) {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    resetPage();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
        <p className="text-muted-foreground">
          {totalCount} order{totalCount === 1 ? "" : "s"} total.
        </p>
      </div>

      {/* Quick filter chips */}
      <div className="flex flex-wrap gap-2">
        {QUICK_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => {
              setQuickFilter(f.value);
              resetPage();
            }}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              quickFilter === f.value
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-accent"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
            placeholder="Search by order # or customer..."
            className="pl-8"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            resetPage();
          }}
          className="border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s || "All statuses"}
            </option>
          ))}
        </select>
        <div className="flex items-end gap-2">
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">
              From
            </label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                resetPage();
              }}
              className="h-9"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">
              To
            </label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                resetPage();
              }}
              className="h-9"
            />
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading && !orders.length ? (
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
                    <th className="p-3 font-medium">Order</th>
                    <th className="p-3 font-medium">Customer</th>
                    <th className="p-3 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort("transaction_date")}
                        className="flex items-center gap-1 hover:text-foreground"
                      >
                        Date
                        <ArrowDownUp className="size-3" />
                      </button>
                    </th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">Payment</th>
                    <th className="p-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort("grand_total")}
                        className="ml-auto flex items-center gap-1 hover:text-foreground"
                      >
                        Total
                        <ArrowDownUp className="size-3" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length ? (
                    orders.map((order) => (
                      <tr
                        key={order.name}
                        className="border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="p-3">
                          <Link
                            href={`/admin/orders/detail?name=${encodeURIComponent(order.name)}`}
                            className="font-medium text-primary underline-offset-2 hover:underline"
                          >
                            {order.name}
                          </Link>
                          {order.docstatus === 0 ? (
                            <Badge variant="outline" className="ml-2">
                              Draft
                            </Badge>
                          ) : null}
                        </td>
                        <td className="p-3">{order.customer_name}</td>
                        <td className="p-3 text-muted-foreground">
                          {order.date}
                        </td>
                        <td className="p-3">
                          <Badge variant="secondary">{order.status}</Badge>
                        </td>
                        <td className="p-3">
                          {order.payment_method ? (
                            <span
                              className={cn(
                                "text-xs",
                                order.payment_status === "Paid"
                                  ? "text-green-700 dark:text-green-400"
                                  : "text-amber-700 dark:text-amber-400"
                              )}
                            >
                              {order.payment_method} ·{" "}
                              {order.payment_status || "Pending"}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="p-3 text-right font-medium">
                          {order.formatted_total}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-8 text-center text-muted-foreground"
                      >
                        No orders found.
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
