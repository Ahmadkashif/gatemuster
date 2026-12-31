import { VENUES } from "@/engine";
import { newEvent, sentEvent } from "./event";
import { pdf, type Person, upload } from "./helpers";

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/events/[id]": { make: async (p) => `/api/events/${(await newEvent(p, { name: "SECRET-A" })).id}`, change: { base: 1, ask: "undo" } },
  "/api/events/[id]/night": { make: async (p) => `/api/events/${(await sentEvent(p, { name: "SECRET-A" })).id}/night`, change: { kind: "note", text: "stolen" } },
  "/api/events/[id]/file": { make: async (p) => `/api/events/${(await newEvent(p, { name: "SECRET-A" })).id}/file?as=posts` },
  "/api/guards/[id]": { make: async (p) => `/api/guards/${(await p.ok("POST", "/api/guards", { guards: [{ name: "SECRET-A" }] })).guards[0].id}`, change: { name: "stolen" } },
  "/api/venues/[id]": { make: async (p) => `/api/venues/${(await p.ok("POST", "/api/venues", { venue: { ...VENUES.hall, name: "SECRET-A" } })).venue.id}` },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
