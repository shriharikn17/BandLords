import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
export const database = connectionString ? new Pool({
  connectionString, max: 4, connectionTimeoutMillis: 5000, statement_timeout: 8000
}) : null;
database?.on("error", () => console.error("Curator database connection lost"));

const configured = process.env.BANDLORDS_ORIGIN ?? "";
export const origin = /^(https:\/\/[a-z0-9.-]+|http:\/\/127\.0\.0\.1:\d+)$/.test(configured) ? configured : "";
export const secure = origin.startsWith("https:");
export const cookie = secure ? "__Host-bandlords-admin" : "bandlords-admin";
