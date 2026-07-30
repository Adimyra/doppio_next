"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFrappePostCall } from "frappe-react-sdk";
import { toast } from "sonner";
import {
  ArrowLeft,
  Loader2,
  Mail,
  MessageSquareReply,
  Send,
  User,
  UserPlus,
} from "lucide-react";

import { Link } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAdminContactQueryDetail, type ContactQueryStatus } from "@/lib/admin";

function errorText(err: unknown, fallback: string) {
  const messages = (err as { _server_messages?: string })?._server_messages;
  try {
    if (messages) {
      const first = JSON.parse(JSON.parse(messages)[0]);
      if (first.message) return first.message.replace(/<[^>]+>/g, "");
    }
  } catch {
    /* keep fallback */
  }
  return fallback;
}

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

export default function AdminContactDetailPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <AdminContactDetailContent />
    </Suspense>
  );
}

function AdminContactDetailContent() {
  const name = useSearchParams().get("name");
  const { query, isLoading, mutate } = useAdminContactQueryDetail(name);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const { call: sendReply } = useFrappePostCall(
    "gitabook_next.website_api.admin_reply_contact_query"
  );
  const { call: setStatus } = useFrappePostCall(
    "gitabook_next.website_api.admin_set_contact_query_status"
  );

  async function onSendReply() {
    if (!query || !reply.trim()) return;
    setSending(true);
    try {
      await sendReply({ name: query.name, message: reply.trim() });
      toast.success("Reply sent");
      setReply("");
      mutate();
    } catch (err) {
      toast.error(errorText(err, "Could not send the reply"));
    } finally {
      setSending(false);
    }
  }

  async function onSetStatus(status: ContactQueryStatus) {
    if (!query) return;
    try {
      await setStatus({ name: query.name, status });
      toast.success(`Marked ${status}`);
      mutate();
    } catch (err) {
      toast.error(errorText(err, "Could not update status"));
    }
  }

  if (isLoading && !query) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!query) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/contact">
            <ArrowLeft className="size-4" />
            Back to Contact Queries
          </Link>
        </Button>
        <p className="text-muted-foreground">Query not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/contact">
            <ArrowLeft className="size-4" />
            Back to Contact Queries
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <StatusBadge status={query.status} />
          {query.status !== "Closed" ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onSetStatus("Closed")}
            >
              Mark closed
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onSetStatus("Open")}
            >
              Reopen
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight">
                {query.subject}
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                <User className="size-3.5" />
                {query.sender_name || query.sender_email}
                <span className="text-muted-foreground/60">·</span>
                <a
                  href={`mailto:${query.sender_email}`}
                  className="hover:text-primary hover:underline"
                >
                  {query.sender_email}
                </a>
                {query.sender_phone ? (
                  <>
                    <span className="text-muted-foreground/60">·</span>
                    <a
                      href={`tel:${query.sender_phone}`}
                      className="hover:text-primary hover:underline"
                    >
                      {query.sender_phone}
                    </a>
                  </>
                ) : null}
              </p>
              {query.query_type ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  Topic: {query.query_type}
                </p>
              ) : null}
              {query.lead ? (
                <a
                  href={`/app/lead/${encodeURIComponent(query.lead)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <UserPlus className="size-3.5" />
                  View linked Lead in Desk
                </a>
              ) : null}
            </div>
            <p className="shrink-0 text-xs text-muted-foreground">
              {new Date(query.creation).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </div>
          <Separator />
          {/* message is stored HTML-escaped (safe to drop into the
              outbound email as-is) — render it the same way here
              rather than as a JSX text node, or entities like &amp;
              would show up literally instead of decoding */}
          <div
            className="text-sm whitespace-pre-wrap"
            dangerouslySetInnerHTML={{ __html: query.message }}
          />
        </CardContent>
      </Card>

      {query.thread.length ? (
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center gap-2 font-semibold">
              <Mail className="size-4 text-primary" />
              Email thread
            </div>
            <div className="space-y-4">
              {query.thread.map((t) => (
                <div key={t.name} className="rounded-lg border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      To <span className="font-medium">{t.recipients}</span>
                    </span>
                    <span>
                      {new Date(t.creation).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium">{t.subject}</p>
                  <div
                    className="prose prose-sm dark:prose-invert mt-2 max-w-none"
                    dangerouslySetInnerHTML={{ __html: t.content }}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center gap-2 font-semibold">
            <MessageSquareReply className="size-4 text-primary" />
            Reply
          </div>
          <p className="text-xs text-muted-foreground">
            Sent straight to {query.sender_email}, threaded onto this query.
          </p>
          <Textarea
            rows={6}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Type your reply..."
          />
          <div className="flex justify-end">
            <Button onClick={onSendReply} disabled={sending || !reply.trim()}>
              {sending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              Send reply
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
