import { api } from "@/server/api";
export const DELETE = api(({ ws, params }) => { ws.record("venue.removed", ws.data.remove<{ name: string }>("venue", params.id, "That venue").name); });
