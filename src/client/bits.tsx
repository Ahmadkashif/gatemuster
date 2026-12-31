"use client";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Venue } from "@/engine/types";
import type { Doc, EventView } from "@/product/view";
import { slotText } from "@/product/view";
import { send } from "./send";

/** A choice of times in steps of 15 minutes. */
export function Time({ label, value, set, from = 0, to = 95 }: { label: string; value: number; set: (t: number) => void; from?: number; to?: number }) {
  const a = Math.min(from, value), z = Math.max(to, value);
  return <label className="field"><span>{label}</span><select value={value} onChange={(e) => set(Number(e.target.value))}>{Array.from({ length: z - a + 1 }, (_, k) => <option key={k} value={a + k}>{slotText(a + k)}</option>)}</select></label>;
}
/** A number that can be empty while someone types. The value changes when it is a number within the limits. */
export function Num({ label, value, set, min = 0, max = 1e6, step = 1, hint, unit }: { label: string; value: number; set: (n: number) => void; min?: number; max?: number; step?: number; hint?: string; unit?: string }) {
  const [text, setText] = useState(String(value)), last = useRef(value);
  useEffect(() => { if (last.current !== value) { last.current = value; setText(String(value)); } }, [value]);
  const ok = (t: string) => t.trim() !== "" && Number.isFinite(Number(t)) && Number(t) >= min && Number(t) <= max && (step !== 1 || Number.isInteger(Number(t)));
  return <label className="field"><span>{label}{unit && <small> ({unit})</small>}</span><input inputMode={step === 1 ? "numeric" : "decimal"} value={text} aria-invalid={!ok(text)} onChange={(e) => { setText(e.target.value); if (ok(e.target.value)) { last.current = Number(e.target.value); set(Number(e.target.value)); } }} onBlur={() => { if (!ok(text)) setText(String(value)); }} />{!ok(text) ? <small className="error">From {min.toLocaleString("en-US")} to {max.toLocaleString("en-US")}</small> : hint && <small>{hint}</small>}</label>;
}
/** Dollars on the screen, whole cents underneath. */
export const Dollars = ({ label, value, set, min = 0, max = 100_000 }: { label: string; value: number; set: (cents: number) => void; min?: number; max?: number }) => <Num label={label} unit="$" step={0.01} min={min} max={max} value={value / 100} set={(n) => set(Math.round(n * 100))} />;
export const Text = ({ label, value, set, max = 100, hint, ...rest }: { label: string; value: string; set: (t: string) => void; max?: number; hint?: string; type?: string; required?: boolean }) => <label className="field"><span>{label}</span><input type="text" maxLength={max} value={value} onChange={(e) => set(e.target.value)} {...rest} />{hint && <small>{hint}</small>}</label>;
export const Tick = ({ children, value, set }: { children: ReactNode; value: boolean; set: (b: boolean) => void }) => <label className="tick"><input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} /><span>{children}</span></label>;

export function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={box} className="sheet" aria-labelledby="sheet-title" onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === box.current) close(); }}>
      <div className="sheet-in"><div className="sheet-head"><h2 id="sheet-title" tabIndex={-1}>{title}</h2><button type="button" className="quiet" onClick={close}>Close</button></div>{children}</div>
    </dialog>
  );
}
export function Copy({ text, children = "Copy", label }: { text: string; children?: string; label?: string }) {
  const [say, setSay] = useState("");
  return <span className="copy"><button type="button" className="secondary small" aria-label={label} onClick={async () => { try { await navigator.clipboard.writeText(text); setSay("Copied"); } catch { setSay("Select the text and copy it"); } }}>{children}</button><span role="status">{say}</span></span>;
}

export type Change = { do: string; [k: string]: unknown };
/** One event on the screen, and the one way to change it. */
export function useEvent(first: EventView) {
  const [view, setView] = useState(first), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { setView((v) => (first.version > v.version || first.id !== v.id ? first : v)); }, [first]);
  const post = async (body: object): Promise<string | null> => {
    setBusy(true); setError("");
    try { setView((await send<{ view: EventView }>(`/api/events/${view.id}`, { base: view.version, ...body })).view); return null; }
    catch (e) {
      const x = e as Error & { code?: string };
      if (x.code === "changed") try { setView((await send<{ view: EventView }>(`/api/events/${view.id}`, {}, "GET")).view); } catch { /* the message below says enough */ }
      setError(x.message); return x.message;
    } finally { setBusy(false); }
  };
  return { view, error, busy, post, change: (c: Change) => post({ ask: "change", change: c }), say: setError };
}
export type Desk = ReturnType<typeof useEvent>;
export const pictureOf = (v: Venue) => (v.picture ? `/api/files/${v.picture}` : null);
export type { Doc };
