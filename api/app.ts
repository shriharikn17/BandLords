import express, { type ErrorRequestHandler } from "express";
import type { Catalogue } from "../catalogue/types";
import { readGigFilters } from "../catalogue/gigs";
import { readMerchFilters } from "../catalogue/merch";
import { buildHome } from "./home";

const filter = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 120) || undefined : undefined;

export function createApp(catalogue: Catalogue, demo: boolean) {
  const app = express();
  app.disable("x-powered-by");
  app.get("/health", (_request, response) => response.json({ status: "ok" }));
  app.use("/api", (_request, response, next) => {
    response.set("Cache-Control", "no-store");
    if (demo) response.set("X-Robots-Tag", "noindex, nofollow");
    next();
  });
  app.get("/api/archive", async (request, response) => {
    const { q, city, region } = request.query;
    const archive = await catalogue.archive({ q: filter(q), city: filter(city), region: filter(region) });
    response.json({ demo, ...archive });
  });
  app.get("/api/discover", async (request, response) => {
    const { q, city, region } = request.query;
    const filters = { q: filter(q), city: filter(city), region: filter(region) };
    const [archive, music] = await Promise.all([
      catalogue.archive(filters),
      filters.q ? catalogue.searchMusic({ ...filters, q: filters.q }) : { releases: [], tracks: [] }
    ]);
    response.json({ demo, ...archive, ...music });
  });
  app.get("/api/home", async (_request, response) => {
    const home = await buildHome(catalogue, demo);
    response.json({ demo, ...home });
  });

  app.get("/api/gigs", async (request, response) => {
    const filters = readGigFilters(request.query);
    if (filters.from && filters.to && filters.from > filters.to) {
      response.status(400).json({ error: "invalid_date_range" });
      return;
    }
    const schedule = await catalogue.gigs(filters);
    response.json({ demo, ...schedule });
  });

  app.get("/api/merch", async (request, response) => {
    const merch = await catalogue.merch(readMerchFilters(request.query));
    response.json({ demo, ...merch });
  });

  const resources = [
    ["bands", catalogue.band], ["releases", catalogue.release], ["tracks", catalogue.track], ["gigs", catalogue.gig],
    ["merch", catalogue.merchItem]
  ] as const;
  for (const [path, load] of resources) {
    app.get(`/api/${path}/:slug`, async (request, response) => {
      const record = await load(request.params.slug);
      if (!record) {
        response.status(404).json({ error: "not_found" });
        return;
      }
      response.json({ demo, record });
    });
  }

  const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
    console.error(error instanceof Error ? error.message : "Unknown archive error");
    response.status(503).json({ error: "catalogue_unavailable" });
  };
  app.use(handleError);
  return app;
}
