import { SLOT } from "./types.ts";
/** "6:15 PM" for a slot. */
export const clock = (slot: number) => { const m = ((slot * SLOT) % 1440 + 1440) % 1440, h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
