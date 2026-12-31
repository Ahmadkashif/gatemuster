"use client";
import { useState } from "react";
import { send } from "./send";
/** Opens a company full of made-up data. Nothing is asked first. */
export function OpenSample({ children = "Open the sample company", className = "button secondary big" }: { children?: string; className?: string }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  return <span className="sample"><button type="button" className={className} disabled={busy} onClick={async () => { setBusy(true); setError(""); try { await send("/api/sample"); window.location.assign("/app"); } catch (e) { setError((e as Error).message); setBusy(false); } }}>{children}</button><span role="alert" className="error">{error}</span></span>;
}
