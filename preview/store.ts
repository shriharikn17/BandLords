import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initialState, type PreviewState } from "./model";

let connection: DatabaseSync | undefined;

function db() {
  if (connection) return connection;
  const directory = resolve(".bandlords-local");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const sqlite = new DatabaseSync(resolve(directory, "preview.sqlite"));
  sqlite.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS workflow_state (id integer PRIMARY KEY CHECK (id = 1), json text NOT NULL);
  `);
  sqlite.prepare("INSERT OR IGNORE INTO workflow_state VALUES (1, ?)").run(JSON.stringify(initialState()));
  connection = sqlite;
  return sqlite;
}

function read(sqlite: DatabaseSync): PreviewState {
  const row = sqlite.prepare("SELECT json FROM workflow_state WHERE id = 1").get();
  return JSON.parse(String(row?.json)) as PreviewState;
}

export function readPreview() {
  return read(db());
}

export function updatePreview<T>(update: (state: PreviewState) => T): T {
  const sqlite = db();
  sqlite.exec("BEGIN IMMEDIATE");
  try {
    const state = read(sqlite);
    const result = update(state);
    sqlite.prepare("UPDATE workflow_state SET json = ? WHERE id = 1").run(JSON.stringify(state));
    sqlite.exec("COMMIT");
    return result;
  } catch (error) {
    sqlite.exec("ROLLBACK");
    throw error;
  }
}
