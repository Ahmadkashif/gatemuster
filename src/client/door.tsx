import Link from "next/link";
import type { ReactNode } from "react";
import { START, VENUES } from "@/engine";
import { planOf, sceneOf } from "@/product/view";
import { FIGURES } from "@/engine";
import { Ground } from "./ground";

const facts = { ...START, crowd: 2400 }, venue = VENUES.field;
/** The frame of the pages before the app: sign in, sign up, reset, join. */
export function Door({ title, children, foot }: { title: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="door">
      <main>
        <Link href="/" className="logo"><img src="/logo.svg" alt="Gatemuster, home" width="190" height="37" /></Link>
        <h1>{title}</h1>
        {children}
        {foot && <div className="door-foot">{foot}</div>}
      </main>
      <aside aria-hidden="true"><Ground venue={venue} label="" scene={sceneOf(planOf({ venue, facts, figures: FIGURES, edits: [] }), 74, facts)} /></aside>
    </div>
  );
}
