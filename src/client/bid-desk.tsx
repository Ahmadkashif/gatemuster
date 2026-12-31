"use client";
import { useState } from "react";
import { bid, type Rates } from "@/engine";
import { type EventView, hours, money, planOf } from "@/product/view";
import { useEvent } from "./bits";
import { EventHead } from "./event-head";
import { NO_RATES, RatesFields } from "./facts";

export function BidDesk({ first }: { first: EventView }) {
  const desk = useEvent(first), { view: v } = desk, p = planOf(v.doc), saved = v.doc.rates, [r, setR] = useState<Rates>(saved ?? NO_RATES), b = bid(p, r), dirty = JSON.stringify(saved) !== JSON.stringify(r), file = (as: string) => `/api/events/${v.id}/file?as=${as}`;
  return (
    <>
      <EventHead desk={desk} />
      <div className="bid">
        <section className="quote" aria-labelledby="quote">
          <h2 id="quote">What the client pays</h2>
          <p className="quote-price">{money(b.price)}</p>
          <table><thead><tr><th scope="col"><span className="sr">Line</span></th><th scope="col">People</th><th scope="col">Hours</th><th scope="col">Rate</th><th scope="col">Amount</th></tr></thead><tbody>
            {b.lines.map((l) => <tr key={l.role}><th scope="row">{l.role === "lead" ? "Supervisors" : "Guards"}</th><td>{l.people}</td><td>{l.hours.toLocaleString("en-US")}</td><td>{money(l.rate)}</td><td>{money(l.cents)}</td></tr>)}
            {b.extras.map((x, i) => <tr key={i}><th scope="row">{x.name || "Other cost"}</th><td /><td /><td /><td>{money(x.cents)}</td></tr>)}
          </tbody></table>
          {saved && !dirty ? <p className="buttons"><a className="button" href={file("proposal")} target="_blank">Open the proposal<span className="sr"> (PDF, opens in a new tab)</span></a><a className="button secondary" href={file("posts")}>Posts as a spreadsheet</a></p> : <p>Save your rates, then the proposal is ready.</p>}
          <small>The proposal has every post with its hours and reason, the drawing and this price. {v.same ? `It says who approved plan ${v.approved!.number}.` : "It is marked as a draft until somebody approves the plan."}</small>
        </section>
        <section className="inside" aria-labelledby="inside">
          <h2 id="inside">Only for you</h2>
          <dl><div><dt>Your cost</dt><dd>{money(b.cost)}</dd></div><div><dt>Left over</dt><dd className={b.price < b.cost ? "error" : undefined}>{money(b.price - b.cost)}</dd></div><div><dt>Margin</dt><dd>{b.margin === null ? "None" : `${(b.margin * 100).toFixed(1)}%`}</dd></div></dl>
          <p>{p.shifts.length} shifts, {hours(p.paid)} paid hours with breaks. The client's papers never show this part.</p>
          {saved && !dirty && <a href={file("bid")}>Cost and price as a spreadsheet</a>}
        </section>
        <form className="stack rates" onSubmit={(e) => { e.preventDefault(); void desk.change({ do: "rates", rates: r }); }}>
          <h2>Your rates for this event</h2>
          {!saved && <p className="note">These are example rates. Put in your own.</p>}
          <RatesFields value={r} set={setR} />
          <button type="submit" disabled={desk.busy || !dirty}>{dirty ? "Save rates" : "Rates are saved"}</button>
        </form>
      </div>
    </>
  );
}
