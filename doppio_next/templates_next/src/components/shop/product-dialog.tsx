"use client";

import { Link } from "@/lib/i18n";
import { ArrowRight, Expand, Tag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CartActions } from "@/components/shop/add-to-cart";
import { ProductGallery } from "@/components/shop/product-gallery";
import { ShareButton } from "@/components/share-button";
import { useI18n } from "@/lib/i18n";
import { localName, useShopProduct, type ShopProduct } from "@/lib/shop";

/** Quick view of a book in a dialog — gallery with thumbnails,
 *  price, description, cart actions and a link to the full page. */
export function ProductDialog({
  product,
  onClose,
}: {
  product: ShopProduct | null;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const detail = useShopProduct(product?.name ?? null);
  const view = detail ?? product;
  const images =
    detail?.images?.length
      ? detail.images
      : view?.image
        ? [view.image]
        : [];

  return (
    <Dialog open={!!product} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="gap-0 p-0 sm:max-w-3xl">
        {view ? (
          <div className="nice-scroll max-h-[85vh] overflow-y-auto overscroll-contain">
            <div className="grid sm:grid-cols-[300px_1fr]">
              {/* Gallery — own column, never overlaps the content */}
              <div className="p-4 pb-0 sm:p-5 sm:pb-5">
                <ProductGallery images={images} title={view.title} />
              </div>

              <div className="flex min-w-0 flex-col p-5 sm:p-6 sm:pl-2">
                <DialogHeader className="text-left">
                  {view.item_group ? (
                    <Badge variant="secondary" className="mb-1 w-fit">
                      <Tag className="size-3" />
                      {localName(lang, view.item_group, view.item_group_hi)}
                    </Badge>
                  ) : null}
                  <DialogTitle className="pr-6 text-xl leading-snug break-words">
                    {localName(lang, view.title, view.title_hi)}
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                    {t("product.code")}: {view.item_code}
                  </DialogDescription>
                </DialogHeader>

                <p className="mt-3 text-2xl font-bold text-primary dark:text-[var(--brand-light)]">
                  {view.price ? (
                    <>
                      {view.price.formatted}
                      {detail?.uom ? (
                        <span className="ml-1 text-sm font-normal text-muted-foreground">
                          / {detail.uom}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <span className="text-base font-medium text-muted-foreground">
                      {t("product.priceonrequest")}
                    </span>
                  )}
                </p>

                {detail ? (
                  detail.description ? (
                    <div
                      className="prose prose-sm dark:prose-invert mt-4 line-clamp-[9] max-w-none min-w-0 text-muted-foreground [&_*]:!bg-transparent"
                      // trusted content: written by site managers in Desk
                      dangerouslySetInnerHTML={{ __html: detail.description }}
                    />
                  ) : null
                ) : (
                  <div className="mt-4 space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                )}

                <div className="mt-6 space-y-3 border-t pt-5">
                  {view.price ? (
                    <CartActions product={view} size="default" />
                  ) : (
                    <Button asChild className="w-full">
                      <Link href="/contact">
                        {t("product.enquire")}
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                  )}
                  <div className="flex gap-2">
                    <Button asChild variant="outline" className="flex-1">
                      <Link
                        href={`/product?name=${encodeURIComponent(view.name)}`}
                      >
                        <Expand className="size-4" />
                        {t("product.viewdetails")}
                      </Link>
                    </Button>
                    <ShareButton product={view} variant="outline" />
                    <Button
                      variant="ghost"
                      className="flex-1"
                      onClick={onClose}
                    >
                      {t("product.keepbrowsing")}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
