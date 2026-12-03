/**
 * Limitazione semplice dei tentativi per chiave (es. "login:<ip>") su finestra fissa,
 * memorizzata in D1. Restituisce false quando il limite è superato.
 */
export async function allow(db: D1Database, key: string, limit: number, windowMs: number, now = Date.now()) {
  const windowStart = now - (now % windowMs);
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN rate_limits.window_start = ?2 THEN rate_limits.count + 1 ELSE 1 END,
         window_start = ?2
       RETURNING count`,
    )
    .bind(key, windowStart)
    .first<{ count: number }>();
  return (row?.count ?? 0) <= limit;
}

/** Elimina le righe scadute (chiamata dalla sincronizzazione periodica). */
export async function cleanupRateLimits(db: D1Database, olderThanMs: number, now = Date.now()) {
  await db.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(now - olderThanMs).run();
}
