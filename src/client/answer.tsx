"use client";
import { useState } from "react";
import { send } from "./send";
/** A guard says yes or no to one event. They can change their mind. */
export function Answer({ token, event, first }: { token: string; event: string; first: boolean | null }) {
  const [ok, setOk] = useState(first), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const say = async (x: boolean) => { setBusy(true); setError(""); try { await send(`/api/shared/${token}`, { event, ok: x }); setOk(x); } catch (e) { setError((e as Error).message); } setBusy(false); };
  return <div className="answer"><p role="status">{ok === null ? "Can you work this shift?" : ok ? "You said you will be there." : "You said you can't come. Your manager sees this."}</p><div className="buttons">{ok !== true && <button type="button" disabled={busy} onClick={() => say(true)}>I'll be there</button>}{ok !== false && <button type="button" className="secondary" disabled={busy} onClick={() => say(false)}>I can't come</button>}</div><p role="alert" className="error">{error}</p></div>;
}
