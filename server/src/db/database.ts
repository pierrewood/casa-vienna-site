import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS bookings (
  id            TEXT PRIMARY KEY,
  check_in      TEXT NOT NULL,
  check_out     TEXT NOT NULL,
  nights        INTEGER NOT NULL,
  adults        INTEGER NOT NULL,
  children      INTEGER NOT NULL DEFAULT 0,
  first_name    TEXT NOT NULL,
  last_name     TEXT NOT NULL,
  email         TEXT NOT NULL,
  phone         TEXT NOT NULL,
  country       TEXT NOT NULL DEFAULT '',
  arrival_time  TEXT NOT NULL DEFAULT '',
  notes         TEXT NOT NULL DEFAULT '',
  total_cents   INTEGER NOT NULL,
  price_json    TEXT NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  source        TEXT NOT NULL DEFAULT 'direct',
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_bookings_dates ON bookings (check_in, check_out);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status);

CREATE TABLE IF NOT EXISTS external_blocks (
  uid        TEXT NOT NULL,
  source     TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date   TEXT NOT NULL,
  summary    TEXT NOT NULL DEFAULT '',
  synced_at  TEXT NOT NULL,
  PRIMARY KEY (source, uid)
);
CREATE INDEX IF NOT EXISTS idx_blocks_dates ON external_blocks (start_date, end_date);

CREATE TABLE IF NOT EXISTS sync_log (
  source     TEXT PRIMARY KEY,
  last_run   TEXT NOT NULL,
  ok         INTEGER NOT NULL,
  message    TEXT NOT NULL DEFAULT '',
  events     INTEGER NOT NULL DEFAULT 0
);
`;

export function openDatabase(file: string): Db {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}

/** Esegue `fn` in una transazione IMMEDIATE (blocca scritture concorrenti). */
export function transaction<T>(db: Db, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
