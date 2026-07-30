"use client";

import { useEffect, useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n";
import { localName, type ShopProduct } from "@/lib/shop";

type ShareProduct = Pick<ShopProduct, "name" | "title" | "title_hi">;

/* lucide removed brand icons — small inline SVGs instead */
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

/** Share a book: native share sheet where available (mobile — includes
 *  WhatsApp etc.), otherwise a WhatsApp / Facebook / X / copy-link menu. */
export function ShareButton({
  product,
  variant = "outline",
  size = "icon",
  className,
  label = false,
}: {
  product: ShareProduct;
  variant?: "outline" | "ghost" | "secondary";
  size?: "icon" | "sm" | "default";
  className?: string;
  /** show the "Share" text next to the icon */
  label?: boolean;
}) {
  const { t, lang } = useI18n();
  const [canNative, setCanNative] = useState(false);
  useEffect(() => {
    // Windows Chrome/Edge expose navigator.share but the OS dialog often
    // fails silently — trust native share only on real touch devices,
    // desktops always get the dropdown menu.
    const touch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    setCanNative(!!navigator.share && touch);
  }, []);

  const title = localName(lang, product.title, product.title_hi);

  function url() {
    return `${window.location.origin}/gbs/${lang}/product?name=${encodeURIComponent(product.name)}`;
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, text: title, url: url() });
    } catch {
      /* user closed the share sheet */
    }
  }

  async function copyLink() {
    const link = url();
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t("share.copied"));
    } catch {
      // clipboard API needs a secure context — textarea fallback for http
      try {
        const ta = document.createElement("textarea");
        ta.value = link;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        if (!ok) throw new Error("copy failed");
        toast.success(t("share.copied"));
      } catch {
        toast.error(t("share.copyfail"));
      }
    }
  }

  function openShare(shareUrl: string) {
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  }

  const trigger = (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      aria-label={t("share.share")}
      title={t("share.share")}
      onClick={canNative ? nativeShare : undefined}
    >
      <Share2 className="size-4" />
      {label ? t("share.share") : null}
    </Button>
  );

  if (canNative) return trigger;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem
          onClick={() =>
            openShare(
              `https://wa.me/?text=${encodeURIComponent(`${title} — ${url()}`)}`
            )
          }
        >
          <WhatsAppIcon className="size-4" />
          WhatsApp
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            openShare(
              `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`
            )
          }
        >
          <FacebookIcon className="size-4" />
          Facebook
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            openShare(
              `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url())}`
            )
          }
        >
          <XIcon className="size-4" />
          X (Twitter)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={copyLink}>
          <Copy className="size-4" />
          {t("share.copylink")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
