import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { product } from "@config";
import { env } from "@/server/env";
import "./style.css";

export const generateMetadata = (): Metadata => ({
  metadataBase: new URL(env.appUrl),
  title: { default: `${product.name}: guard posts, shifts and a bid from one drawing`, template: `%s | ${product.name}` },
  description: "For event security companies. Draw the site, set the crowd and the times, and get the guards at every post, the lines at the gates, the shifts, a bid and a roster.",
  openGraph: { siteName: product.name, type: "website", images: [{ url: "/share.png", width: 1200, height: 630, alt: "A school sports field from above, with guards in yellow vests at the gates and people coming in" }] },
  twitter: { card: "summary_large_image" },
  appleWebApp: { title: product.name },
  icons: { icon: "/icon.svg", apple: "/icon-192.png" },
});
/** The public address is known when the server runs, not when it is built. */
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#5B2A86", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="preload" href="/overpass.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head>
      <body>{children}</body>
    </html>
  );
}
