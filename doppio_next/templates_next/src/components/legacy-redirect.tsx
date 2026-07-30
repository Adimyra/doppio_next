"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";

/** Old pre-language URLs (/gbs/shop, /gbs/cart, ...) — forward to the
 *  visitor's language, keeping the query string intact. */
export function LegacyRedirect({ to }: { to: string }) {
  const router = useRouter();

  useEffect(() => {
    const lang = localStorage.getItem("gbs-lang") === "hi" ? "hi" : "en";
    router.replace(`/${lang}${to}${window.location.search}`);
  }, [router, to]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Skeleton className="h-8 w-48" />
    </div>
  );
}
