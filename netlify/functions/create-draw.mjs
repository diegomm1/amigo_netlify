import { getStore } from "@netlify/blobs";
import { createDraw } from "../lib/handlers.mjs";

export default (req) => createDraw(req, {
  store: getStore({ name: "amigo-invisible", consistency: "strong" }),
  secret: Netlify.env.get("DRAW_ADMIN_SECRET"),
  max: Number(Netlify.env.get("MAX_PARTICIPANTS")) || 100,
});

export const config = { path: "/api/create-draw", rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] } };
