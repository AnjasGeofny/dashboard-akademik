export function analyticsCache(db) {
  const entries = new Map();
  return async (req, res, next) => {
    if (req.method !== "GET" || req.originalUrl.length > 2048) return next();
    const revision = (
      await db.query("SELECT revision FROM data_revision WHERE id=1")
    ).rows[0].revision;
    const scope =
      req.user.role === "student" ? req.user.student_id : req.user.role;
    const key = `${scope}:${revision}:${req.originalUrl}`,
      cached = entries.get(key);
    if (cached && cached.expires > Date.now()) {
      const value = await cached.promise;
      if (value) return res.json(value);
      return next();
    }
    let complete;
    const entry = {
      expires: Date.now() + 15000,
      promise: new Promise((resolve) => {
        complete = resolve;
      }),
    };
    if (entries.size >= 200) entries.delete(entries.keys().next().value);
    entries.set(key, entry);
    const send = res.json.bind(res);
    let settled = false;
    res.json = (value) => {
      if (!settled) {
        settled = true;
        complete(res.statusCode === 200 ? value : null);
        if (res.statusCode !== 200) entries.delete(key);
      }
      return send(value);
    };
    res.once("close", () => {
      if (!settled) {
        complete(null);
        entries.delete(key);
      }
    });
    next();
  };
}
