"use client";

import { Link } from "@/lib/i18n";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { appAsset } from "@/lib/utils";
import { useWebsiteSettings } from "@/lib/website-settings";
import { biText, type HeroConfig, type ShopSlide } from "@/lib/shop";

const SLIDE_MS = 5000;

/** Auto-advancing ad/banner carousel for the bookstore homepage.
 *  Two styles, switched from AdiWebstore Settings → Slideshow Style:
 *  "Showcase" (gradient hero + image beside copy, for book covers)
 *  and "Banner" (full-width fixed-ratio slides, for designed ads).
 *  Falls back to a brand-gradient hero while there are no slides. */
export function HomeSlideshow({
  slides,
  style = "Showcase",
  hero,
}: {
  slides: ShopSlide[];
  style?: string;
  hero?: HeroConfig;
}) {
  const { t } = useI18n();
  const fullWidth = hero?.full_width === 1;
  const keepAspect = hero?.keep_aspect === 1;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const count = slides.length;
  const go = useCallback(
    (next: number) => setIndex(((next % count) + count) % count),
    [count]
  );

  useEffect(() => {
    if (count < 2 || paused) return;
    timer.current = setInterval(() => go(index + 1), SLIDE_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [count, paused, index, go]);

  if (style === "Photo") return <PhotoHero hero={hero} />;

  if (!count) return <FallbackHero />;

  if (style === "Banner") {
    const banner = (
      <div
        className={cn(
          "relative overflow-hidden bg-[var(--brand-tint)] dark:bg-[var(--brand-dark-card)]",
          !fullWidth &&
            "rounded-2xl shadow-xl shadow-[var(--brand-deep)]/20 ring-1 ring-black/5 dark:ring-white/15"
        )}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-roledescription="carousel"
      >
        <div
          className="flex transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((slide, i) => (
            <div
              key={`${slide.image}-${i}`}
              className={cn(
                "relative w-full shrink-0",
                !keepAspect && "aspect-[2/1]"
              )}
            >
              {keepAspect ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={slide.image}
                  alt={slide.heading || `Slide ${i + 1}`}
                  loading={i === 0 ? "eager" : "lazy"}
                  className="block h-auto w-full"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={slide.image}
                  alt={slide.heading || `Slide ${i + 1}`}
                  loading={i === 0 ? "eager" : "lazy"}
                  className="absolute inset-0 size-full object-cover"
                />
              )}
              {/* optional caption — designed banners usually leave
                  heading/description empty in the slideshow doc */}
              {slide.heading || slide.description ? (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-5 pt-16 text-white sm:p-7">
                  {slide.heading ? (
                    <h2 className="max-w-xl text-lg font-bold sm:text-2xl">
                      {slide.heading}
                    </h2>
                  ) : null}
                  {slide.description ? (
                    <p className="mt-0.5 max-w-lg text-xs text-white/85 sm:text-sm">
                      {slide.description}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          ))}
        </div>
        <SlideControls count={count} index={index} go={go} slides={slides} />
      </div>
    );

    if (fullWidth) return <section className="w-full">{banner}</section>;
    return (
      <section className="bg-gradient-to-b from-[var(--brand-tint)] via-[var(--brand-tint-2)] to-transparent dark:from-[var(--brand-dark-secondary)] dark:via-[var(--brand-dark-card)]/60 dark:to-transparent">
        <div className="relative mx-auto max-w-6xl px-6 pt-5 sm:pt-7">
          {banner}
        </div>
      </section>
    );
  }

  const showcase = (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
    >
        <div
          className={cn(
            "relative overflow-hidden",
            !fullWidth &&
              "rounded-2xl shadow-xl shadow-[var(--brand-deep)]/20 ring-1 ring-black/5 dark:shadow-black/40 dark:ring-white/15"
          )}
        >
        {/* composed ad backdrop: brand gradient + glows + dot pattern */}
        <div className="absolute inset-0 bg-gradient-to-br from-[var(--brand-deep)] via-[var(--brand-mid)] to-[var(--brand-dark-accent)]" />
        <div className="absolute -top-24 -left-24 size-80 rounded-full bg-[var(--brand-moss)]/40 blur-3xl" />
        <div className="absolute -right-20 -bottom-32 size-96 rounded-full bg-[var(--brand-soft)]/25 blur-3xl" />
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.14) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />

        <div
          className="relative flex transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((slide, i) => (
            <div key={`${slide.image}-${i}`} className="w-full shrink-0">
              <div
                className={cn(
                  "grid min-h-[300px] items-center gap-4 px-8 py-8 sm:min-h-[360px] sm:grid-cols-[1fr_minmax(200px,300px)] sm:gap-10 sm:px-14 sm:py-12",
                  fullWidth && "mx-auto w-full max-w-6xl"
                )}
              >
                {/* copy + CTA */}
                <div className="order-2 pb-8 text-center sm:order-1 sm:pb-0 sm:text-left">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wide text-[var(--brand-light)] uppercase backdrop-blur">
                    <Sparkles className="size-3" />
                    {t("slide.featured")}
                  </span>
                  {slide.heading ? (
                    <h2 className="mt-4 text-2xl leading-tight font-bold text-white sm:text-4xl">
                      {slide.heading}
                    </h2>
                  ) : null}
                  {slide.description ? (
                    <p className="mx-auto mt-3 max-w-md text-sm text-white/75 sm:mx-0 sm:text-base">
                      {slide.description}
                    </p>
                  ) : null}

                  {/* shop promises — always-on written detail */}
                  <ul className="mx-auto mt-5 max-w-md space-y-1.5 text-left text-sm text-white/85 sm:mx-0">
                    {([
                      "slide.point1",
                      "slide.point2",
                      "slide.point3",
                    ] as const).map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <BadgeCheck className="mt-0.5 size-4 shrink-0 text-[var(--brand-light)]" />
                        <span>{t(point)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
                    <Button
                      asChild
                      className="bg-white text-[var(--brand-deep)] shadow-lg hover:bg-white/90"
                    >
                      <Link href="/shop">
                        {t("slide.order")}
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
                    >
                      <Link href="/shop">{t("slide.browse")}</Link>
                    </Button>
                    <Button
                      asChild
                      variant="ghost"
                      className="text-white/80 hover:bg-white/10 hover:text-white"
                    >
                      <Link href="/contact">{t("slide.contact")}</Link>
                    </Button>
                  </div>
                  <p className="mt-4 text-xs text-white/60">
                    {`${t("slide.slide")} ${i + 1} ${t("slide.of")} ${slides.length}`}{" "}
                    · {t("slide.confirm")}
                  </p>
                </div>

                {/* the ad image — always fully visible, never cropped */}
                <div className="order-1 flex justify-center sm:order-2">
                  <div className="relative">
                    <div className="absolute inset-x-4 -bottom-3 h-6 rounded-[100%] bg-black/40 blur-md" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={slide.image}
                      alt={slide.heading || `Slide ${i + 1}`}
                      loading={i === 0 ? "eager" : "lazy"}
                      className={cn(
                        "relative rotate-2 rounded-lg object-contain shadow-2xl ring-1 ring-white/20 transition-transform duration-500 hover:rotate-0",
                        keepAspect
                          ? "h-auto w-full"
                          : "max-h-40 w-auto sm:max-h-72"
                      )}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <SlideControls count={count} index={index} go={go} slides={slides} />
        </div>
    </div>
  );

  if (fullWidth) return <section className="w-full">{showcase}</section>;
  return (
    // warm band flowing out of the navbar — no floating white gap
    <section className="bg-gradient-to-b from-[var(--brand-tint)] via-[var(--brand-tint-2)] to-transparent dark:from-[var(--brand-dark-secondary)] dark:via-[var(--brand-dark-card)]/60 dark:to-transparent">
      <div className="relative mx-auto max-w-6xl px-6 pt-5 sm:pt-7">
        {showcase}
      </div>
    </section>
  );
}

/** Arrows + dots shared by both slideshow styles. */
function SlideControls({
  count,
  index,
  go,
  slides,
}: {
  count: number;
  index: number;
  go: (next: number) => void;
  slides: ShopSlide[];
}) {
  if (count < 2) return null;
  return (
    <>
      <button
        type="button"
        aria-label="Previous slide"
        onClick={() => go(index - 1)}
        className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-black/35 p-2 text-white backdrop-blur transition hover:bg-black/60"
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Next slide"
        onClick={() => go(index + 1)}
        className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-black/35 p-2 text-white backdrop-blur transition hover:bg-black/60"
      >
        <ChevronRight className="size-5" />
      </button>
      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => go(i)}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i === index
                ? "w-6 bg-white"
                : "w-1.5 bg-white/50 hover:bg-white/80"
            )}
          />
        ))}
      </div>
    </>
  );
}

/** Photo hero — a photo with heading + buttons on the left. All of it
 *  (image, texts, buttons, full-width mode) comes from AdiWebstore
 *  Settings → Homepage; the photo default ships with the app. */
function PhotoHero({ hero }: { hero?: HeroConfig }) {
  const ws = useWebsiteSettings();
  const { t, lang } = useI18n();

  const photo =
    hero?.photo || "/assets/gitabook_next/gbs/images/hero-photo.jpg";
  // "English {हिंदी}" fields — Hindi mode shows the braced part
  const title =
    biText(lang, hero?.title) ||
    ws?.homepage_title ||
    t("slide.fallback.title");
  const tagline =
    biText(lang, hero?.tagline) ||
    ws?.homepage_tagline ||
    t("slide.fallback.text");
  const primaryLabel = biText(lang, hero?.primary_label) || t("slide.order");
  const primaryUrl = hero?.primary_url || "/shop";
  const secondaryLabel =
    biText(lang, hero?.secondary_label) || t("slide.browse");
  const secondaryUrl = hero?.secondary_url || "/shop";
  const fullWidth = hero?.full_width === 1;
  const keepAspect = hero?.keep_aspect === 1;

  const inner = (
    <div
      className={cn(
        "relative overflow-hidden",
        fullWidth
          ? "w-full"
          : "rounded-2xl shadow-xl shadow-[var(--brand-deep)]/20 ring-1 ring-black/5 dark:ring-white/15"
      )}
    >
      {keepAspect ? (
        // uncropped: the hero is exactly as tall as the photo
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt={ws?.app_name || "Gita Book Shop"}
          className="block h-auto w-full"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt={ws?.app_name || "Gita Book Shop"}
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {/* left-to-right dark wash so the copy stays readable */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/5" />

      <div
        className={cn(
          "grid items-center px-8 py-10 sm:px-14 sm:py-14",
          keepAspect ? "absolute inset-0" : "relative",
          fullWidth
            ? "mx-auto w-full max-w-6xl " +
                (keepAspect ? "" : "min-h-[380px] sm:min-h-[480px]")
            : keepAspect
              ? ""
              : "min-h-[320px] sm:min-h-[400px]"
        )}
      >
        <div className="max-w-lg text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wide text-[var(--brand-light)] uppercase backdrop-blur">
            <Sparkles className="size-3" />
            {t("slide.featured")}
          </span>
          <h1 className="mt-4 text-3xl leading-tight font-bold sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3 max-w-md text-sm text-white/80 sm:text-base">
            {tagline}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="bg-white text-[var(--brand-deep)] shadow-lg hover:bg-white/90"
            >
              <Link href={primaryUrl}>
                {primaryLabel}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/35 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link href={secondaryUrl}>{secondaryLabel}</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  // full width: flush under the navbar — no band, no margins
  if (fullWidth) return <section className="w-full">{inner}</section>;

  return (
    <section className="bg-gradient-to-b from-[var(--brand-tint)] via-[var(--brand-tint-2)] to-transparent dark:from-[var(--brand-dark-secondary)] dark:via-[var(--brand-dark-card)]/60 dark:to-transparent">
      <div className="mx-auto max-w-6xl px-6 pt-5 sm:pt-7">{inner}</div>
    </section>
  );
}

function FallbackHero() {
  const ws = useWebsiteSettings();
  const { t } = useI18n();
  return (
    <section className="bg-gradient-to-b from-[var(--brand-tint)] via-[var(--brand-tint-2)] to-transparent dark:from-[var(--brand-dark-secondary)] dark:via-[var(--brand-dark-card)]/60 dark:to-transparent">
      <div className="mx-auto max-w-6xl px-6 pt-5 sm:pt-7">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--brand-deep)] via-[var(--brand-mid)] to-[var(--brand-moss)] px-6 py-16 text-center text-white shadow-xl shadow-[var(--brand-deep)]/15 ring-1 ring-black/5 sm:py-24 dark:ring-white/10">
        <BookOpen className="mx-auto size-10 text-[var(--brand-light)]" />
        <h1 className="mx-auto mt-5 max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">
          {ws?.homepage_title || t("slide.fallback.title")}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-white/80 sm:text-lg">
          {ws?.homepage_tagline || t("slide.fallback.text")}
        </p>
        <div className="mt-8 flex justify-center">
          <Button
            asChild
            size="lg"
            className="bg-white text-[var(--brand-deep)] hover:bg-white/90"
          >
            <Link href="/shop">
              {t("slide.browse")}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
      </div>
    </section>
  );
}
