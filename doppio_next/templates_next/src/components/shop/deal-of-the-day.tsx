"use client";

import { useEffect, useState } from "react";
import {
  Clock,
  Flame,
  Percent,
  Sparkles,
  Star,
  Tag,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { FadeIn, StaggerContainer, StaggerItem } from "@/components/motion";
import { CartActions } from "@/components/shop/add-to-cart";
import { ProductImage } from "@/components/shop/product-card";
import { ShareButton } from "@/components/share-button";
import { Card, CardContent } from "@/components/ui/card";
import { Link, useI18n } from "@/lib/i18n";
import {
  localName,
  useDealsOfTheDay,
  type DealFlagIcon,
  type DealOfTheDay,
} from "@/lib/shop";
import { cn } from "@/lib/utils";

export const FLAG_ICON_COMPONENTS: Record<DealFlagIcon, LucideIcon> = {
  Flame,
  Zap,
  Clock,
  Star,
  Percent,
  Tag,
  Sparkles,
};

/** "YYYY-MM-DD HH:mm:ss" (site-local, no timezone suffix) parses as
 *  local time in JS — matches how the admin sets it via a plain
 *  datetime-local input, no UTC conversion involved either side. */
export function remaining(endDatetime: string) {
  const end = new Date(endDatetime.replace(" ", "T")).getTime();
  const ms = Math.max(0, end - Date.now());
  const totalSeconds = Math.floor(ms / 1000);
  return {
    expired: ms <= 0,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="flex size-11 items-center justify-center rounded-lg bg-white/15 text-lg font-bold tabular-nums text-white @sm:size-12 @sm:text-xl @xl:size-14 @xl:text-2xl">
        {pad(value)}
      </span>
      <span className="mt-1 text-[10px] tracking-wide text-white/70 uppercase @xl:text-xs">
        {label}
      </span>
    </div>
  );
}

/** Layout responds to the CARD's own rendered width (via a container
 *  query), not the viewport — the same card looks right whether it's
 *  alone and full-width, or one of two side by side. */
function DealCard({ deal }: { deal: DealOfTheDay }) {
  const { t, lang } = useI18n();
  const [time, setTime] = useState(() => remaining(deal.end_datetime));

  useEffect(() => {
    const id = setInterval(() => setTime(remaining(deal.end_datetime)), 1000);
    return () => clearInterval(id);
  }, [deal.end_datetime]);

  if (time.expired) return null;

  const FlagIcon = FLAG_ICON_COMPONENTS[deal.flag_icon] ?? Flame;

  return (
    <Card className="@container relative overflow-hidden border-0 bg-gradient-to-br from-[var(--brand-deep)] to-[var(--brand-dark-secondary)] text-white shadow-xl">
      {/* two slow-breathing halos — a quiet "divine light" feel rather
          than a static blob; staggered so they never move in unison */}
      <div className="animate-glow-pulse pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-white/15 blur-3xl @xl:size-80" />
      <div
        className="animate-glow-pulse pointer-events-none absolute -bottom-20 -left-20 size-56 rounded-full bg-[var(--brand-light)]/20 blur-3xl @xl:size-72"
        style={{ animationDelay: "-2.5s" }}
      />
      <CardContent className="relative grid gap-6 p-6 @sm:grid-cols-[180px_1fr] @sm:items-center @sm:p-8 @xl:grid-cols-[240px_1fr] @xl:gap-10 @xl:p-10">
        <Link
          href={`/product?name=${encodeURIComponent(deal.product.name)}`}
          className="relative mx-auto aspect-[3/4] w-36 shrink-0 overflow-hidden rounded-lg bg-white/10 shadow-lg @sm:mx-0 @sm:w-full"
        >
          <ProductImage product={deal.product} />
          <span
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            className="absolute top-1.5 right-1.5 z-10"
          >
            <ShareButton
              product={deal.product}
              variant="secondary"
              className="size-8 rounded-full bg-background/80 shadow-sm backdrop-blur-sm"
            />
          </span>
        </Link>
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase">
            <FlagIcon className="size-3.5 text-[var(--brand-light)]" />
            {deal.badge_text}
          </span>
          <Link href={`/product?name=${encodeURIComponent(deal.product.name)}`}>
            <h3 className="mt-3 line-clamp-2 text-xl font-bold tracking-tight @sm:text-2xl @xl:text-3xl">
              {localName(lang, deal.product.title, deal.product.title_hi)}
            </h3>
          </Link>
          {deal.product.price ? (
            <p className="mt-1 text-lg font-bold text-[var(--brand-light)] @xl:text-xl">
              {deal.product.price.formatted}
            </p>
          ) : null}

          <div className="mt-4 flex gap-2 @sm:gap-3 @xl:gap-4">
            <CountdownUnit value={time.days} label={t("deal.days")} />
            <CountdownUnit value={time.hours} label={t("deal.hours")} />
            <CountdownUnit value={time.minutes} label={t("deal.mins")} />
            <CountdownUnit value={time.seconds} label={t("deal.secs")} />
          </div>

          <div className="mt-5 max-w-xs @xl:max-w-sm">
            <CartActions product={deal.product} size="lg" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** Homepage "Deal of the Day" section — one card per currently-live
 *  deal, each with its own countdown. Renders nothing at all when
 *  there are no live deals, so it never leaves an empty gap. */
export function DealOfTheDaySection() {
  const { t } = useI18n();
  const { deals } = useDealsOfTheDay();

  if (!deals.length) return null;

  return (
    <section className="mx-auto max-w-6xl px-6 pt-14 pb-16">
      <FadeIn>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {t("deal.title")}
        </h2>
        <p className="mt-1 text-muted-foreground">{t("deal.sub")}</p>
      </FadeIn>
      {/* only go 2-up once there's a second deal to sit beside — a
          single deal fills the full width instead of leaving half the
          section blank */}
      <StaggerContainer
        className={cn("mt-6 grid gap-4", deals.length > 1 && "lg:grid-cols-2")}
      >
        {deals.map((deal) => (
          <StaggerItem key={deal.name}>
            <DealCard deal={deal} />
          </StaggerItem>
        ))}
      </StaggerContainer>
    </section>
  );
}
