import assert from "node:assert/strict";
import { once } from "node:events";
import type { Pool } from "pg";

const legacyTables = [
  "bands", "releases", "tracks", "release_artists", "release_tracks",
  "gigs", "gig_lineup", "merchandise", "band_trivia"
];

export async function legacySnapshot(pool: Pool) {
  const schema = await pool.query(`
    SELECT c.relname, c.relkind, a.attname, a.atttypid, a.attnotnull
    FROM pg_class c
    LEFT JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
    WHERE c.relnamespace = current_schema()::regnamespace
    ORDER BY c.relname, a.attnum
  `);
  // Keep bigint IDs as text throughout the comparison.
  const rows = await pool.query(legacyTables.map(table =>
    `SELECT '${table}' AS source, to_jsonb(original)::text AS record FROM ${table} AS original`
  ).join(" UNION ALL ") + " ORDER BY source, record");
  return { schema: schema.rows, rows: rows.rows };
}

export async function verifyRollback(pool: Pool, migration: string): Promise<void> {
  const before = await legacySnapshot(pool);
  for (const mode of ["statement failure", "disconnect"]) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(migration);
      assert.equal(client.getTransactionStatus(), "T", "Migration must leave the transaction open");
      if (mode === "statement failure") {
        await assert.rejects(client.query("SELECT 1 / 0"), { code: "22012" });
        await client.query("ROLLBACK");
      }
    } finally {
      // Discard the session rather than returning an open transaction to the pool.
      const closed = once(client, "end");
      client.release(true);
      await closed;
    }
    assert.deepEqual(await legacySnapshot(pool), before, `Legacy state changed after ${mode}`);
  }
}
