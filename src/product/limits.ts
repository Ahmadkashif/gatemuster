import { db } from "../server/db.ts";
import { scoped } from "../server/scoped.ts";
import { today } from "../server/zone.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  // An event counts until the day after it. A bid that was lost does not count.
  events: (id) => (db().prepare("select count(*) n from event where workspace_id = ? and date >= date(?, '-1 day') and status <> 'lost'").get(id, today({ id })) as { n: number }).n,
  guards: (id) => scoped(id).count("guard"),
};
