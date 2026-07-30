"use client";

import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";

import { cn } from "@/lib/utils";

/** Product image gallery — big view + thumbnail strip when a book
 *  has more than one image. Contained (never cropped or overflowing). */
export function ProductGallery({
  images,
  title,
  className,
}: {
  images: string[];
  title: string;
  className?: string;
}) {
  const [active, setActive] = useState(0);

  // if the image list changes (new product in the dialog), reset
  useEffect(() => setActive(0), [images]);

  const current = images[active] ?? images[0];

  return (
    <div className={className}>
      <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl border bg-gradient-to-br from-[var(--brand-tint)] to-[var(--brand-tint-2)] dark:from-[var(--brand-dark-secondary)] dark:to-[var(--brand-dark-accent)]">
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current}
            alt={title}
            className="size-full object-contain p-2"
          />
        ) : (
          <BookOpen className="size-12 text-[var(--brand-moss)] opacity-50" />
        )}
      </div>

      {images.length > 1 ? (
        <div className="nice-scroll mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((image, i) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Image ${i + 1} of ${title}`}
              className={cn(
                "size-16 shrink-0 overflow-hidden rounded-lg border bg-muted transition-all",
                i === active
                  ? "border-primary ring-2 ring-primary/30"
                  : "opacity-70 hover:opacity-100"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt=""
                className="size-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
