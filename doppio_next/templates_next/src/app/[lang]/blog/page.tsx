"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Link, useI18n } from "@/lib/i18n";
import { ArrowRight, Clock, Star, UserRound } from "lucide-react";

import { FadeIn } from "@/components/motion";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useBlogPosts } from "@/lib/blog";

export default function BlogPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* useSearchParams needs a Suspense boundary in static export */}
        <Suspense fallback={null}>
          <BlogContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

function BlogContent() {
  const { t, lang } = useI18n();
  const params = useSearchParams();
  const [category, setCategory] = useState(params.get("category") ?? "");
  const { posts, categories, isLoading } = useBlogPosts(category);

  return (
    <section className="mx-auto w-full max-w-3xl px-6 py-10">
      <FadeIn>
        <h1 className="text-3xl font-bold tracking-tight">
          {t("blog.title")}
        </h1>
        <p className="mt-2 text-muted-foreground">{t("blog.sub")}</p>

        {categories.length > 1 ? (
          <div className="mt-5 flex flex-wrap gap-2">
            <CategoryChip
              active={!category}
              label={t("blog.all")}
              onClick={() => setCategory("")}
            />
            {categories.map((c) => (
              <CategoryChip
                key={c.name}
                active={category === c.name}
                label={c.title}
                onClick={() => setCategory(c.name)}
              />
            ))}
          </div>
        ) : null}

        <div className="mt-8 space-y-4">
          {isLoading && !posts.length ? (
            <>
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </>
          ) : posts.length ? (
            posts.map((post) => {
              const meta = (
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {post.featured ? (
                    <Badge className="bg-primary/10 text-primary">
                      <Star className="size-3" />
                      {t("blog.featured")}
                    </Badge>
                  ) : null}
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
                      {t("blog.minread").replace(
                        "{0}",
                        String(post.read_time)
                      )}
                    </span>
                  ) : null}
                </div>
              );
              const footer = (
                <div className="mt-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <UserRound className="size-3.5" />
                    {post.blogger_name || post.blogger}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                    {t("nlarchive.read")}
                    <ArrowRight className="size-4" />
                  </span>
                </div>
              );

              // featured posts get the big hero treatment
              if (post.featured) {
                return (
                  <Link
                    key={post.name}
                    href={`/blog/post?name=${encodeURIComponent(post.name)}`}
                    className="block"
                  >
                    <Card className="overflow-hidden py-0 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
                      {post.meta_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.meta_image}
                          alt={post.title}
                          className="h-52 w-full object-cover sm:h-64"
                        />
                      ) : null}
                      <CardContent className="p-6 pt-5 pb-6">
                        {meta}
                        <h2 className="mt-2 text-2xl leading-snug font-bold">
                          {post.title}
                        </h2>
                        {post.blog_intro ? (
                          <p className="mt-2 line-clamp-3 text-muted-foreground">
                            {post.blog_intro}
                          </p>
                        ) : null}
                        {footer}
                      </CardContent>
                    </Card>
                  </Link>
                );
              }

              return (
                <Link
                  key={post.name}
                  href={`/blog/post?name=${encodeURIComponent(post.name)}`}
                  className="block"
                >
                  <Card className="transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                    <CardContent className="flex gap-4 p-5">
                      <div className="min-w-0 flex-1">
                        {meta}
                        <h2 className="mt-2 text-lg leading-snug font-semibold">
                          {post.title}
                        </h2>
                        {post.blog_intro ? (
                          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                            {post.blog_intro}
                          </p>
                        ) : null}
                        {footer}
                      </div>
                      {post.meta_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.meta_image}
                          alt={post.title}
                          className="hidden size-28 shrink-0 rounded-lg object-cover sm:block"
                        />
                      ) : null}
                    </CardContent>
                  </Card>
                </Link>
              );
            })
          ) : (
            <Card>
              <CardContent className="p-10 text-center text-muted-foreground">
                {t("blog.empty")}
              </CardContent>
            </Card>
          )}
        </div>
      </FadeIn>
    </section>
  );
}

function CategoryChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-background text-muted-foreground hover:text-foreground"
      )}
    >
      {label}
    </button>
  );
}
