import { z } from "zod";
import { VenueShape } from "@/product/shapes";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

type Row = { id: string; name: string; venue: string };
export const GET = api(({ ws }) => ({ venues: ws.data.list<Row>("venue", { order: "name" }).map((v) => ({ id: v.id, name: v.name, venue: JSON.parse(v.venue) })) }));
/** Keeps a drawing for later events. The same name replaces the older drawing. */
export const POST = api(async ({ ws, body }) => {
  const { venue } = await body(z.object({ venue: VenueShape })), old = ws.data.list<Row>("venue").find((v) => v.name.toLowerCase() === venue.name.toLowerCase());
  if (!old && ws.data.count("venue") >= 200) throw new Oops(400, "You can keep up to 200 venues.");
  const row = old ? ws.data.update<Row>("venue", old.id, { name: venue.name, venue }) : ws.data.insert<Row>("venue", { name: venue.name, venue });
  ws.record("venue.saved", venue.name);
  return { venue: { id: row.id, name: row.name } };
});
