import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import PortalMobileNav from "../lib/PortalMobileNav";
import SiteDecor from "../lib/SiteDecor";
import FeedbackHost from "../lib/feedback";
import NavProgress from "../lib/NavProgress";
import PwaSetup from "../lib/PwaSetup";
import { siteUrl, SITE_NAME, SITE_DESCRIPTION } from "../lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "DAG Esports | De Ant Gaming",
    template: "%s | DAG Esports",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["DAG Esports", "De Ant Gaming", "MLBB", "Mobile Legends", "esports Malaysia", "DAG Ladies", "DAG Montrix"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_MY",
    url: "/",
    title: "DAG Esports | De Ant Gaming",
    description: SITE_DESCRIPTION,
    images: [{ url: "/dag-logo.jpg", alt: "DAG Esports logo" }],
  },
  twitter: {
    card: "summary",
    title: "DAG Esports | De Ant Gaming",
    description: SITE_DESCRIPTION,
    images: ["/dag-logo.jpg"],
  },
  icons: { icon: "/favicon.ico", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "DAG Esports", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#090808",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      /* Smooth scrolling for in-page links; Next.js turns it off during page changes. */
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col pb-20 md:pb-0">
        <NavProgress />
        <PwaSetup />
        {children}
        <SiteDecor />
        <FeedbackHost />
        <PortalMobileNav />
      </body>
    </html>
  );
}
