import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Vest } from "@/client/ground";
import { billingOn } from "@/server/plans";
export const metadata: Metadata = { title: "Pricing", description: "Two plans by the size of your crew, with public prices. No card to try it." };
export const dynamic = "force-dynamic";
export default function Page() {
  const on = billingOn();
  return (
    <div className="pricing">
      <header><h1>Priced by the size of your crew</h1><p>Each vest below is one guard on your list.</p>{!on && <p className="notice">Free while we&apos;re starting out. We&apos;ll ask before we charge.</p>}</header>
      <div className="plans">{product.plans.map((p) => { const cols = p.limits.guards > 60 ? 25 : 10, rows = Math.ceil(p.limits.guards / cols); return (
        <section key={p.id} aria-labelledby={p.id} data-plan={p.id}>
          <svg viewBox={`0 0 ${cols * 20} ${rows * 30}`} aria-hidden="true">{Array.from({ length: p.limits.guards }, (_, k) => <Vest key={k} x={10 + (k % cols) * 20} y={17 + Math.floor(k / cols) * 30} s={13} />)}</svg>
          <div><h2 id={p.id}>{p.name}</h2><p className="price"><strong>${p.monthly}</strong> a month</p>
          <ul><li>{p.limits.guards} guards on your list</li><li>{p.limits.events} coming events at a time</li><li>{p.limits.members} people who can plan and approve</li></ul></div>
        </section>); })}</div>
      <p className="center"><Link className="button big" href="/sign-up">{on ? `Try it free for ${product.trialDays} days` : "Plan your next event"}</Link></p>
      <dl className="asks">
        <div><dt>What is in each plan?</dt><dd>All of it: drawings, plans, bids, rosters, guard pages, the event day and downloads.</dd></div>
        <div><dt>Do guards need an account?</dt><dd>No. They open their own page from a link, and it costs nothing extra.</dd></div>
        <div><dt>Do past events count?</dt><dd>No. An event stops counting when it is over or when you lose the job. You can still read it.</dd></div>
        <div><dt>What if I stop?</dt><dd>You can still read and download everything. You can&apos;t make changes until you choose a plan.</dd></div>
      </dl>
    </div>
  );
}
