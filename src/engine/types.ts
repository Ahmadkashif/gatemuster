/** Time is counted in slots of 15 minutes from midnight of the event's day. After midnight it goes on: slot 100 is 1:00 AM. */
export const SLOT = 15;
export type AreaKind = "floor" | "seats" | "stage" | "bar" | "backstage" | "parking" | "command";
export type Area = { id: string; name: string; kind: AreaKind; x: number; y: number; w: number; h: number };
/** `lanes`: how many lines can be opened there. `share`: how much of the crowd comes this way. */
export type Door = { id: string; name: string; kind: "gate" | "exit"; x: number; y: number; lanes: number; share: number };
export type Venue = { name: string; w: number; h: number; indoor: boolean; levels: number; areas: Area[]; doors: Door[]; /** A file with a picture of the site, shown under the drawing. */ picture?: string | null };
export type Shape = "start" | "early" | "day" | "waiting";
export type Search = "ticket" | "look" | "wand" | "arch";
export type PlaceId = "NY" | "GJ" | "COS" | "FRED" | "LB";
export type Event = {
  crowd: number; doors: number; start: number; end: number; shape: Shape; alcohol: boolean; barEnd: number; search: Search;
  /** The longest wait at a gate, in minutes, that the planner accepts. */
  maxWait: number;
  place: PlaceId | null; worship: boolean;
};
/** Our planning figures. Each one can be changed, and none of them is a rule. */
export type Figures = {
  seconds: Record<Search, number>; perLane: Record<Search, number>;
  roam: number; roamAlcohol: number; exit: number; exitEnd: number; bar: number; stage: number; backstage: number; parking: number;
  perSupervisor: number; before: number; after: number; shortest: number; longest: number; breakAfter: number; breakSlots: number;
};
export type Why = { kind: "rule" | "figure" | "yours"; text: string };
export type Role = "guard" | "lead";
/** One place to stand. `need[k]` people from slot `from + k`. */
export type Post = { id: string; at: string | null; name: string; role: Role; need: number[]; why: Why[]; /** This post can be held by a trained crowd manager who counts for the rule. */ watches: boolean };
export type Gate = { id: string; name: string; lanes: number[]; line: number[]; wait: number[]; worst: number; open: number; coped: boolean };
export type Stay = { post: string | "break" | "relief"; from: number; to: number };
export type Shift = { id: string; role: Role; from: number; to: number; stays: Stay[] };
export type Plan = {
  from: number; to: number; gates: Gate[]; posts: Post[]; shifts: Shift[]; present: number[]; peak: number;
  /** Trained crowd managers that must be on duty from the doors to the end. */
  trained: number; onDuty: number[]; paid: number;
};
