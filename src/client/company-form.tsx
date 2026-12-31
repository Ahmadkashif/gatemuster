"use client";
import { useState } from "react";
import type { Company } from "@/product/company";
import { Text } from "./bits";
import { FiguresFields, NO_RATES, RatesFields } from "./facts";
import { send } from "./send";

export function CompanyForm({ company, zones }: { company: Company; zones: string[] }) {
  const [c, set] = useState(company), [saved, setSaved] = useState(company), [say, setSay] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), dirty = JSON.stringify(c) !== JSON.stringify(saved);
  const put = (x: Partial<Company>) => { set({ ...c, ...x }); setSay(""); };
  return (
    <form className="stack company" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(""); try { await send("/api/company", { tz: c.tz, phone: c.phone, rates: c.rates, figures: c.figures }, "PUT"); setSaved(c); setSay("Saved."); } catch (x) { setError((x as Error).message); } setBusy(false); }}>
      <fieldset><legend>About you</legend><div className="grid"><Text label="Phone number on your proposals" type="tel" value={c.phone} max={40} set={(phone) => put({ phone })} /><label className="field"><span>Time zone</span><select value={c.tz} onChange={(e) => put({ tz: e.target.value })}>{zones.map((z) => <option key={z}>{z}</option>)}</select></label></div></fieldset>
      <fieldset><legend>Your usual rates</legend><p>Every new event starts with these. You can change them for one event on its bid.</p>{c.rates ? <RatesFields value={c.rates} set={(rates) => put({ rates })} extras={false} /> : <p><button type="button" className="secondary" onClick={() => put({ rates: NO_RATES })}>Set your rates</button></p>}</fieldset>
      <fieldset><legend>Your planning figures</legend><FiguresFields value={c.figures} set={(figures) => put({ figures })} /></fieldset>
      <div className="save"><button type="submit" disabled={busy || !dirty}>{dirty ? "Save" : "Saved"}</button><span role="status" className="good">{say}</span><p role="alert" className="error">{error}</p></div>
    </form>
  );
}
