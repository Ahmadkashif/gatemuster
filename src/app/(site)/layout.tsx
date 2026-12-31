import Link from "next/link";
import type { ReactNode } from "react";
import { Menu } from "@/client/menu";
import "./site.css";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <a href="#main" className="skip">Skip to content</a>
      <header className="site-head">
        <Link href="/" className="logo"><img src="/logo.svg" alt="Gatemuster, home" width="180" height="35" /></Link>
        <Menu><nav aria-label="Main"><Link href="/how-it-works">How it works</Link><Link href="/method">The numbers</Link><Link href="/pricing">Pricing</Link><Link href="/help">Help</Link><Link href="/sign-in">Sign in</Link></nav></Menu>
      </header>
      <main id="main">{children}</main>
      <footer className="site-foot">
        <img src="/logo-white.svg" alt="Gatemuster" width="180" height="35" />
        <p>Gatemuster counts and suggests. A named person at your company decides.</p>
        <nav aria-label="More"><Link href="/method">Rules and figures</Link><Link href="/contact">Contact</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav>
      </footer>
    </div>
  );
}
