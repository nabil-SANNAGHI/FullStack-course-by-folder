// file: acme-orders/api-express/src/health/router.mts
// GET /health, outside the API prefix: a probe must not move when the API version does
// (Section 5.2.8). The same strict and case-sensitive options as the order router.
import express from "express";
import type { Router } from "express";
import { notAllowed } from "../middleware/not-allowed.mts";

export function healthRouter(): Router {
  const router = express.Router({ strict: true, caseSensitive: true });
  router.route("/health")
    .get((_req, res) => void res.status(200).json({ status: "ok" }))
    .all(notAllowed("GET"));
  return router;
}
