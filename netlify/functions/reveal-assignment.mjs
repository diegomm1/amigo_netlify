import { getStore } from "@netlify/blobs";
import { reveal } from "../lib/handlers.mjs";

export default (req) => reveal(req, { store: getStore({ name: "amigo-invisible", consistency: "strong" }) });

export const config = { path: "/api/reveal", rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] } };
