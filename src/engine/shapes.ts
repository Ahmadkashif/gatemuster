import type { Event, Venue } from "./types.ts";
/** Venue shapes to start from, in feet. */
export const VENUES: Record<"street" | "field" | "hall", Venue> = {
  street: { name: "Street fair", w: 900, h: 300, indoor: false, levels: 1,
    areas: [{ id: "west", name: "West block", kind: "floor", x: 60, y: 90, w: 380, h: 130 }, { id: "east", name: "East block", kind: "floor", x: 460, y: 90, w: 380, h: 130 }, { id: "beer", name: "Beer garden", kind: "bar", x: 480, y: 20, w: 120, h: 60 }, { id: "lot", name: "Church parking lot", kind: "parking", x: 640, y: 230, w: 200, h: 60 }, { id: "hq", name: "Command tent", kind: "command", x: 400, y: 20, w: 60, h: 50 }],
    doors: [{ id: "main", name: "Main Street gate", kind: "gate", x: 60, y: 155, lanes: 8, share: 55 }, { id: "oak", name: "Oak Avenue gate", kind: "gate", x: 840, y: 155, lanes: 6, share: 30 }, { id: "alley", name: "Alley gate", kind: "gate", x: 370, y: 90, lanes: 3, share: 15 }, { id: "x1", name: "Second Street exit", kind: "exit", x: 200, y: 220 , lanes: 0, share: 0 }, { id: "x2", name: "Third Street exit", kind: "exit", x: 560, y: 220, lanes: 0, share: 0 }] },
  field: { name: "School sports field", w: 700, h: 460, indoor: false, levels: 1,
    areas: [{ id: "home", name: "Home stands", kind: "seats", x: 160, y: 40, w: 360, h: 70 }, { id: "away", name: "Visitor stands", kind: "seats", x: 160, y: 350, w: 360, h: 60 }, { id: "walk", name: "Food and walkway", kind: "floor", x: 550, y: 100, w: 110, h: 250 }, { id: "lot", name: "North lot", kind: "parking", x: 20, y: 20, w: 110, h: 180 }, { id: "press", name: "Press box", kind: "command", x: 310, y: 10, w: 70, h: 26 }],
    doors: [{ id: "north", name: "North gate", kind: "gate", x: 605, y: 0, lanes: 10, share: 60 }, { id: "south", name: "South gate", kind: "gate", x: 605, y: 460, lanes: 8, share: 40 }, { id: "x1", name: "West exit", kind: "exit", x: 0, y: 270, lanes: 0, share: 0 }] },
  hall: { name: "Hall", w: 260, h: 180, indoor: true, levels: 1,
    areas: [{ id: "floor", name: "Main hall", kind: "floor", x: 40, y: 50, w: 170, h: 90 }, { id: "platform", name: "Platform", kind: "stage", x: 90, y: 20, w: 80, h: 24 }, { id: "bar", name: "Bar", kind: "bar", x: 216, y: 60, w: 30, h: 60 }, { id: "back", name: "Staff door", kind: "backstage", x: 40, y: 20, w: 40, h: 24 }],
    doors: [{ id: "front", name: "Front doors", kind: "gate", x: 125, y: 140, lanes: 5, share: 100 }, { id: "x1", name: "East exit", kind: "exit", x: 210, y: 130, lanes: 0, share: 0 }, { id: "x2", name: "West exit", kind: "exit", x: 40, y: 100, lanes: 0, share: 0 }] },
};
export const START: Event = { crowd: 3000, doors: 70, start: 76, end: 88, shape: "start", alcohol: false, barEnd: 84, search: "look", maxWait: 10, place: null, worship: false };
