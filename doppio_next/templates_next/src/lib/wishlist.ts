"use client";

import { useFrappeAuth, useFrappeGetCall, useFrappePostCall } from "frappe-react-sdk";

import type { ShopProduct } from "@/lib/shop";

/**
 * The logged-in visitor's wishlist. Add/remove delegate to webshop's
 * own core endpoints (Wishlist / Wishlist Item doctypes) — this hook
 * only adds the richer product list + a simple "is this wishlisted"
 * lookup on top, gated by Webshop Settings' enable_wishlist upstream.
 */
export function useWishlist() {
  const { currentUser } = useFrappeAuth();
  const { data, mutate, isLoading } = useFrappeGetCall<{
    message: { items: ShopProduct[] };
  }>(
    "gitabook_next.website_api.get_my_wishlist",
    undefined,
    currentUser ? "my-wishlist" : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  const { call: addCall } = useFrappePostCall(
    "webshop.webshop.doctype.wishlist.wishlist.add_to_wishlist"
  );
  const { call: removeCall } = useFrappePostCall(
    "webshop.webshop.doctype.wishlist.wishlist.remove_from_wishlist"
  );

  const items = data?.message?.items ?? [];
  const codes = new Set(items.map((i) => i.item_code));

  async function toggle(itemCode: string) {
    if (codes.has(itemCode)) {
      await removeCall({ item_code: itemCode });
    } else {
      await addCall({ item_code: itemCode });
    }
    mutate();
  }

  return {
    items,
    codes,
    isLoading,
    toggle,
    mutate,
    loggedIn: !!currentUser,
  };
}
