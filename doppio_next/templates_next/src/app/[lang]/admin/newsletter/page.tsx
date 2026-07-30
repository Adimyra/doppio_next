"use client";

import { useEffect, useState } from "react";
import { useFrappeGetCall, useFrappePostCall } from "frappe-react-sdk";
import { toast } from "sonner";
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  useAdminNewsletterOverview,
  useAdminSubscribers,
  type AdminEmailGroup,
  type AdminNewsletterRow,
} from "@/lib/admin";
import { useSessionUser } from "@/lib/website-settings";

const PAGE_LENGTH = 20;

export default function AdminNewsletterPage() {
  const [tab, setTab] = useState<"newsletters" | "subscribers" | "groups">(
    "newsletters"
  );
  const {
    newsletters,
    groups,
    defaultSenderEmail,
    defaultSenderName,
    emailTemplates,
    defaultEmailTemplate,
    isLoading,
    mutate,
  } = useAdminNewsletterOverview(true);

  const totalSubscribed = groups.reduce((a, g) => a + g.subscribed, 0);
  const totalUnsubscribed = groups.reduce((a, g) => a + g.unsubscribed, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Newsletter</h1>
          <p className="text-muted-foreground">
            Send updates to your subscribers and see who joined or left.
          </p>
        </div>
      </div>

      {/* stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Active subscribers"
          value={totalSubscribed}
          icon={<Users className="size-4" />}
        />
        <StatCard
          label="Unsubscribed"
          value={totalUnsubscribed}
          icon={<XCircle className="size-4" />}
        />
        <StatCard
          label="Newsletters sent"
          value={newsletters.filter((n) => n.email_sent).length}
          icon={<Send className="size-4" />}
        />
      </div>

      {/* tabs */}
      <div className="flex gap-2">
        {(
          [
            ["newsletters", "Newsletters"],
            ["subscribers", "Subscribers"],
            ["groups", "Groups"],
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

      {tab === "newsletters" ? (
        <NewslettersTab
          newsletters={newsletters}
          groupNames={groups.map((g) => g.name)}
          defaultSenderEmail={defaultSenderEmail}
          defaultSenderName={defaultSenderName}
          emailTemplates={emailTemplates}
          defaultEmailTemplate={defaultEmailTemplate}
          isLoading={isLoading}
          refresh={() => void mutate()}
        />
      ) : tab === "subscribers" ? (
        <SubscribersTab groupNames={groups.map((g) => g.name)} />
      ) : (
        <GroupsTab
          groups={groups}
          emailTemplates={emailTemplates}
          refresh={() => void mutate()}
        />
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-bold">{value}</p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
          {icon}
        </span>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Newsletters                                                         */
/* ------------------------------------------------------------------ */

function NewslettersTab({
  newsletters,
  groupNames,
  defaultSenderEmail,
  defaultSenderName,
  emailTemplates,
  defaultEmailTemplate,
  isLoading,
  refresh,
}: {
  newsletters: AdminNewsletterRow[];
  groupNames: string[];
  defaultSenderEmail: string;
  defaultSenderName: string;
  emailTemplates: string[];
  defaultEmailTemplate: string;
  isLoading: boolean;
  refresh: () => void;
}) {
  const [composing, setComposing] = useState(false);
  const [editDraft, setEditDraft] = useState<string | null>(null);
  const [confirmSend, setConfirmSend] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const { call: sendNewsletter } = useFrappePostCall(
    "gitabook_next.website_api.admin_send_newsletter"
  );
  const { call: deleteNewsletter } = useFrappePostCall(
    "gitabook_next.website_api.admin_delete_newsletter"
  );

  async function onDelete(name: string) {
    setDeleting(name);
    try {
      await deleteNewsletter({ name });
      toast.success("Newsletter deleted");
      refresh();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Could not delete the newsletter"
      );
    } finally {
      setDeleting(null);
      setConfirmDelete(null);
    }
  }

  async function onSend(name: string) {
    setSending(name);
    try {
      const res = await sendNewsletter({ name });
      const out = res?.message ?? res;
      if (out?.failed?.length) {
        toast.warning(
          `Sent to ${out.sent}, failed for ${out.failed.join(", ")}`
        );
      } else {
        toast.success(`Newsletter sent to ${out?.sent ?? 0} subscribers`);
      }
      refresh();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Could not send the newsletter"
      );
    } finally {
      setSending(null);
      setConfirmSend(null);
    }
  }

  return (
    <div className="space-y-4">
      {!composing && !editDraft ? (
        <Button onClick={() => setComposing(true)}>
          <Plus className="size-4" />
          New newsletter
        </Button>
      ) : (
        <ComposeCard
          key={editDraft ?? "new"}
          draftName={editDraft}
          groupNames={groupNames}
          defaultSenderEmail={defaultSenderEmail}
          defaultSenderName={defaultSenderName}
          emailTemplates={emailTemplates}
          defaultEmailTemplate={defaultEmailTemplate}
          onDone={() => {
            setComposing(false);
            setEditDraft(null);
            refresh();
          }}
          onCancel={() => {
            setComposing(false);
            setEditDraft(null);
          }}
        />
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading && !newsletters.length ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-2/3" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="p-3 font-medium">Subject</th>
                    <th className="p-3 font-medium">Groups</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">Sent at</th>
                    <th className="p-3 text-right font-medium">Delivered</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {newsletters.length ? (
                    newsletters.map((n) => (
                      <tr
                        key={n.name}
                        className="border-b align-middle last:border-0 hover:bg-muted/40"
                      >
                        <td className="max-w-72 p-3 font-medium">
                          <span className="line-clamp-2">{n.subject}</span>
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {n.groups.join(", ") || "—"}
                        </td>
                        <td className="p-3">
                          {n.email_sent ? (
                            <Badge className="bg-green-600/10 text-green-700 dark:text-green-400">
                              <CheckCircle2 className="size-3" />
                              Sent
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Draft</Badge>
                          )}
                          {n.failed ? (
                            <span className="ml-2 text-xs text-destructive">
                              {n.failed} failed
                            </span>
                          ) : null}
                          {n.pending ? (
                            <span className="ml-2 text-xs text-muted-foreground">
                              {n.pending} pending
                            </span>
                          ) : null}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {n.email_sent_at
                            ? new Date(n.email_sent_at).toLocaleString(
                                "en-IN",
                                { dateStyle: "medium", timeStyle: "short" }
                              )
                            : "—"}
                        </td>
                        <td className="p-3 text-right">
                          {n.email_sent ? n.delivered : "—"}
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          {n.published && n.web_url ? (
                            <Button
                              asChild
                              size="sm"
                              variant="ghost"
                              className="mr-1"
                            >
                              <a
                                href={n.web_url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="size-3.5" />
                                View
                              </a>
                            </Button>
                          ) : null}
                          {!n.email_sent ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="mr-1"
                              onClick={() => setEditDraft(n.name)}
                            >
                              <Pencil className="size-3.5" />
                              Edit
                            </Button>
                          ) : null}
                          {!n.email_sent ? (
                            confirmSend === n.name ? (
                              <span className="inline-flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">
                                  Send now?
                                </span>
                                <Button
                                  size="sm"
                                  disabled={sending === n.name}
                                  onClick={() => onSend(n.name)}
                                >
                                  {sending === n.name ? (
                                    <Loader2 className="size-4 animate-spin" />
                                  ) : (
                                    "Yes, send"
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setConfirmSend(null)}
                                >
                                  No
                                </Button>
                              </span>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setConfirmSend(n.name)}
                              >
                                <Send className="size-3.5" />
                                Send
                              </Button>
                            )
                          ) : null}
                          {confirmDelete === n.name ? (
                            <span className="ml-1 inline-flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                Delete{n.email_sent ? " (removes web page)" : ""}?
                              </span>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={deleting === n.name}
                                onClick={() => onDelete(n.name)}
                              >
                                {deleting === n.name ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  "Yes, delete"
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmDelete(null)}
                              >
                                No
                              </Button>
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="ml-1 text-destructive hover:text-destructive"
                              onClick={() => setConfirmDelete(n.name)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-8 text-center text-muted-foreground"
                      >
                        No newsletters yet — write your first one!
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

function ComposeCard({
  draftName = null,
  groupNames,
  defaultSenderEmail,
  defaultSenderName,
  emailTemplates,
  defaultEmailTemplate,
  onDone,
  onCancel,
}: {
  draftName?: string | null;
  groupNames: string[];
  defaultSenderEmail: string;
  defaultSenderName: string;
  emailTemplates: string[];
  defaultEmailTemplate: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { sessionUser } = useSessionUser();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [senderName, setSenderName] = useState(defaultSenderName);
  const [senderEmail, setSenderEmail] = useState(defaultSenderEmail);
  const [emailTemplate, setEmailTemplate] = useState(defaultEmailTemplate);
  const [publish, setPublish] = useState(false);
  const [webviewLink, setWebviewLink] = useState(false);
  const [testEmail, setTestEmail] = useState(sessionUser?.email ?? "");
  const [selected, setSelected] = useState<string[]>(
    groupNames.length === 1 ? [...groupNames] : []
  );
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const { call: saveNewsletter } = useFrappePostCall(
    "gitabook_next.website_api.admin_save_newsletter"
  );
  const { call: sendNewsletter } = useFrappePostCall(
    "gitabook_next.website_api.admin_send_newsletter"
  );
  const { data: draftData } = useFrappeGetCall<{
    message: {
      subject: string;
      message: string;
      email_groups: string[];
      sender_email?: string;
      sender_name?: string;
      email_template?: string;
      published: 0 | 1;
      send_webview_link: 0 | 1;
    };
  }>(
    "gitabook_next.website_api.admin_get_newsletter",
    { name: draftName ?? "" },
    draftName ? `admin-newsletter-${draftName}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );

  // editing a draft — prefill the form once it loads
  useEffect(() => {
    const d = draftData?.message;
    if (!d) return;
    setSubject(d.subject ?? "");
    setMessage(d.message ?? "");
    setSelected(d.email_groups ?? []);
    if (d.sender_email) setSenderEmail(d.sender_email);
    if (d.sender_name) setSenderName(d.sender_name);
    setEmailTemplate(d.email_template ?? "");
    setWebviewLink(!!d.send_webview_link);
    setPublish(!!d.published);
  }, [draftData]);

  // prefill once the overview/session data arrives
  useEffect(() => {
    setSenderName((v) => v || defaultSenderName);
    setSenderEmail((v) => v || defaultSenderEmail);
  }, [defaultSenderName, defaultSenderEmail]);
  useEffect(() => {
    setEmailTemplate((v) => v || defaultEmailTemplate);
  }, [defaultEmailTemplate]);
  useEffect(() => {
    setTestEmail((v) => v || sessionUser?.email || "");
  }, [sessionUser?.email]);

  function toggleGroup(g: string) {
    setSelected((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
    );
  }

  async function saveDraft(): Promise<string | null> {
    if (!subject.trim() || !message.trim() || !selected.length) {
      toast.error("Subject, message and at least one group are required");
      return null;
    }
    const res = await saveNewsletter({
      name: draftName ?? undefined,
      subject: subject.trim(),
      message,
      email_groups: JSON.stringify(selected),
      sender_email: senderEmail.trim() || undefined,
      sender_name: senderName.trim(),
      email_template: emailTemplate,
      published: publish || webviewLink ? 1 : 0,
      send_webview_link: webviewLink ? 1 : 0,
    });
    return (res?.message ?? res)?.name ?? null;
  }

  async function onSaveDraft() {
    setSaving(true);
    try {
      const name = await saveDraft();
      if (name) {
        toast.success("Draft saved");
        onDone();
      }
    } catch (err) {
      toast.error(
        err instanceof Error && err.message ? err.message : "Could not save"
      );
    } finally {
      setSaving(false);
    }
  }

  async function onTestSend() {
    const target = testEmail.trim();
    if (!target) {
      toast.error("Enter an email address for the test send");
      return;
    }
    setTesting(true);
    try {
      const name = await saveDraft();
      if (name) {
        await sendNewsletter({ name, test_email: target });
        toast.success(`Test sent to ${target} — draft saved below`);
        onDone();
      }
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Could not send the test"
      );
    } finally {
      setTesting(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center gap-2 font-semibold">
          <Mail className="size-4 text-primary" />
          {draftName ? "Edit newsletter" : "New newsletter"}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="nl-subject">Subject</Label>
          <Input
            id="nl-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="🕉️ New granths this month..."
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="nl-sender-name">Sender name</Label>
            <Input
              id="nl-sender-name"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Gita Book Shop"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="nl-sender-email">Sender email</Label>
            <Input
              id="nl-sender-email"
              type="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              placeholder="sales@gitabookshop.com"
            />
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="nl-template">Design template</Label>
          <select
            id="nl-template"
            value={emailTemplate}
            onChange={(e) => setEmailTemplate(e.target.value)}
            className="h-9 max-w-sm rounded-md border bg-background px-2 text-sm"
          >
            <option value="">Plain (no brand design)</option>
            {emailTemplates.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            Your message is placed inside the selected design — header,
            logo and footer come from the template.
          </p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="nl-message">Message</Label>
          <Textarea
            id="nl-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={8}
            placeholder={
              "Namaste,\n\nWrite your update here. Plain text works — blank lines start a new paragraph, **bold** and [links](https://...) are supported."
            }
          />
        </div>
        <div className="grid gap-2">
          <Label>Send to</Label>
          <div className="flex flex-wrap gap-4">
            {groupNames.map((g) => (
              <label
                key={g}
                className="flex cursor-pointer items-center gap-2 text-sm"
              >
                <Checkbox
                  checked={selected.includes(g)}
                  onCheckedChange={() => toggleGroup(g)}
                />
                {g}
              </label>
            ))}
          </div>
        </div>
        <div className="grid gap-2">
          <Label>Website</Label>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox
                checked={publish || webviewLink}
                onCheckedChange={(v) => setPublish(v === true)}
                disabled={webviewLink}
              />
              <Globe className="size-4 text-muted-foreground" />
              Publish on website (public archive page)
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox
                checked={webviewLink}
                onCheckedChange={(v) => setWebviewLink(v === true)}
              />
              <ExternalLink className="size-4 text-muted-foreground" />
              Add &quot;View in browser&quot; link in the email
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            The web page uses your website design. The &quot;View in
            browser&quot; link needs the page, so it publishes
            automatically.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button onClick={onSaveDraft} disabled={saving || testing}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : null}
            Save draft
          </Button>
          <span className="inline-flex items-center gap-2">
            <Input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="test@example.com"
              className="h-9 w-56"
            />
            <Button
              variant="outline"
              onClick={onTestSend}
              disabled={saving || testing}
            >
              {testing ? <Loader2 className="size-4 animate-spin" /> : null}
              Send test
            </Button>
          </span>
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Saving creates a draft — you send it from the list below, after a
          confirmation. Every email includes an unsubscribe link
          automatically.
        </p>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Subscribers                                                         */
/* ------------------------------------------------------------------ */

function SubscribersTab({ groupNames }: { groupNames: string[] }) {
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState<"" | "subscribed" | "unsubscribed">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const { members, totalCount, isLoading, mutate } = useAdminSubscribers(true, {
    group,
    status,
    search,
    start: page * PAGE_LENGTH,
    pageLength: PAGE_LENGTH,
  });
  const { call: toggleSubscriber } = useFrappePostCall(
    "gitabook_next.website_api.admin_toggle_subscriber"
  );
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_LENGTH));

  async function onToggle(member: string, unsubscribed: 0 | 1) {
    try {
      await toggleSubscriber({ member, unsubscribed: unsubscribed ? 0 : 1 });
      toast.success(
        unsubscribed ? "Subscriber re-subscribed" : "Subscriber unsubscribed"
      );
      void mutate();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Could not update the subscriber — try a hard refresh (Cmd+Shift+R)"
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search email..."
            className="w-56 pl-8"
          />
        </div>
        {groupNames.length > 1 ? (
          <select
            value={group}
            onChange={(e) => {
              setGroup(e.target.value);
              setPage(0);
            }}
            className="h-9 rounded-md border bg-background px-2 text-sm"
          >
            <option value="">All groups</option>
            {groupNames.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        ) : null}
        {(
          [
            ["", "All"],
            ["subscribed", "Subscribed"],
            ["unsubscribed", "Unsubscribed"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => {
              setStatus(key);
              setPage(0);
            }}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              status === key
                ? "border-primary bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto text-sm text-muted-foreground">
          {totalCount} total
        </span>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading && !members.length ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-2/3" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="p-3 font-medium">Email</th>
                    <th className="p-3 font-medium">Group</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">Joined</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {members.length ? (
                    members.map((m) => (
                      <tr
                        key={m.name}
                        className="border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="p-3 font-medium">{m.email}</td>
                        <td className="p-3 text-muted-foreground">
                          {m.email_group}
                        </td>
                        <td className="p-3">
                          {m.unsubscribed ? (
                            <Badge variant="secondary">Unsubscribed</Badge>
                          ) : (
                            <Badge className="bg-green-600/10 text-green-700 dark:text-green-400">
                              Subscribed
                            </Badge>
                          )}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {new Date(m.creation).toLocaleDateString("en-IN", {
                            dateStyle: "medium",
                          })}
                        </td>
                        <td className="p-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onToggle(m.name, m.unsubscribed)}
                          >
                            {m.unsubscribed ? "Re-subscribe" : "Unsubscribe"}
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-8 text-center text-muted-foreground"
                      >
                        No subscribers found.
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


/* ------------------------------------------------------------------ */
/* Email groups                                                        */
/* ------------------------------------------------------------------ */

function GroupsTab({
  groups,
  emailTemplates,
  refresh,
}: {
  groups: AdminEmailGroup[];
  emailTemplates: string[];
  refresh: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [welcomeTemplate, setWelcomeTemplate] = useState("");
  const [confirmationTemplate, setConfirmationTemplate] = useState("");
  const [welcomeBackTemplate, setWelcomeBackTemplate] = useState("");
  const [saving, setSaving] = useState(false);
  const { call: saveGroup } = useFrappePostCall(
    "gitabook_next.website_api.admin_save_email_group"
  );

  function resetForm() {
    setEditing(null);
    setTitle("");
    setWelcomeTemplate("");
    setConfirmationTemplate("");
    setWelcomeBackTemplate("");
  }

  function onEdit(g: AdminEmailGroup) {
    setEditing(g.name);
    setTitle(g.title ?? g.name);
    setWelcomeTemplate(g.welcome_email_template ?? "");
    setConfirmationTemplate(g.confirmation_email_template ?? "");
    setWelcomeBackTemplate(g.welcome_back_template ?? "");
  }

  async function onSave() {
    if (!title.trim()) {
      toast.error("Group name is required");
      return;
    }
    setSaving(true);
    try {
      await saveGroup({
        name: editing ?? undefined,
        title: title.trim(),
        welcome_email_template: welcomeTemplate,
        confirmation_email_template: confirmationTemplate,
        welcome_back_template: welcomeBackTemplate,
      });
      toast.success("Email group saved");
      resetForm();
      refresh();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message ? err.message : "Could not save"
      );
    } finally {
      setSaving(false);
    }
  }

  const templateSelect = (
    value: string,
    onChange: (v: string) => void,
    id: string
  ) => (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 rounded-md border bg-background px-2 text-sm"
    >
      <option value="">None</option>
      {emailTemplates.map((t) => (
        <option key={t} value={t}>
          {t}
        </option>
      ))}
    </select>
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-2 font-semibold">
            <Users className="size-4 text-primary" />
            {editing ? `Edit group — ${editing}` : "New email group"}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="grid gap-2">
              <Label htmlFor="eg-title">Group name</Label>
              <Input
                id="eg-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Festival offers"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="eg-welcome">Welcome email template</Label>
              {templateSelect(welcomeTemplate, setWelcomeTemplate, "eg-welcome")}
              <p className="text-xs text-muted-foreground">
                Sent when someone subscribes to this group.
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="eg-back">Welcome back template</Label>
              {templateSelect(
                welcomeBackTemplate,
                setWelcomeBackTemplate,
                "eg-back"
              )}
              <p className="text-xs text-muted-foreground">
                Sent when someone re-subscribes after unsubscribing.
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="eg-confirm">Confirmation email template</Label>
              {templateSelect(
                confirmationTemplate,
                setConfirmationTemplate,
                "eg-confirm"
              )}
              <p className="text-xs text-muted-foreground">
                Used by double opt-in subscription flows.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={onSave} disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              Save group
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
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="p-3 font-medium">Group</th>
                  <th className="p-3 text-right font-medium">Subscribed</th>
                  <th className="p-3 text-right font-medium">Unsubscribed</th>
                  <th className="p-3 font-medium">Welcome template</th>
                  <th className="p-3 font-medium">Welcome back</th>
                  <th className="p-3 font-medium">Confirmation template</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {groups.length ? (
                  groups.map((g) => (
                    <tr key={g.name} className="border-b last:border-0">
                      <td className="p-3 font-medium">{g.title || g.name}</td>
                      <td className="p-3 text-right">{g.subscribed}</td>
                      <td className="p-3 text-right text-muted-foreground">
                        {g.unsubscribed}
                      </td>
                      <td className="max-w-52 p-3 text-muted-foreground">
                        <span className="line-clamp-1">
                          {g.welcome_email_template || "—"}
                        </span>
                      </td>
                      <td className="max-w-52 p-3 text-muted-foreground">
                        <span className="line-clamp-1">
                          {g.welcome_back_template || "—"}
                        </span>
                      </td>
                      <td className="max-w-52 p-3 text-muted-foreground">
                        <span className="line-clamp-1">
                          {g.confirmation_email_template || "—"}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onEdit(g)}
                        >
                          <Pencil className="size-3.5" />
                          Edit
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-8 text-center text-muted-foreground"
                    >
                      No email groups yet.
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
