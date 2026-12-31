// Checks what the browser sends. Screens import from ./view.ts, so that this checking code is not downloaded.
import { z } from "zod";
import type { Edit, Event, Figures, Rates, Venue } from "../engine/index.ts";

const text = (max: number) => z.string().trim().max(max);
const num = (min: number, max: number) => z.number().min(min).max(max);
const int = (min: number, max: number) => z.number().int().min(min).max(max);
const id = z.string().regex(/^[\w:-]{1,80}$/);
export const DateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date").refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d), "That date does not exist");
export const Zone = z.string().max(60).refine((t) => { try { new Intl.DateTimeFormat("en-US", { timeZone: t }); return true; } catch { return false; } }, "We don't know that time zone");

const AreaShape = z.object({ id, name: text(40).min(1, "Give each area a name"), kind: z.enum(["floor", "seats", "stage", "bar", "backstage", "parking", "command"]), x: num(0, 5000), y: num(0, 5000), w: num(4, 5000), h: num(4, 5000) });
const DoorShape = z.object({ id, name: text(40).min(1, "Give each gate a name"), kind: z.enum(["gate", "exit"]), x: num(0, 5000), y: num(0, 5000), lanes: int(0, 40), share: num(0, 1000) });
export const VenueShape = z.object({
  name: text(80).min(1, "Give the venue a name"), w: num(40, 5000), h: num(40, 5000), indoor: z.boolean(), levels: int(1, 20),
  areas: z.array(AreaShape).max(40, "A venue can have up to 40 areas"), doors: z.array(DoorShape).max(24, "A venue can have up to 24 gates and exits"), picture: z.uuid().nullable().optional(),
}).refine((v) => v.doors.some((d) => d.kind === "gate" && d.lanes > 0 && d.share > 0), "The venue needs a gate with at least one line, and some of the crowd must come that way.")
  .refine((v) => v.areas.some((a) => a.kind === "floor" || a.kind === "seats"), "Add an area for the crowd: standing room or seats.")
  .refine((v) => new Set([...v.areas, ...v.doors].map((x) => x.id)).size === v.areas.length + v.doors.length, "Two things in the drawing have the same mark. Remove one.") satisfies z.ZodType<Venue>;
export const FactsShape = z.object({
  crowd: int(20, 50000), doors: int(0, 95), start: int(0, 127), end: int(1, 128), shape: z.enum(["start", "early", "day", "waiting"]), alcohol: z.boolean(), barEnd: int(0, 128),
  search: z.enum(["ticket", "look", "wand", "arch"]), maxWait: int(2, 60), place: z.enum(["NY", "GJ", "COS", "FRED", "LB"]).nullable(), worship: z.boolean(),
}).refine((e) => e.start >= e.doors, "The event can't start before the doors open.").refine((e) => e.end > e.start && e.end - e.doors >= 4, "The event must end at least an hour after the doors open.")
  .refine((e) => e.end - e.doors <= 72, "An event can last up to 18 hours. Make one event for each day.").refine((e) => !e.alcohol || (e.barEnd > e.doors && e.barEnd <= e.end), "The last drink must be between the doors and the end.") satisfies z.ZodType<Event>;
const bySearch = (min: number, max: number) => z.object({ ticket: num(min, max), look: num(min, max), wand: num(min, max), arch: num(min, max) });
export const FiguresShape = z.object({
  seconds: bySearch(2, 300), perLane: bySearch(1, 6), roam: int(20, 2000), roamAlcohol: int(20, 2000), exit: int(0, 10), exitEnd: int(0, 20), bar: int(0, 10), stage: int(4, 200), backstage: int(0, 10), parking: int(0, 20),
  perSupervisor: int(3, 50), before: int(0, 16), after: int(0, 16), shortest: int(4, 48), longest: int(16, 64), breakAfter: int(16, 64), breakSlots: int(1, 4),
}).refine((f) => f.longest >= f.shortest + 4, "The longest shift must be at least an hour longer than the shortest one.") satisfies z.ZodType<Figures>;
const cents = int(0, 100_000_00), byRole = z.object({ guard: int(100, 100_000), lead: int(100, 100_000) }, "Enter an amount");
export const RatesShape = z.object({ pay: byRole, bill: byRole, onTop: num(0, 100), extras: z.array(z.object({ name: text(60).min(1, "Name each extra cost"), cents })).max(20) }) satisfies z.ZodType<Rates>;
const EditShape = z.union([
  z.object({ post: id, from: int(-16, 144), to: int(-16, 144), count: int(0, 60), by: text(100).optional() }),
  z.object({ own: id, name: text(40).min(1, "Give the post a name"), at: id.nullable(), role: z.enum(["guard", "lead"]), from: int(-16, 144), to: int(-16, 144), count: int(1, 60) }),
]).refine((e) => e.to > e.from, "The end must be after the start") satisfies z.ZodType<Edit>;

export const GuardShape = z.object({
  name: text(80).min(1, "Give this person a name"), phone: text(40).regex(/^$|^\+?[\d\s().-]{7,}$/, "That phone number does not look right").default(""),
  email: z.union([z.literal(""), z.email("That email address does not look right").max(200)]).default(""), lead: z.boolean().default(false), trained: z.boolean().default(false), licenseEnds: DateText.nullable().default(null),
});
export const CompanyShape = z.object({ tz: Zone, phone: text(40), rates: RatesShape.nullable(), figures: FiguresShape });
export const NewEvent = z.object({
  name: text(100).min(1, "Give the event a name"), date: DateText, client: text(100).default(""), site: text(160).default(""), tz: Zone.optional(), facts: FactsShape,
  from: z.union([z.object({ shape: z.enum(["street", "field", "hall"]) }), z.object({ venue: z.uuid() })]),
});
export const Change = z.discriminatedUnion("do", [
  z.object({ do: z.literal("info"), name: text(100).min(1, "Give the event a name"), date: DateText, client: text(100), site: text(160), status: z.enum(["bid", "won", "lost"]) }),
  z.object({ do: z.literal("facts"), facts: FactsShape }),
  z.object({ do: z.literal("venue"), venue: VenueShape }),
  z.object({ do: z.literal("figures"), figures: FiguresShape }),
  z.object({ do: z.literal("rates"), rates: RatesShape }),
  z.object({ do: z.literal("edit"), edit: EditShape }),
  z.object({ do: z.literal("unedit"), post: id }),
  z.object({ do: z.literal("order"), post: id, text: text(600) }),
  z.object({ do: z.literal("assign"), shift: id, guard: z.uuid().nullable() }),
  z.object({ do: z.literal("fill") }),
  z.object({ do: z.literal("clear") }),
]);
export type Change = z.infer<typeof Change>;
export const NightShape = z.discriminatedUnion("kind", [
  z.object({ kind: z.enum(["in", "out", "absent"]), shift: id, text: text(300).default("") }),
  z.object({ kind: z.literal("move"), shift: id, post: id, text: text(300).default("") }),
  z.object({ kind: z.literal("note"), text: text(1000).min(1, "Write what happened") }),
  z.object({ kind: z.literal("strike"), line: z.uuid() }),
]);
export * from "./view.ts";
