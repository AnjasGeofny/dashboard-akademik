import pg from "pg";
pg.types.setTypeParser(1082, (value) => value);
export function createPool(connectionString) {
  const pool = new pg.Pool({
    connectionString,
    max: 10,
    options:
      "-c search_path=app,public -c statement_timeout=10000 -c idle_in_transaction_session_timeout=15000",
  });
  pool.on("error", (error) =>
    console.error(
      JSON.stringify({
        event: "database_connection_error",
        code: error.code || "DATABASE",
      }),
    ),
  );
  return pool;
}
export async function transaction(pool, fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
export async function audit(
  db,
  actor,
  action,
  entity = null,
  id = null,
  changes = null,
  security = false,
) {
  if (
    changes &&
    (Object.hasOwn(changes, "before") || Object.hasOwn(changes, "after"))
  ) {
    const { before, after, ...metadata } = changes;
    const fields = after ? Object.keys(after) : Object.keys(before || {});
    changes = {
      ...metadata,
      fields: Object.fromEntries(
        fields
          .filter(
            (field) =>
              field !== "id" &&
              JSON.stringify(before?.[field] ?? null) !==
                JSON.stringify(after?.[field] ?? null),
          )
          .map((field) => [
            field,
            { before: before?.[field] ?? null, after: after?.[field] ?? null },
          ]),
      ),
    };
  }
  await db.query(
    "INSERT INTO audit_logs(actor_id,action,entity,entity_id,changes,security) VALUES($1,$2,$3,$4,$5,$6)",
    [actor || null, action, entity, id, changes, security],
  );
}
