"use client";

import { useState } from "react";
import { useFrappeAuth, useFrappeGetCall, useFrappePostCall } from "frappe-react-sdk";
import { Star } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Link, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface ItemReviewRow {
  name: string;
  user: string;
  review_title?: string;
  /** stored 0-1 (fraction of 5 stars) */
  rating: number;
  comment?: string;
  published_on?: string;
}

interface ReviewsData {
  reviews: ItemReviewRow[];
  /** 0-5 scale */
  average_rating: number;
  total_reviews: number;
}

function Stars({ value, size = "size-4" }: { value: number; size?: string }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            size,
            i <= Math.round(value)
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground"
          )}
        />
      ))}
    </div>
  );
}

/** Webshop's core Item Review doctype (get_item_reviews/add_item_review),
 *  wired directly — no gitabook_next proxy needed since both are
 *  already public/whitelisted the right way. */
export function ProductReviews({ webItem }: { webItem: string }) {
  const { t } = useI18n();
  const { currentUser } = useFrappeAuth();
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: ReviewsData;
  }>(
    "webshop.webshop.doctype.item_review.item_review.get_item_reviews",
    { web_item: webItem },
    `product-reviews-${webItem}`,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  const { call: addReview } = useFrappePostCall(
    "webshop.webshop.doctype.item_review.item_review.add_item_review"
  );
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  const reviews = data?.message?.reviews ?? [];
  const avg = data?.message?.average_rating ?? 0;
  const total = data?.message?.total_reviews ?? 0;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await addReview({
        web_item: webItem,
        title: title.trim() || t("product.reviews"),
        rating: rating / 5,
        comment: comment.trim() || undefined,
      });
      toast.success(t("product.reviewthanks"));
      setOpen(false);
      setTitle("");
      setComment("");
      setRating(5);
      mutate();
    } catch (err) {
      toast.error(
        err instanceof Error && err.message ? err.message : "Could not submit review"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t("product.reviews")}</h2>
          {total ? (
            <div className="mt-1 flex items-center gap-2">
              <Stars value={avg} />
              <span className="text-sm text-muted-foreground">
                {avg.toFixed(1)} · {total}
              </span>
            </div>
          ) : null}
        </div>
        {currentUser ? (
          <Button variant="outline" onClick={() => setOpen((v) => !v)}>
            {t("product.writereview")}
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link href="/login">{t("product.reviewloginfirst")}</Link>
          </Button>
        )}
      </div>

      {open ? (
        <form
          onSubmit={onSubmit}
          className="mt-4 space-y-3 rounded-lg border p-4"
        >
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setRating(i)}
                aria-label={`${i} star`}
              >
                <Star
                  className={cn(
                    "size-6",
                    i <= rating
                      ? "fill-amber-400 text-amber-400"
                      : "text-muted-foreground"
                  )}
                />
              </button>
            ))}
          </div>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("product.reviewtitle")}
          />
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t("product.reviewcomment")}
            rows={3}
          />
          <Button type="submit" disabled={submitting}>
            {t("product.submitreview")}
          </Button>
        </form>
      ) : null}

      <div className="mt-6 space-y-4">
        {isLoading && !reviews.length ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : reviews.length ? (
          reviews.map((r) => (
            <div key={r.name} className="border-b pb-4 last:border-0">
              <div className="flex items-center gap-2">
                <Stars value={r.rating * 5} size="size-3.5" />
                {r.review_title ? (
                  <span className="text-sm font-medium">{r.review_title}</span>
                ) : null}
              </div>
              {r.comment ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {r.comment}
                </p>
              ) : null}
              {r.published_on ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {r.published_on}
                </p>
              ) : null}
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("product.noreviews")}
          </p>
        )}
      </div>
    </div>
  );
}
