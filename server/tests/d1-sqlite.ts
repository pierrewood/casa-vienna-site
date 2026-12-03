/**
 * Adattatore per i test: implementa il sottoinsieme dell'API D1 usato dall'app
 * sopra node:sqlite (in memoria), applicando le migrazioni del progetto.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

type Value = SQLInputValue;

class Statement {
  constructor(
    private readonly db: DatabaseSync,
    readonly sql: string,
    readonly params: Value[] = [],
  ) {}

  bind(...params: unknown[]) {
    return new Statement(this.db, this.sql, params as Value[]);
  }

  async first<T>(): Promise<T | null> {
    return (this.db.prepare(this.sql).get(...this.params) as T | undefined) ?? null;
  }

  async all<T>() {
    return { results: this.db.prepare(this.sql).all(...this.params) as T[], success: true, meta: {} };
  }

  async run() {
    const r = this.db.prepare(this.sql).run(...this.params);
    return { results: [], success: true, meta: { changes: Number(r.changes) } };
  }

  /** Usato da batch: SELECT/RETURNING restituiscono righe, le altre istruzioni no. */
  exec() {
    const stmt = this.db.prepare(this.sql);
    if (/^\s*(SELECT|WITH)|RETURNING/i.test(this.sql)) {
      return { results: stmt.all(...this.params), success: true, meta: {} };
    }
    const r = stmt.run(...this.params);
    return { results: [], success: true, meta: { changes: Number(r.changes) } };
  }
}

export function createTestD1(): D1Database {
  const db = new DatabaseSync(':memory:');
  const dir = path.resolve(import.meta.dirname, '../migrations');
  for (const f of fs.readdirSync(dir).sort()) db.exec(fs.readFileSync(path.join(dir, f), 'utf8'));

  const d1 = {
    prepare: (sql: string) => new Statement(db, sql),
    async batch(stmts: Statement[]) {
      db.exec('BEGIN');
      try {
        const out = stmts.map((s) => s.exec());
        db.exec('COMMIT');
        return out;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
    async exec(sql: string) {
      db.exec(sql);
      return { count: 0, duration: 0 };
    },
  };
  return d1 as unknown as D1Database;
}
