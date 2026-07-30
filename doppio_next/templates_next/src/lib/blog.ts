"use client";

import { useFrappeGetCall } from "frappe-react-sdk";

export interface BlogPostRow {
  name: string;
  title: string;
  blog_intro?: string;
  blogger: string;
  blogger_name?: string;
  blog_category: string;
  category_title?: string;
  published_on?: string;
  read_time?: number;
  featured?: 0 | 1;
  meta_image?: string;
}

export interface BlogCategory {
  name: string;
  title: string;
}

/** Published blog posts for the public blog page. */
export function useBlogPosts(category: string, start = 0, pageLength = 12) {
  const { data, isLoading } = useFrappeGetCall<{
    message: {
      total_count: number;
      posts: BlogPostRow[];
      categories: BlogCategory[];
    };
  }>(
    "gitabook_next.website_api.get_blog_posts",
    {
      category: category || undefined,
      start,
      page_length: pageLength,
    },
    `public-blog-${category}-${start}`,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    posts: data?.message?.posts ?? [],
    categories: data?.message?.categories ?? [],
    totalCount: data?.message?.total_count ?? 0,
    isLoading,
  };
}

export interface BlogPostDetail {
  name: string;
  title: string;
  blog_intro?: string;
  content: string;
  blogger?: {
    name: string;
    full_name?: string;
    avatar?: string;
    bio?: string;
  } | null;
  category: string;
  category_title?: string;
  published_on?: string;
  read_time?: number;
  meta_title?: string;
  meta_description?: string;
  meta_image?: string;
}

/** One published blog post (null while loading, failed on 404). */
export function useBlogPost(name: string | null) {
  const { data, isLoading, error } = useFrappeGetCall<{
    message: BlogPostDetail;
  }>(
    "gitabook_next.website_api.get_blog_post",
    { name: name ?? "" },
    name ? `public-blog-post-${name}` : null,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return {
    post: data?.message ?? null,
    isLoading,
    failed: !!error,
  };
}
