import { expect, test } from "vitest";
import { VENUES } from "@/engine";
import { change, newEvent } from "./event";
import { join, signUp, upload } from "./helpers";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

test("a member can't delete the site picture under an approved plan or a kept venue", async () => {
  const o = await signUp(), m = await join(o);
  const picture = async () => (await o.ok("POST", "/api/files", upload("site.png", png))).file.id as string;
  const plan = await picture(), kept = await picture();
  const v = await change(o, await newEvent(o), { do: "venue", venue: { ...VENUES.hall, picture: plan } });
  await o.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "approve" });
  await o.ok("POST", "/api/venues", { venue: { ...VENUES.hall, picture: kept } });
  for (const id of [plan, kept]) {
    expect((await m.call("DELETE", `/api/files/${id}`)).status).toBe(409);
    expect((await o.get(`/api/files/${id}`)).status).toBe(200);
  }
});
