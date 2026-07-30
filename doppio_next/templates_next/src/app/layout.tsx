import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/app-providers";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Build-time defaults baked into every exported page — RouteSeo then
 *  refines title/description/OG per page at runtime (Google renders JS,
 *  and the runtime values come from AdiWebstore Settings → SEO). */
export const metadata: Metadata = {
  metadataBase: new URL("https://gitabookshop.com"),
  title: {
    default: "Gita Book Shop — Hindu Religious Books Online | धार्मिक ग्रंथ",
    template: "%s | Gita Book Shop",
  },
  description:
    "Authentic Gita Press editions of Bhagavad Gita, Ramayan, Puranas and " +
    "karmkand granths, delivered across India. गीता, रामायण, पुराण एवं " +
    "धार्मिक ग्रंथ — आपके द्वार तक।",
  keywords: [
    "Gita Press books",
    "Bhagavad Gita hindi",
    "Ramcharitmanas",
    "Puran books online",
    "Hindu religious books India",
  ],
  openGraph: {
    type: "website",
    siteName: "Gita Book Shop",
    locale: "en_IN",
    alternateLocale: "hi_IN",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased">
        <AppProviders>{children}</AppProviders>
        <Toaster richColors />
      </body>
    </html>
  );
}
