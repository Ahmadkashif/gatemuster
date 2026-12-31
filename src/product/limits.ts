import { db } from "../server/db.ts";
import { scoped } from "../server/scoped.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  // Events that are over, and bids that were lost, don't count.
  events: (id) => (db().prepare("select count(*) n from event where workspace_id = ? and date >= date('now', '-1 day') and status <> 'lost'").get(id) as { n: number }).n,
  guards: (id) => scoped(id).count("guard"),
};
