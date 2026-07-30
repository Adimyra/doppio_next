"use client";

import { useFrappeGetCall } from "frappe-react-sdk";

export interface BrandedPageDetail {
  name: string;
  title: string;
  content: string;
  meta_title?: string;
  meta_description?: string;
  meta_image?: string;
}

/** One Web Page marked "GBS Branded Page" (null while loading, failed
 *  on 404 — including pages that exist but aren't branded/published). */
export function useBrandedPage(name: string | null) {
  const { data, isLoading, error } = useFrappeGetCall<{
    message: BrandedPageDetail;
  }>(
    "gitabook_next.website_api.get_branded_web_page",
    { name: name ?? "" },
    name ? `public-branded-page-${name}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    page: data?.message ?? null,
    isLoading,
    failed: !!error,
  };
}
