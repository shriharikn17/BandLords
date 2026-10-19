import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { Pool } from "pg";
import { createApp } from "./app";
import { previewCatalogue } from "./preview-catalogue";
import { postgresCatalogue } from "./postgres-catalogue";

if (existsSync(".env.local")) loadEnvFile(".env.local");

const connectionString = process.env.DATABASE_URL;
const local = process.argv.includes("--demo");
const demo = !connectionString && local;
if (!connectionString && !demo) {
  throw new Error("Set DATABASE_URL or use npm run dev to browse the local demo catalogue.");
}

const catalogue = connectionString ? postgresCatalogue(new Pool({ connectionString })) : previewCatalogue;
const port = Number(process.env.API_PORT ?? process.env.PORT ?? 4000);
createApp(catalogue, demo).listen(port, local ? "127.0.0.1" : "0.0.0.0", () => console.log(`BandLords API listening on port ${port}`));
