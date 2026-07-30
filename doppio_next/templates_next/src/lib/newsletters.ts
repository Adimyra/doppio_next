"use client";

import { useFrappeGetCall } from "frappe-react-sdk";

export interface PublishedNewsletter {
  name: string;
  subject: string;
  date: string;
}

export interface PublishedNewsletterDetail extends PublishedNewsletter {
  message: string;
}

/** Published newsletters for the public archive page. */
export function usePublishedNewsletters() {
  const { data, isLoading, error } = useFrappeGetCall<{
    message: PublishedNewsletter[];
  }>(
    "gitabook_next.website_api.get_newsletters",
    undefined,
    "public-newsletters",
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    newsletters: data?.message ?? [],
    isLoading,
    failed: !!error,
  };
}

/** One published newsletter (null while loading, failed on 404). */
export function usePublishedNewsletter(name: string | null) {
  const { data, isLoading, error } = useFrappeGetCall<{
    message: PublishedNewsletterDetail;
  }>(
    "gitabook_next.website_api.get_newsletter",
    { name: name ?? "" },
    name ? `public-newsletter-${name}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    newsletter: data?.message ?? null,
    isLoading,
    failed: !!error,
  };
}
