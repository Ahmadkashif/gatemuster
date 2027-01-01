import Link from "next/link";
import type { ReactNode } from "react";
import { product } from "@config";
import { Do } from "@/client/account-forms";
import { Menu } from "@/client/menu";
import { pageWorkspace } from "@/server/page";
import { standing } from "@/server/plans";
import { dayOf } from "@/server/zone";
import "./app.css";

/** The name under the icon on a home screen. Only here: in the root layout it would also be in the source of a private link. */
export const metadata = { appleWebApp: { title: product.name } };

export default async function AppLayout({ children }: { children: ReactNode }) {
  const ws = await pageWorkspace();
  const { state, trialEndsAt, billing } = standing(ws.id);
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="app-head">
        <Link href="/app" className="app-home"><img src="/symbol-white.svg" alt="" width="37" height="32" /><span>{ws.name}</span></Link>
        <Menu><nav aria-label="Main">
          <Link href="/app">Events</Link><Link href="/app/guards">Guards</Link><Link href="/app/venues">Venues</Link><Link href="/app/company">Rates and figures</Link><Link href="/app/history">History</Link><Link href="/app/settings">Workspace</Link>{!ws.sample && <Link href="/app/account">Account</Link>}<Link href="/help">Help</Link>
        </nav>{!ws.sample && <Do path="/api/auth/sign-out" then="/">Sign out</Do>}</Menu>
      </header>
      {state === "sample" && <p role="note" className="band">This is a made-up company. Nothing is sent, and it is deleted after a day. <Link href="/sign-up">Use your own</Link></p>}
      {state === "trial" && billing && <p role="note" className="band">Free trial until {dayOf(ws, trialEndsAt)}. <Link href="/app/settings#plan">See plans</Link></p>}
      {state === "ended" && <p role="note" className="band">Your free trial has ended. You can read and export everything. <Link href="/app/settings#plan">Choose a plan to make changes</Link></p>}
      <main id="main" className="app">{children}</main>
    </>
  );
}
