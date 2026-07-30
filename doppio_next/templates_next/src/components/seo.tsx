"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { useBlogPost } from "@/lib/blog";
import { usePublishedNewsletter } from "@/lib/newsletters";
import { useBrandedPage } from "@/lib/pages";
import { useShopProduct } from "@/lib/shop";
import { useWebsiteSettings } from "@/lib/website-settings";

/**
 * Central runtime SEO manager, mounted once in AppProviders.
 *
 * The site is a static export, so build-time metadata is the same for
 * every page; this component refines it per route on the client —
 * titles, meta description, canonical + hreflang, OpenGraph/Twitter
 * tags, robots noindex for private pages, and JSON-LD (BookStore on
 * the home page, Product/Book on product pages). Google renders JS,
 * so these are picked up when the pages are crawled.
 */

type Lang = "en" | "hi";

interface PageSeo {
  title: { en: string; hi: string };
  description?: { en: string; hi: string };
  noindex?: boolean;
}

/** Route (lang stripped) -> SEO text. Keep titles under ~60 chars. */
const PAGES: Record<string, PageSeo> = {
  "/": {
    title: {
      en: "Hindu Religious Books Online — Gita Press Editions",
      hi: "धार्मिक ग्रंथ ऑनलाइन — गीता प्रेस संस्करण",
    },
    description: {
      en: "Authentic Gita Press editions of Bhagavad Gita, Ramayan, Puranas and karmkand granths, delivered across India.",
      hi: "श्रीमद्भगवद्गीता, रामायण, पुराण एवं कर्मकांड ग्रंथों के प्रामाणिक गीता प्रेस संस्करण — पूरे भारत में डिलीवरी।",
    },
  },
  "/shop": {
    title: { en: "Shop All Books", hi: "सभी पुस्तकें देखें" },
    description: {
      en: "Browse our full catalog of Hindu religious books — Gita, Ramayan, Puranas, stotras and more.",
      hi: "गीता, रामायण, पुराण, स्तोत्र और अन्य धार्मिक पुस्तकों का पूरा संग्रह देखें।",
    },
  },
  "/about": {
    title: { en: "About Us", hi: "हमारे बारे में" },
    description: {
      en: "Who we are and why we deliver authentic religious books across India.",
      hi: "हम कौन हैं और प्रामाणिक धार्मिक पुस्तकें आप तक क्यों पहुँचाते हैं।",
    },
  },
  "/contact": {
    title: { en: "Contact Us", hi: "संपर्क करें" },
    description: {
      en: "Order enquiries, bulk orders and support — get in touch with Gita Book Shop.",
      hi: "ऑर्डर पूछताछ, थोक ऑर्डर और सहायता — गीता बुक शॉप से संपर्क करें।",
    },
  },
  "/blog": {
    title: { en: "Blog", hi: "ब्लॉग" },
    description: {
      en: "Articles, guides and updates from Gita Book Shop.",
      hi: "गीता बुक शॉप के लेख, मार्गदर्शन और अपडेट।",
    },
  },
  "/newsletters": {
    title: { en: "Newsletter Archive", hi: "न्यूज़लेटर संग्रह" },
    description: {
      en: "Updates, new granths and festival offers from Gita Book Shop.",
      hi: "गीता बुक शॉप के अपडेट, नए ग्रंथ और त्योहार ऑफ़र।",
    },
  },
  "/product": {
    // overridden with the real book name once product data loads
    title: { en: "Book Details", hi: "पुस्तक विवरण" },
  },
  "/cart": {
    title: { en: "Your Cart", hi: "आपकी टोकरी" },
    noindex: true,
  },
  "/checkout": {
    title: { en: "Checkout", hi: "चेकआउट" },
    noindex: true,
  },
  "/login": {
    title: { en: "Login", hi: "लॉगिन" },
    noindex: true,
  },
  "/update-password": {
    title: { en: "Update Password", hi: "पासवर्ड बदलें" },
    noindex: true,
  },
  "/unsubscribe": {
    title: { en: "Unsubscribe", hi: "सदस्यता समाप्त करें" },
    noindex: true,
  },
  "/search": {
    title: { en: "Search", hi: "खोजें" },
    noindex: true,
  },
  "/my-account": {
    title: { en: "My Account", hi: "मेरा खाता" },
    noindex: true,
  },
  "/order": {
    title: { en: "Order Details", hi: "ऑर्डर विवरण" },
    noindex: true,
  },
};

function upsertMeta(attr: "name" | "property", key: string, content: string | null) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel: string, href: string | null, hreflang?: string) {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    if (hreflang) el.setAttribute("hreflang", hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function setJsonLd(id: string, data: object | null) {
  let el = document.getElementById(id);
  if (!data) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("script");
    el.id = id;
    (el as HTMLScriptElement).type = "application/ld+json";
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export function RouteSeo() {
  const rawPathname = usePathname() ?? "/";
  const params = useSearchParams();
  const ws = useWebsiteSettings();

  const langMatch = rawPathname.match(/^\/(en|hi)(?=\/|$)/);
  const lang: Lang = (langMatch?.[1] as Lang) || "en";
  const route = rawPathname.replace(/^\/(en|hi)(?=\/|$)/, "") || "/";
  const productName = route === "/product" ? params.get("name") : null;
  const product = useShopProduct(productName);
  const newsletterName = route === "/newsletter" ? params.get("name") : null;
  const { newsletter } = usePublishedNewsletter(newsletterName);
  const blogPostName = route === "/blog/post" ? params.get("name") : null;
  const { post: blogPost } = useBlogPost(blogPostName);
  const brandedPageName = route === "/pages" ? params.get("name") : null;
  const { page: brandedPage } = useBrandedPage(brandedPageName);

  useEffect(() => {
    // the exported <html lang> is always "en" — correct it per URL
    document.documentElement.lang = lang;

    const siteName = ws?.seo_title || ws?.app_name || "Gita Book Shop";
    const origin =
      ws?.site_url?.replace(/\/$/, "") || window.location.origin;
    const page = PAGES[route];

    // ---- title + description -------------------------------------
    let title = page ? `${page.title[lang]} | ${siteName}` : siteName;
    let description =
      page?.description?.[lang] || ws?.seo_description || "";
    let image = ws?.seo_og_image || ws?.app_logo || "";

    if (route === "/product" && product) {
      const bookTitle =
        lang === "hi" ? product.title_hi || product.title : product.title;
      title = `${bookTitle} | ${siteName}`;
      const plain = (product.description || "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (plain) description = plain.slice(0, 158);
      if (product.image) image = product.image;
    }
    if (route === "/blog/post" && blogPost) {
      title = `${blogPost.meta_title || blogPost.title} | ${siteName}`;
      description =
        blogPost.meta_description ||
        blogPost.blog_intro ||
        description;
      if (blogPost.meta_image) image = blogPost.meta_image;
    }
    if (route === "/newsletter" && newsletter) {
      title = `${newsletter.subject} | ${siteName}`;
      const plain = (newsletter.message || "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (plain) description = plain.slice(0, 158);
    }
    if (route === "/pages" && brandedPage) {
      title = `${brandedPage.meta_title || brandedPage.title} | ${siteName}`;
      const plain = (brandedPage.content || "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      description = brandedPage.meta_description || plain.slice(0, 158);
      if (brandedPage.meta_image) image = brandedPage.meta_image;
    }
    if (route === "/") {
      title = `${siteName} — ${PAGES["/"].title[lang]}`;
    }

    document.title = title;
    upsertMeta("name", "description", description || null);
    if (ws?.seo_keywords) upsertMeta("name", "keywords", ws.seo_keywords);

    // ---- robots ----------------------------------------------------
    const noindex = page?.noindex || route.startsWith("/admin");
    upsertMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow");

    // ---- canonical + hreflang (query kept for product pages) ------
    const namedParam =
      route === "/product"
        ? productName
        : route === "/newsletter"
          ? newsletterName
          : route === "/blog/post"
            ? blogPostName
            : route === "/pages"
              ? brandedPageName
              : null;
    const query = namedParam ? `?name=${encodeURIComponent(namedParam)}` : "";
    const pathFor = (l: Lang) =>
      `${origin}/gbs/${l}${route === "/" ? "" : route}${query}`;
    upsertLink("canonical", pathFor(lang));
    upsertLink("alternate", pathFor("en"), "en");
    upsertLink("alternate", pathFor("hi"), "hi");
    upsertLink("alternate", pathFor("en"), "x-default");

    // ---- OpenGraph / Twitter ---------------------------------------
    const absImage = image
      ? image.startsWith("http")
        ? image
        : origin + image
      : null;
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description || null);
    upsertMeta("property", "og:url", pathFor(lang));
    upsertMeta("property", "og:site_name", siteName);
    upsertMeta(
      "property",
      "og:type",
      route === "/product"
        ? "product"
        : route === "/blog/post"
          ? "article"
          : "website"
    );
    upsertMeta("property", "og:locale", lang === "hi" ? "hi_IN" : "en_IN");
    upsertMeta("property", "og:image", absImage);
    upsertMeta("name", "twitter:card", absImage ? "summary_large_image" : "summary");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description || null);
    upsertMeta("name", "twitter:image", absImage);

    // ---- structured data -------------------------------------------
    if (route === "/") {
      setJsonLd("seo-jsonld-site", {
        "@context": "https://schema.org",
        "@type": "BookStore",
        name: siteName,
        url: `${origin}/gbs/${lang}`,
        image: absImage || undefined,
        description: description || undefined,
      });
    } else {
      setJsonLd("seo-jsonld-site", null);
    }

    if (route === "/product" && product) {
      setJsonLd("seo-jsonld-product", {
        "@context": "https://schema.org",
        "@type": "Product",
        name: lang === "hi" ? product.title_hi || product.title : product.title,
        image: absImage || undefined,
        description: description || undefined,
        category: product.item_group,
        offers: product.price
          ? {
              "@type": "Offer",
              price: product.price.rate,
              priceCurrency: product.price.currency || "INR",
              availability: "https://schema.org/InStock",
              url: pathFor(lang),
            }
          : undefined,
      });
    } else {
      setJsonLd("seo-jsonld-product", null);
    }
  }, [
    route,
    lang,
    productName,
    product,
    newsletterName,
    newsletter,
    blogPostName,
    blogPost,
    brandedPageName,
    brandedPage,
    ws,
  ]);

  return null;
}
