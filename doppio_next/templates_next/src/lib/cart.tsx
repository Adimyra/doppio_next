"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  useFrappeAuth,
  useFrappeGetCall,
  useFrappePostCall,
} from "frappe-react-sdk";

import type { ShopProduct } from "@/lib/shop";

/* ------------------------------------------------------------------ */
/* Client-side cart, persisted in localStorage. Prices shown here are  */
/* informational — place_order re-prices everything on the server.     */
/* ------------------------------------------------------------------ */

export interface CartLine {
  item_code: string;
  /** Website Item name, for the detail dialog */
  name: string;
  title: string;
  image?: string;
  rate: number;
  qty: number;
}

export interface CartCoupon {
  code: string;
  discount_percentage?: number | null;
  discount_amount?: number | null;
}

interface CartApi {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (product: ShopProduct, qty?: number) => void;
  setQty: (item_code: string, qty: number) => void;
  remove: (item_code: string) => void;
  clear: () => void;
  qtyOf: (item_code: string) => number;
  /** Webshop Settings -> Show Apply Coupon Code in Website */
  coupon: CartCoupon | null;
  setCoupon: (coupon: CartCoupon | null) => void;
  discountAmount: number;
  total: number;
}

const STORAGE_KEY = "gbs-cart-v1";
const COUPON_KEY = "gbs-cart-coupon-v1";
const MAX_QTY = 99;

const CartContext = createContext<CartApi | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [coupon, setCouponState] = useState<CartCoupon | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setLines(JSON.parse(raw));
      const rawCoupon = localStorage.getItem(COUPON_KEY);
      if (rawCoupon) setCouponState(JSON.parse(rawCoupon));
    } catch {
      /* corrupted cart — start fresh */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, ready]);

  useEffect(() => {
    if (!ready) return;
    if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
    else localStorage.removeItem(COUPON_KEY);
  }, [coupon, ready]);

  const setCoupon = useCallback((c: CartCoupon | null) => setCouponState(c), []);

  /* ---- server mirror (Customer → My Cart tab) for logged-in users -- */
  const { currentUser } = useFrappeAuth();
  const { call: syncCart } = useFrappePostCall(
    "gitabook_next.website_api.sync_cart"
  );
  const restoredFor = useRef<string | null>(null);

  // restore the saved cart once per login when the local cart is empty
  const { data: savedCart } = useFrappeGetCall<{ message: CartLine[] }>(
    "gitabook_next.website_api.get_saved_cart",
    undefined,
    currentUser && ready ? `saved-cart-${currentUser}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  useEffect(() => {
    if (!currentUser || !ready || restoredFor.current === currentUser) return;
    if (!savedCart?.message) return;
    restoredFor.current = currentUser;
    setLines((prev) => (prev.length ? prev : savedCart.message));
  }, [currentUser, ready, savedCart]);

  // debounce-sync every cart change up to the Customer doc
  useEffect(() => {
    if (!currentUser || !ready) return;
    const t = setTimeout(() => {
      void syncCart({
        items: lines.map((l) => ({ item_code: l.item_code, qty: l.qty })),
      }).catch(() => {
        /* sync is best-effort — never disturb the shopper */
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [lines, currentUser, ready, syncCart]);

  const add = useCallback((product: ShopProduct, qty = 1) => {
    if (!product.price) return;
    setLines((prev) => {
      const existing = prev.find((l) => l.item_code === product.item_code);
      if (existing) {
        return prev.map((l) =>
          l.item_code === product.item_code
            ? { ...l, qty: Math.min(l.qty + qty, MAX_QTY) }
            : l
        );
      }
      return [
        ...prev,
        {
          item_code: product.item_code,
          name: product.name,
          title: product.title,
          image: product.image,
          rate: product.price!.rate,
          qty: Math.min(qty, MAX_QTY),
        },
      ];
    });
  }, []);

  const setQty = useCallback((item_code: string, qty: number) => {
    setLines((prev) =>
      qty < 1
        ? prev.filter((l) => l.item_code !== item_code)
        : prev.map((l) =>
            l.item_code === item_code
              ? { ...l, qty: Math.min(qty, MAX_QTY) }
              : l
          )
    );
  }, []);

  const remove = useCallback(
    (item_code: string) =>
      setLines((prev) => prev.filter((l) => l.item_code !== item_code)),
    []
  );

  const clear = useCallback(() => {
    setLines([]);
    setCouponState(null);
  }, []);

  const value = useMemo<CartApi>(() => {
    const subtotal = lines.reduce((n, l) => n + l.rate * l.qty, 0);
    const discountAmount = coupon
      ? Math.min(
          coupon.discount_amount ||
            (subtotal * (coupon.discount_percentage || 0)) / 100,
          subtotal
        )
      : 0;
    return {
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal,
      add,
      setQty,
      remove,
      clear,
      qtyOf: (item_code) =>
        lines.find((l) => l.item_code === item_code)?.qty ?? 0,
      coupon,
      setCoupon,
      discountAmount,
      total: subtotal - discountAmount,
    };
  }, [lines, add, setQty, remove, clear, coupon, setCoupon]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartApi {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

/** ₹ formatting for client-computed amounts (line totals, subtotal). */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(amount);
}
