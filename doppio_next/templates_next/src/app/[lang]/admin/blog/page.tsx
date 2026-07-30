"use client";

import { useEffect, useState } from "react";
import { useFrappeGetCall, useFrappePostCall } from "frappe-react-sdk";
import { toast } from "sonner";
import {
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  Newspaper,
  Pencil,
  Plus,
  Star,
  Trash2,
  UserRound,
  X,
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

const API = "gitabook_next.website_api";

/** Read a picked file as base64 (no data: prefix). */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(String(reader.result).split(",", 2)[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

interface AdminBlogPostRow {
  name: string;
  title: string;
  blog_category: string;
  blogger: string;
  published: 0 | 1;
  featured: 0 | 1;
  published_on?: string;
  web_url?: string | null;
}

interface Option {
  name: string;
  title?: string;
  short_name?: string;
  full_name?: string;
  disabled?: 0 | 1;
  user?: string;
  bio?: string;
  avatar?: string;
}

function useBlogOverview() {
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: {
      posts: AdminBlogPostRow[];
      categories: Option[];
      bloggers: Option[];
      users: Option[];
    };
  }>(`${API}.admin_blog_overview`, undefined, "admin-blog-overview", {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });
  return {
    posts: data?.message?.posts ?? [],
    categories: data?.message?.categories ?? [],
    bloggers: data?.message?.bloggers ?? [],
    users: data?.message?.users ?? [],
    isLoading,
    mutate,
  };
}

export default function AdminBlogPage() {
  const [tab, setTab] = useState<"posts" | "bloggers">("posts");
  const { posts, categories, bloggers, users, isLoading, mutate } =
    useBlogOverview();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Blog</h1>
        <p className="text-muted-foreground">
          Write posts, manage bloggers and publish to your website.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Posts" value={posts.length} icon={<Newspaper className="size-4" />} />
        <Stat
          label="Published"
          value={posts.filter((p) => p.published).length}
          icon={<CheckCircle2 className="size-4" />}
        />
        <Stat
          label="Bloggers"
          value={bloggers.filter((b) => !b.disabled).length}
          icon={<UserRound className="size-4" />}
        />
      </div>

      <div className="flex gap-2">
        {(
          [
            ["posts", "Posts"],
            ["bloggers", "Bloggers"],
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

      {tab === "posts" ? (
        <PostsTab
          posts={posts}
          categories={categories}
          bloggers={bloggers}
          isLoading={isLoading}
          refresh={() => void mutate()}
        />
      ) : (
        <BloggersTab
          bloggers={bloggers}
          users={users}
          refresh={() => void mutate()}
        />
      )}
    </div>
  );
}

function Stat({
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
/* Posts                                                               */
/* ------------------------------------------------------------------ */

function PostsTab({
  posts,
  categories,
  bloggers,
  isLoading,
  refresh,
}: {
  posts: AdminBlogPostRow[];
  categories: Option[];
  bloggers: Option[];
  isLoading: boolean;
  refresh: () => void;
}) {
  const [composing, setComposing] = useState(false);
  const [editPost, setEditPost] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const { call: deletePost } = useFrappePostCall(
    `${API}.admin_delete_blog_post`
  );

  async function onDelete(name: string) {
    setDeleting(name);
    try {
      await deletePost({ name });
      toast.success("Post deleted");
      refresh();
    } catch {
      toast.error("Could not delete the post");
    } finally {
      setDeleting(null);
      setConfirmDelete(null);
    }
  }

  return (
    <div className="space-y-4">
      {!composing && !editPost ? (
        <Button onClick={() => setComposing(true)}>
          <Plus className="size-4" />
          New post
        </Button>
      ) : (
        <PostForm
          key={editPost ?? "new"}
          postName={editPost}
          categories={categories}
          bloggers={bloggers}
          onDone={() => {
            setComposing(false);
            setEditPost(null);
            refresh();
          }}
          onCancel={() => {
            setComposing(false);
            setEditPost(null);
          }}
        />
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading && !posts.length ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-2/3" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="p-3 font-medium">Title</th>
                    <th className="p-3 font-medium">Category</th>
                    <th className="p-3 font-medium">Blogger</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">Published on</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {posts.length ? (
                    posts.map((p) => (
                      <tr
                        key={p.name}
                        className="border-b align-middle last:border-0 hover:bg-muted/40"
                      >
                        <td className="max-w-64 p-3 font-medium">
                          <span className="line-clamp-2">{p.title}</span>
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {p.blog_category}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {p.blogger}
                        </td>
                        <td className="p-3">
                          {p.published ? (
                            <Badge className="bg-green-600/10 text-green-700 dark:text-green-400">
                              Published
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Draft</Badge>
                          )}
                          {p.featured ? (
                            <Star className="ml-1 inline size-3.5 text-primary" />
                          ) : null}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {p.published_on
                            ? new Date(p.published_on).toLocaleDateString(
                                "en-IN",
                                { dateStyle: "medium" }
                              )
                            : "—"}
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          {p.published && p.web_url ? (
                            <Button
                              asChild
                              size="sm"
                              variant="ghost"
                              className="mr-1"
                            >
                              <a
                                href={p.web_url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="size-3.5" />
                                View
                              </a>
                            </Button>
                          ) : null}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditPost(p.name)}
                          >
                            <Pencil className="size-3.5" />
                            Edit
                          </Button>
                          {confirmDelete === p.name ? (
                            <span className="ml-1 inline-flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={deleting === p.name}
                                onClick={() => onDelete(p.name)}
                              >
                                {deleting === p.name ? (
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
                              onClick={() => setConfirmDelete(p.name)}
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
                        No posts yet — write your first one!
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

function PostForm({
  postName = null,
  categories,
  bloggers,
  onDone,
  onCancel,
}: {
  postName?: string | null;
  categories: Option[];
  bloggers: Option[];
  onDone: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("");
  const [intro, setIntro] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState(categories[0]?.name ?? "");
  const [blogger, setBlogger] = useState(bloggers[0]?.name ?? "");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [published, setPublished] = useState(false);
  const [featured, setFeatured] = useState(false);
  const [hideCta, setHideCta] = useState(false);
  const [emailNotify, setEmailNotify] = useState(false);
  const [disableComments, setDisableComments] = useState(false);
  const [disableLikes, setDisableLikes] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [metaImage, setMetaImage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const { call: savePost } = useFrappePostCall(`${API}.admin_save_blog_post`);
  const { call: uploadImage } = useFrappePostCall(`${API}.admin_upload_image`);
  const { call: saveCategory } = useFrappePostCall(
    `${API}.admin_save_blog_category`
  );
  const { data: postData } = useFrappeGetCall<{
    message: {
      title: string;
      blog_category: string;
      blogger: string;
      blog_intro?: string;
      content: string;
      published: 0 | 1;
      featured: 0 | 1;
      meta_title?: string;
      meta_description?: string;
      meta_image?: string;
      hide_cta: 0 | 1;
      enable_email_notification: 0 | 1;
      disable_comments: 0 | 1;
      disable_likes: 0 | 1;
    };
  }>(
    `${API}.admin_get_blog_post`,
    { name: postName ?? "" },
    postName ? `admin-blog-post-${postName}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );

  // editing — prefill once the post loads
  useEffect(() => {
    const d = postData?.message;
    if (!d) return;
    setTitle(d.title ?? "");
    setIntro(d.blog_intro ?? "");
    setContent(d.content ?? "");
    setCategory(d.blog_category ?? "");
    setBlogger(d.blogger ?? "");
    setMetaTitle(d.meta_title ?? "");
    setMetaDescription(d.meta_description ?? "");
    setMetaImage(d.meta_image ?? "");
    setPublished(!!d.published);
    setFeatured(!!d.featured);
    setHideCta(!!d.hide_cta);
    setEmailNotify(!!d.enable_email_notification);
    setDisableComments(!!d.disable_comments);
    setDisableLikes(!!d.disable_likes);
  }, [postData]);

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadImage({
        filename: file.name,
        content: await fileToBase64(file),
      });
      setMetaImage((res?.message ?? res)?.file_url ?? "");
      toast.success("Image uploaded");
    } catch {
      toast.error("Could not upload the image");
    } finally {
      setUploading(false);
    }
  }

  async function onAddCategory() {
    const value = newCategory.trim();
    if (!value) return;
    try {
      const res = await saveCategory({ title: value });
      const out = res?.message ?? res;
      setCategory(out?.name ?? value);
      setNewCategory("");
      toast.success("Category added");
    } catch {
      toast.error("Could not add the category");
    }
  }

  async function onSave() {
    if (!title.trim() || !content.trim() || !category || !blogger) {
      toast.error("Title, content, category and blogger are required");
      return;
    }
    setSaving(true);
    try {
      await savePost({
        name: postName ?? undefined,
        title: title.trim(),
        content,
        blog_category: category,
        blogger,
        blog_intro: intro.trim(),
        published: published ? 1 : 0,
        featured: featured ? 1 : 0,
        meta_title: metaTitle.trim(),
        meta_description: metaDescription.trim(),
        meta_image: metaImage,
        hide_cta: hideCta ? 1 : 0,
        enable_email_notification: emailNotify ? 1 : 0,
        disable_comments: disableComments ? 1 : 0,
        disable_likes: disableLikes ? 1 : 0,
      });
      toast.success(published ? "Post published" : "Draft saved");
      onDone();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message ? err.message : "Could not save"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center gap-2 font-semibold">
          <Newspaper className="size-4 text-primary" />
          {postName ? "Edit post" : "New post"}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="bp-title">Title</Label>
          <Input
            id="bp-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="धार्मिक ग्रंथों का भव्य संग्रह..."
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="bp-category">Category</Label>
            <select
              id="bp-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 rounded-md border bg-background px-2 text-sm"
            >
              <option value="">Select category...</option>
              {categories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.title || c.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <Input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="New category name..."
                className="h-8 text-sm"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onAddCategory}
              >
                Add
              </Button>
            </div>
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="bp-blogger">Blogger</Label>
            <select
              id="bp-blogger"
              value={blogger}
              onChange={(e) => setBlogger(e.target.value)}
              className="h-9 rounded-md border bg-background px-2 text-sm"
            >
              <option value="">Select blogger...</option>
              {bloggers
                .filter((b) => !b.disabled)
                .map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.full_name || b.name}
                  </option>
                ))}
            </select>
            <p className="text-xs text-muted-foreground">
              Add bloggers from the Bloggers tab.
            </p>
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="bp-intro">Intro (short summary)</Label>
          <Textarea
            id="bp-intro"
            value={intro}
            onChange={(e) => setIntro(e.target.value)}
            rows={2}
            placeholder="One or two lines shown in the blog list and search results."
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="bp-content">Content</Label>
          <Textarea
            id="bp-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={12}
            placeholder={
              "## Heading\n\nWrite in Markdown — ## for headings, **bold**, - lists, [links](https://...)."
            }
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="bp-meta-title">SEO title (max 60 chars)</Label>
            <Input
              id="bp-meta-title"
              value={metaTitle}
              maxLength={60}
              onChange={(e) => setMetaTitle(e.target.value)}
              placeholder="Shown in Google — defaults to the post title"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="bp-meta-desc">SEO description</Label>
            <Textarea
              id="bp-meta-desc"
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              rows={2}
              placeholder="Shown in Google — defaults to the intro"
            />
          </div>
        </div>
        <div className="grid gap-2">
          <Label>Thumbnail / social image</Label>
          <div className="flex items-center gap-3">
            {metaImage ? (
              <span className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={metaImage}
                  alt="thumbnail"
                  className="h-16 w-24 rounded-md border object-cover"
                />
                <button
                  type="button"
                  onClick={() => setMetaImage("")}
                  className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-destructive text-white"
                  aria-label="Remove image"
                >
                  <X className="size-3" />
                </button>
              </span>
            ) : null}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted">
              {uploading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ImagePlus className="size-4" />
              )}
              {metaImage ? "Change image" : "Upload image"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={onPickImage}
              />
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            Shown as the thumbnail in the blog list, the big image on the
            post, and when the link is shared on WhatsApp / social media.
          </p>
        </div>
        <div className="grid gap-2">
          <Label>Options</Label>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {(
              [
                ["Publish on website", published, setPublished],
                ["Featured (pinned on top)", featured, setFeatured],
                ["Hide shop CTA", hideCta, setHideCta],
                ["Email to subscribers", emailNotify, setEmailNotify],
                ["Disable comments", disableComments, setDisableComments],
                ["Disable likes", disableLikes, setDisableLikes],
              ] as const
            ).map(([label, value, setter]) => (
              <label
                key={label}
                className="flex cursor-pointer items-center gap-2"
              >
                <Checkbox
                  checked={value}
                  onCheckedChange={(v) => setter(v === true)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button onClick={onSave} disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : null}
            {published ? "Save & publish" : "Save draft"}
          </Button>
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Bloggers                                                            */
/* ------------------------------------------------------------------ */

function BloggersTab({
  bloggers,
  users,
  refresh,
}: {
  bloggers: Option[];
  users: Option[];
  refresh: () => void;
}) {
  const [shortName, setShortName] = useState("");
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [user, setUser] = useState("");
  const [avatar, setAvatar] = useState("");
  const [isDisabled, setIsDisabled] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { call: saveBlogger } = useFrappePostCall(`${API}.admin_save_blogger`);
  const { call: uploadImage } = useFrappePostCall(`${API}.admin_upload_image`);

  function resetForm() {
    setShortName("");
    setFullName("");
    setBio("");
    setUser("");
    setAvatar("");
    setIsDisabled(false);
    setEditing(null);
  }

  function onEdit(b: Option) {
    setEditing(b.name);
    setShortName(b.name);
    setFullName(b.full_name ?? "");
    setBio(b.bio ?? "");
    setUser(b.user ?? "");
    setAvatar(b.avatar ?? "");
    setIsDisabled(!!b.disabled);
  }

  async function onPickAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadImage({
        filename: file.name,
        content: await fileToBase64(file),
      });
      setAvatar((res?.message ?? res)?.file_url ?? "");
      toast.success("Avatar uploaded");
    } catch {
      toast.error("Could not upload the avatar");
    } finally {
      setUploading(false);
    }
  }

  async function onSave() {
    if (!shortName.trim() || !fullName.trim()) {
      toast.error("Short name and full name are required");
      return;
    }
    setSaving(true);
    try {
      await saveBlogger({
        short_name: shortName.trim(),
        full_name: fullName.trim(),
        bio: bio.trim(),
        user,
        avatar,
        disabled: isDisabled ? 1 : 0,
      });
      toast.success("Blogger saved");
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

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-2 font-semibold">
            <UserRound className="size-4 text-primary" />
            {editing ? `Edit blogger — ${editing}` : "Add blogger"}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="bl-short">Short name (ID)</Label>
              <Input
                id="bl-short"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="faiyaz"
                disabled={!!editing}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bl-full">Full name</Label>
              <Input
                id="bl-full"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Faiyaz Ahmad"
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="bl-user">Linked user account (optional)</Label>
            <select
              id="bl-user"
              value={user}
              onChange={(e) => {
                setUser(e.target.value);
                const u = users.find((x) => x.name === e.target.value);
                if (u?.full_name && !fullName.trim())
                  setFullName(u.full_name);
              }}
              className="h-9 max-w-sm rounded-md border bg-background px-2 text-sm"
            >
              <option value="">No linked user</option>
              {users.map((u) => (
                <option key={u.name} value={u.name}>
                  {u.full_name ? `${u.full_name} (${u.name})` : u.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              Linking a user lets them manage their own posts from the
              Desk, same as the Blogger form there.
            </p>
          </div>
          <div className="grid gap-2">
            <Label>Avatar</Label>
            <div className="flex items-center gap-3">
              {avatar ? (
                <span className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={avatar}
                    alt="avatar"
                    className="size-14 rounded-full border object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setAvatar("")}
                    className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-destructive text-white"
                    aria-label="Remove avatar"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ) : null}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted">
                {uploading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ImagePlus className="size-4" />
                )}
                {avatar ? "Change avatar" : "Upload avatar"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={onPickAvatar}
                />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              Shown next to the author name on blog posts.
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="bl-bio">Bio (optional)</Label>
            <Textarea
              id="bl-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={2}
              placeholder="Shown under the author's name on blog posts."
            />
          </div>
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={isDisabled}
              onCheckedChange={(v) => setIsDisabled(v === true)}
            />
            Disabled (hidden from the blogger list)
          </label>
          <div className="flex gap-2">
            <Button onClick={onSave} disabled={saving || uploading}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              Save blogger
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
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="p-3 font-medium">Blogger</th>
                <th className="p-3 font-medium">Full name</th>
                <th className="p-3 font-medium">Linked user</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {bloggers.length ? (
                bloggers.map((b) => (
                  <tr key={b.name} className="border-b last:border-0">
                    <td className="p-3 font-medium">
                      <span className="flex items-center gap-2">
                        {b.avatar ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={b.avatar}
                            alt=""
                            className="size-7 rounded-full border object-cover"
                          />
                        ) : (
                          <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {(b.full_name || b.name).slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        {b.name}
                      </span>
                    </td>
                    <td className="p-3">{b.full_name || "—"}</td>
                    <td className="p-3 text-muted-foreground">
                      {b.user || "—"}
                    </td>
                    <td className="p-3">
                      {b.disabled ? (
                        <Badge variant="secondary">Disabled</Badge>
                      ) : (
                        <Badge className="bg-green-600/10 text-green-700 dark:text-green-400">
                          Active
                        </Badge>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onEdit(b)}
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
                    colSpan={5}
                    className="p-8 text-center text-muted-foreground"
                  >
                    No bloggers yet — add the first one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
