import { randomInt } from "node:crypto";
import { hashPassword } from "./crypto.js";
import { audit } from "../../db/pool.js";
import { fail } from "../../errors.js";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export async function checkStudentUsername(db, nis) {
  if ((await db.query("SELECT 1 FROM users WHERE username=$1", [nis])).rowCount)
    fail(
      409,
      "USERNAME_TAKEN",
      "NIS " + nis + " sudah digunakan sebagai username.",
    );
}
export async function createStudentAccount(
  db,
  student,
  actor,
  issued = new Set(),
) {
  let password;
  do {
    password =
      "smardha" +
      Array.from(
        { length: 6 },
        () => alphabet[randomInt(alphabet.length)],
      ).join("");
  } while (issued.has(password));
  const {
    rows: [account],
  } = await db.query(
    "INSERT INTO users(username,name,role,student_id,password_hash,must_change_password,active,uses_initial_password) VALUES($1,$2,'student',$3,$4,false,true,true) ON CONFLICT(username) DO NOTHING RETURNING id",
    [student.nis, student.name, student.id, await hashPassword(password)],
  );
  if (!account)
    fail(
      409,
      "USERNAME_TAKEN",
      "NIS " + student.nis + " sudah digunakan sebagai username.",
    );
  await audit(
    db,
    actor,
    "account_created",
    "users",
    account.id,
    { role: "student", student_id: student.id },
    true,
  );
  issued.add(password);
  return { nis: student.nis, name: student.name, password };
}
