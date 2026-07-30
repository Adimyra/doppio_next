"use client";

import { useState } from "react";
import { Link } from "@/lib/i18n";
import { Search } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminCustomers } from "@/lib/admin";

const PAGE_LENGTH = 20;

export default function AdminCustomersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const { customers, totalCount, isLoading } = useAdminCustomers(
    true,
    search,
    page * PAGE_LENGTH,
    PAGE_LENGTH
  );
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_LENGTH));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
        <p className="text-muted-foreground">
          {totalCount} customer{totalCount === 1 ? "" : "s"} total.
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          placeholder="Search by name or email..."
          className="pl-8"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading && !customers.length ? (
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
                    <th className="p-3 font-medium">Customer</th>
                    <th className="p-3 font-medium">Contact</th>
                    <th className="p-3 font-medium">Group</th>
                    <th className="p-3 text-right font-medium">Orders</th>
                    <th className="p-3 text-right font-medium">
                      Total spent
                    </th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {customers.length ? (
                    customers.map((c) => (
                      <tr
                        key={c.name}
                        className="border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="p-3 font-medium">{c.customer_name}</td>
                        <td className="p-3 text-muted-foreground">
                          {c.email_id || c.mobile_no || "—"}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {c.customer_group}
                        </td>
                        <td className="p-3 text-right">{c.orders_count}</td>
                        <td className="p-3 text-right font-medium">
                          {c.formatted_total_spent}
                        </td>
                        <td className="p-3 text-right">
                          <Button asChild variant="outline" size="sm">
                            <Link
                              href={`/admin/customers/edit?name=${encodeURIComponent(c.name)}`}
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
                        No customers found.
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
