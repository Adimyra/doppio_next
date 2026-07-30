"use client";

import { Link } from "@/lib/i18n";
import {
  ArrowRight,
  Banknote,
  CalendarClock,
  Clock,
  ShoppingBag,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDashboardStats } from "@/lib/admin";
import { cn } from "@/lib/utils";

function StatCard({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: typeof Users;
  label: string;
  value: string | number;
  href?: string;
}) {
  const body = (
    <CardContent className="p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="size-4 text-primary" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight break-words">
        {value}
      </p>
    </CardContent>
  );
  if (href) {
    return (
      <Link href={href}>
        <Card className="h-full transition-all hover:-translate-y-0.5 hover:shadow-md">
          {body}
        </Card>
      </Link>
    );
  }
  return <Card className="h-full">{body}</Card>;
}

export default function AdminDashboardPage() {
  const { stats } = useAdminDashboardStats(true);

  if (!stats) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const maxTrend = Math.max(1, ...stats.trend.map((t) => t.total));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Sales overview across the storefront.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={CalendarClock}
          label="Today's sales"
          value={stats.formatted_today_sales}
          href="/admin/orders?quick=today"
        />
        <StatCard
          icon={ShoppingBag}
          label="Today's orders"
          value={stats.today_orders_count}
          href="/admin/orders?quick=today"
        />
        <StatCard
          icon={Banknote}
          label="Total sales"
          value={stats.formatted_total_sales}
        />
        <StatCard
          icon={ShoppingBag}
          label="Orders"
          value={stats.orders_count}
          href="/admin/orders"
        />
        <StatCard
          icon={Clock}
          label="Pending payment"
          value={stats.pending_payment_count}
          href="/admin/orders?quick=pending_payment"
        />
        <StatCard
          icon={Users}
          label="Customers"
          value={stats.customers_count}
          href="/admin/customers"
        />
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-semibold">Sales — last 14 days</h2>
            <span className="text-xs text-muted-foreground">
              Hover a bar for the day&apos;s total
            </span>
          </div>
          <div className="relative h-44">
            {/* subtle horizontal grid lines */}
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="border-t border-border/40" />
              ))}
              <div className="border-t border-border" />
            </div>
            <div className="relative flex h-full items-end gap-1.5 sm:gap-2.5">
              {stats.trend.map((day, i) => {
                const isToday = i === stats.trend.length - 1;
                return (
                  <div key={day.date} className="group relative h-full flex-1">
                    <div
                      className={cn(
                        "absolute bottom-0 w-full rounded-t-md transition-all",
                        isToday
                          ? "bg-primary shadow-sm"
                          : "bg-gradient-to-t from-primary/45 to-primary/75 group-hover:from-primary/70 group-hover:to-primary"
                      )}
                      style={{
                        height: `${Math.max(3, (day.total / maxTrend) * 100)}%`,
                      }}
                    />
                    {/* hover tooltip with the exact figure */}
                    <div className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full rounded-md border bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                      <span className="font-semibold">
                        ₹ {day.total.toLocaleString("en-IN")}
                      </span>
                      <span className="text-muted-foreground"> · {day.date}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>{stats.trend[0]?.date}</span>
            <span>{stats.trend[Math.floor(stats.trend.length / 2)]?.date}</span>
            <span className="font-medium text-foreground">Today</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Recent orders</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/orders">
                View all
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-2 pr-4 font-medium">Order</th>
                  <th className="pb-2 pr-4 font-medium">Customer</th>
                  <th className="pb-2 pr-4 font-medium">Date</th>
                  <th className="pb-2 pr-4 font-medium">Status</th>
                  <th className="pb-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_orders.map((order) => (
                  <tr
                    key={order.name}
                    className="border-b last:border-0 hover:bg-muted/40"
                  >
                    <td className="py-2 pr-4">
                      <Link
                        href={`/admin/orders/detail?name=${encodeURIComponent(order.name)}`}
                        className="font-medium text-primary underline-offset-2 hover:underline"
                      >
                        {order.name}
                      </Link>
                    </td>
                    <td className="py-2 pr-4">{order.customer_name}</td>
                    <td className="py-2 pr-4 text-muted-foreground">
                      {order.date}
                    </td>
                    <td className="py-2 pr-4">
                      <Badge variant="secondary">{order.status}</Badge>
                    </td>
                    <td className="py-2 text-right font-medium">
                      {order.formatted_total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
