import type { Event, PlaceId, Venue } from "./types.ts";

/** What an official text asks for. Written in our own words from the text at `url`, which we opened on `read`. */
export type Place = {
  id: PlaceId; name: string; body: string; source: string; url: string; version: string; read: string;
  /** People trained as crowd managers. They may also hold a guard post. */
  trained: (n: number, indoor: boolean, worship: boolean) => number;
  /** Guards on site, or null where the text gives no number. */
  guards: (n: number, alcohol: boolean, levels: number) => number | null;
  says: string[]; ask: string;
};
const each = (n: number, per: number) => Math.ceil(n / per);
const ifc = (n: number, indoor: boolean, worship: boolean) => (n <= 500 || (!indoor && n < 1000) || (worship && n <= 1000) ? 0 : Math.max(2, each(n, 250)));
const IFC = ["For a gathering of more than 500 people: at least two trained crowd managers, and at least one for each 250 people or part of 250.", "Not for outdoor events with fewer than 1,000 people, nor for places used only for worship with up to 1,000.", "The fire official may lower the number."];
const none = () => null;
export const PLACES: Record<PlaceId, Place> = {
  NY: { id: "NY", name: "New York State (outside New York City)", body: "New York State Division of Homeland Security and Emergency Services", source: "Fire Code of New York State, section 403.11.3", url: "https://www.dhses.ny.gov/crowd-manager-training", version: "as shown on 2026-12-31", read: "2026-12-31", trained: ifc, guards: none, says: IFC, ask: "New York City has its own fire code. Ask the local fire official." },
  GJ: { id: "GJ", name: "Grand Junction, Colorado", body: "City of Grand Junction", source: "2024 International Fire Code, section 403.11.3", url: "https://www.gjcity.org/DocumentCenter/View/6457/Crowd-Manager-Referenced-Standards", version: "2024 code", read: "2026-12-31", trained: ifc, guards: none, says: IFC, ask: "Ask the Grand Junction Fire Department." },
  COS: { id: "COS", name: "Colorado Springs, Colorado", body: "Colorado Springs Fire Department", source: "Occupancy specific requirements, crowd managers", url: "https://coloradosprings.gov/fire-department/page/occ-specific-requirements", version: "as shown on 2026-12-31", read: "2026-12-31", trained: (n) => (n <= 1000 ? 0 : each(n, 250)), guards: none, says: ["For a gathering of more than 1,000 people: at least one trained crowd manager for every 250 people. We round up."], ask: "Ask the Colorado Springs Fire Department." },
  FRED: { id: "FRED", name: "Frederick County, Maryland", body: "Frederick County Office of the Fire Marshal", source: "NFPA 1, 2021 edition, section 20.1.5.6, as quoted by the county", url: "https://www.frederickcountymd.gov/2232/Crowd-Management-Training", version: "2021 edition", read: "2026-12-31", trained: (n, _, worship) => (worship && n <= 500 ? 0 : Math.max(1, each(n, 250))), guards: none, says: ["At least one trained crowd manager. Above 250 people, one for every 250. We round up.", "Not for places used only for worship with up to 500 people.", "The fire official may lower the number."], ask: "The text is about places of assembly. Ask the Fire Marshal how it applies outdoors." },
  LB: { id: "LB", name: "Long Beach, California (Occasional Event Permit)", body: "City of Long Beach", source: "Occasional Event Permit application, alcohol conditions", url: "https://longbeach.gov/globalassets/special-events--filming/media-library/documents/occasional-event-permits/oep-application-2021", version: "2021 form", read: "2026-12-31", trained: () => 0, guards: (n, alcohol, levels) => (alcohol ? each(n, 50) + (levels > 1 ? 1 : 0) : null), says: ["For events that provide alcohol at a place without a liquor license: at least one guard for every 50 people, and one more if there are two or more levels.", "Alcohol service stops at least one hour before the end.", "The city may ask for more."], ask: "We have not read California's crowd manager rule from an official state page, so it is not counted here. Ask the fire department too." },
};
export type Rule = { place: Place; trained: number; guards: number | null };
export const ruleFor = (e: Pick<Event, "place" | "crowd" | "alcohol" | "worship">, v: Pick<Venue, "indoor" | "levels">): Rule | null => {
  if (!e.place) return null;
  const p = PLACES[e.place];
  return { place: p, trained: p.trained(e.crowd, v.indoor, e.worship), guards: p.guards(e.crowd, e.alcohol, v.levels) };
};
