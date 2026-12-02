import { audit, transaction } from "../../db/pool.js";
import { fail } from "../../errors.js";

async function deleteStudents(db, studentId) {
  const scope = "($1::uuid IS NULL OR student_id=$1)";
  const args = [studentId];
  const locked = await db.query(
    `SELECT 1 FROM enrollments e JOIN semesters s ON s.id=e.semester_id
      WHERE ${scope} AND s.locked LIMIT 1`,
    args,
  );
  if (locked.rowCount)
    fail(
      409,
      "SEMESTER_LOCKED",
      "Ada penempatan siswa pada semester terkunci. Buka kunci semester tersebut sebelum menghapus.",
    );

  for (const table of [
    "report_grades",
    "attendance_monthly",
    "attendance_semester",
    "enrollments",
    "achievements",
    "document_links",
    "extracurricular_memberships",
  ]) {
    await db.query(`DELETE FROM ${table} WHERE ${scope}`, args);
  }
  await db.query(
    `WITH removed AS (DELETE FROM files WHERE ${scope} RETURNING object_path)
      INSERT INTO pending_file_deletions(object_path) SELECT object_path FROM removed
      ON CONFLICT DO NOTHING`,
    args,
  );
  await db.query(`DELETE FROM users WHERE role='student' AND ${scope}`, args);
  if (!studentId) {
    await db.query(
      `DELETE FROM import_batches
        WHERE kind IN ('academic','alumni','students','enrollments','grades','attendance')
        AND status <> 'processing'`,
    );
  }
  return db.query("DELETE FROM students WHERE $1::uuid IS NULL OR id=$1", args);
}

export async function deleteMasterData(db, actor, table, rowId) {
  try {
    return await transaction(db, async (c) => {
      await c.query("SELECT revision FROM data_revision WHERE id=1 FOR UPDATE");
      if (table === "semesters") {
        const {
          rows: [semester],
        } = await c.query("SELECT locked FROM semesters WHERE id=$1", [rowId]);
        if (semester?.locked)
          fail(
            409,
            "SEMESTER_LOCKED",
            "Buka kunci semester sebelum menghapusnya.",
          );
      }
      const result =
        table === "students"
          ? await deleteStudents(c, rowId)
          : await c.query(`DELETE FROM ${table} WHERE id=$1`, [rowId]);
      if (!result.rowCount && rowId)
        fail(404, "NOT_FOUND", "Data tidak ditemukan.");
      if (result.rowCount) {
        await audit(
          c,
          actor,
          rowId ? "deleted" : "students_deleted_all",
          table,
          rowId,
          { count: result.rowCount },
          true,
        );
        await c.query(
          "UPDATE data_revision SET revision=revision+1 WHERE id=1",
        );
      }
      return result.rowCount;
    });
  } catch (error) {
    if (error.code === "23503")
      fail(
        409,
        "DATA_IN_USE",
        "Data masih dipakai oleh catatan lain. Hapus atau pindahkan catatan terkait terlebih dahulu.",
      );
    if (error.code === "P0001")
      fail(
        409,
        "SEMESTER_LOCKED",
        "Buka kunci semester terkait sebelum menghapus data.",
      );
    throw error;
  }
}

export async function removeQueuedFiles(db, storage) {
  const { rows } = await db.query(
    "SELECT object_path FROM pending_file_deletions ORDER BY queued_at LIMIT 25",
  );
  for (const { object_path: path } of rows) {
    try {
      await storage.remove(path);
    } catch {
      console.error(JSON.stringify({ event: "student_file_deletion_failed" }));
      await db.query(
        "UPDATE pending_file_deletions SET queued_at=now() WHERE object_path=$1",
        [path],
      );
      continue;
    }
    await db.query("DELETE FROM pending_file_deletions WHERE object_path=$1", [
      path,
    ]);
  }
}
