"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Link, useI18n } from "@/lib/i18n";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";

import { FadeIn } from "@/components/motion";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useBlogPost } from "@/lib/blog";

export default function BlogPostPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* useSearchParams needs a Suspense boundary in static export */}
        <Suspense fallback={<PostSkeleton />}>
          <PostContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

function PostContent() {
  const { t, lang } = useI18n();
  const params = useSearchParams();
  const name = params.get("name");
  const { post, failed } = useBlogPost(name);

  if (!name || failed) return <NotFound />;
  if (!post) return <PostSkeleton />;

  return (
    <article className="mx-auto w-full max-w-3xl px-6 py-10">
      <FadeIn>
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline"
        >
          <ArrowLeft className="size-4" />
          {t("blog.back")}
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {post.category_title ? (
            <Badge variant="secondary">{post.category_title}</Badge>
          ) : null}
          {post.published_on ? (
            <span>
              {new Date(post.published_on).toLocaleDateString(
                lang === "hi" ? "hi-IN" : "en-IN",
                { dateStyle: "long" }
              )}
            </span>
          ) : null}
          {post.read_time ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" />
              {t("blog.minread").replace("{0}", String(post.read_time))}
            </span>
          ) : null}
        </div>

        <h1 className="mt-3 text-3xl font-bold tracking-tight break-words">
          {post.title}
        </h1>
        {post.blog_intro ? (
          <p className="mt-3 text-lg text-muted-foreground">
            {post.blog_intro}
          </p>
        ) : null}

        {post.blogger ? (
          <div className="mt-5 flex items-center gap-3">
            <Avatar className="size-9">
              {post.blogger.avatar ? (
                <AvatarImage
                  src={post.blogger.avatar}
                  alt={post.blogger.full_name ?? ""}
                />
              ) : null}
              <AvatarFallback className="bg-primary/10 text-sm text-primary">
                {(post.blogger.full_name ?? "?").slice(0, 1).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">
                {post.blogger.full_name || post.blogger.name}
              </p>
              {post.blogger.bio ? (
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {post.blogger.bio}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {post.meta_image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.meta_image}
            alt={post.title}
            className="mt-6 max-h-96 w-full rounded-xl object-cover"
          />
        ) : null}

        <Separator className="my-6" />
        <div
          className="prose dark:prose-invert max-w-none min-w-0 [&_*]:!bg-transparent"
          // trusted content: written by site managers
          dangerouslySetInnerHTML={{ __html: post.content }}
        />
      </FadeIn>
    </article>
  );
}

function PostSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-6 h-9 w-3/4" />
      <Skeleton className="mt-3 h-5 w-1/2" />
      <div className="mt-8 space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <p className="text-lg font-medium">{t("blog.notfound")}</p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/blog">
          {t("blog.back")}
          <ArrowRight className="size-4" />
        </Link>
      </Button>
    </div>
  );
}
