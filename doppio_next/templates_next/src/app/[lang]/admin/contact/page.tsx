"use client";

import { useFrappePostCall } from "frappe-react-sdk";
import { Eye, Mail, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Link } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminContactQueries,
  type AdminContactQueryRow,
  type ContactQueryStatus,
} from "@/lib/admin";

function StatusBadge({ status }: { status: ContactQueryStatus }) {
  if (status === "Open") {
    return (
      <Badge className="bg-amber-600/10 text-amber-700 dark:text-amber-400">
        Open
      </Badge>
    );
  }
  if (status === "Replied") {
    return (
      <Badge className="bg-[var(--brand-moss)] text-white">Replied</Badge>
    );
  }
  return <Badge variant="secondary">Closed</Badge>;
}

export default function AdminContactPage() {
  const { queries, mutate, isLoading } = useAdminContactQueries(true);
  const { call: deleteQuery } = useFrappePostCall(
    "gitabook_next.website_api.admin_delete_contact_query"
  );

  async function onDelete(name: string) {
    try {
      await deleteQuery({ name });
      toast.success("Query removed");
      mutate();
    } catch {
      toast.error("Could not remove that query");
    }
  }

  const openCount = queries.filter((q) => q.status === "Open").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Contact Queries</h1>
        <p className="text-muted-foreground">
          Every message submitted from the Contact Us page — reply and it
          goes straight to their inbox.
        </p>
      </div>

      {openCount ? (
        <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
          {openCount} awaiting a reply
        </p>
      ) : null}

      <Card>
        <CardContent className="p-0">
          {isLoading && !queries.length ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="p-3 font-medium">From</th>
                    <th className="p-3 font-medium">Query type</th>
                    <th className="p-3 font-medium">Subject</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">Received</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {queries.length ? (
                    queries.map((q: AdminContactQueryRow) => (
                      <tr
                        key={q.name}
                        className="border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="p-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {q.sender_name || q.sender_email}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {q.sender_email}
                              {q.sender_phone ? ` · ${q.sender_phone}` : ""}
                            </p>
                          </div>
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {q.query_type || "—"}
                        </td>
                        <td className="max-w-64 truncate p-3">{q.subject}</td>
                        <td className="p-3">
                          <StatusBadge status={q.status} />
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {new Date(q.creation).toLocaleDateString("en-IN", {
                            dateStyle: "medium",
                          })}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-1.5">
                            <Button size="sm" variant="outline" asChild>
                              <Link
                                href={`/admin/contact/detail?name=${encodeURIComponent(
                                  q.name
                                )}`}
                              >
                                <Eye className="size-3.5" />
                                View
                              </Link>
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => onDelete(q.name)}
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
                        colSpan={6}
                        className="p-8 text-center text-muted-foreground"
                      >
                        <Mail className="mx-auto mb-2 size-8 opacity-40" />
                        No contact queries yet.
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
