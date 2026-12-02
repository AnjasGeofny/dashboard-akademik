import { z } from "zod";
import { models } from "./modules/academic/models.js";
import { recordSchemas } from "./modules/student-records/routes.js";
const string = { type: "string" },
  number = { type: "number" },
  integer = { type: "integer" },
  nullableNumber = { type: ["number", "null"] };
const uuid = { type: "string", format: "uuid" };
const object = (properties) => ({ type: "object", properties });
const array = (items) => ({ type: "array", items });
const page = (item) =>
  object({ data: array(item), page: integer, limit: integer, total: integer });
function returns(paths, path, method, schema, status = 200) {
  const responses = paths[path][method].responses;
  delete responses[200];
  responses[status] = {
    description: "Berhasil",
    content: { "application/json": { schema } },
  };
}
export function documentResponses(paths) {
  returns(
    paths,
    "/document-roster/groups",
    "get",
    object({
      data: array({
        oneOf: [
          object({
            class_id: uuid,
            label: string,
            homeroom_teacher: string,
            grade_level: { type: "integer", enum: [10, 11, 12] },
            total: integer,
          }),
          object({
            graduation_year: { type: ["integer", "null"] },
            total: integer,
          }),
        ],
      }),
    }),
  );
  returns(
    paths,
    "/document-roster",
    "get",
    page(
      object({
        id: uuid,
        name: string,
        nis: string,
        gender: { enum: ["L", "P"] },
        status: { enum: ["active", "graduated"] },
        graduation_year: { type: ["integer", "null"] },
        class_name: string,
      }),
    ),
  );
  returns(
    paths,
    "/achievements/summary",
    "get",
    object({
      summary: object({
        total: integer,
        academic: integer,
        non_academic: integer,
      }),
      categories: array(
        object({
          type: { enum: ["academic", "non-academic"] },
          category: string,
          total: integer,
        }),
      ),
    }),
  );
  for (const [route, schema] of [
    ...Object.entries(models).map(([route, m]) => [route, m.schema]),
    ...Object.entries(recordSchemas),
  ]) {
    const row = object({ id: uuid, ...z.toJSONSchema(schema).properties });
    returns(paths, `/${route}`, "get", page(row));
    const created = { data: row };
    if (route === "students")
      created.initial_account = object({
        nis: string,
        name: string,
        password: {
          type: "string",
          description: "Hanya pada respons pembuatan profil siswa aktif baru.",
        },
      });
    returns(paths, `/${route}`, "post", object(created), 201);
    if (paths[`/${route}/{id}`].get)
      returns(paths, `/${route}/{id}`, "get", object({ data: row }));
    returns(paths, `/${route}/{id}`, "put", object({ data: row }));
  }
  const user = object({
    id: uuid,
    username: string,
    name: string,
    role: { enum: ["management", "teacher", "student"] },
    student_id: { type: ["string", "null"], format: "uuid" },
    uses_initial_password: { type: "boolean" },
  });
  returns(paths, "/auth/csrf", "get", object({ csrf_token: string }));
  returns(paths, "/auth/me", "get", object({ user }));
  const stage = object({
    stage: { enum: ["full", "password"] },
    csrf_token: string,
    user,
  });
  returns(paths, "/auth/login", "post", stage);
  returns(
    paths,
    "/auth/reauthenticate",
    "post",
    object({ message: string, valid_for_ms: integer }),
  );
  returns(
    paths,
    "/users",
    "get",
    page({
      ...user,
      properties: {
        ...user.properties,
        active: { type: "boolean" },
        must_change_password: { type: "boolean" },
        uses_initial_password: { type: "boolean" },
      },
    }),
  );
  returns(
    paths,
    "/users",
    "post",
    object({
      data: object({ id: uuid, username: string }),
      temporary_password: string,
    }),
    201,
  );
  returns(
    paths,
    "/users/{id}/reset-password",
    "post",
    object({ temporary_password: string }),
  );
  const metrics = object({
    student_id: uuid,
    nis: string,
    name: string,
    class_id: uuid,
    class_name: string,
    grade_level: integer,
    semester_id: uuid,
    average_score: nullableNumber,
    highest_score: nullableNumber,
    lowest_score: nullableNumber,
    attendance_percentage: nullableNumber,
    subjects_recorded: integer,
    subjects_expected: nullableNumber,
    months_recorded: integer,
    total_days: integer,
    hadir: integer,
    izin: integer,
    sakit: integer,
    alpa: integer,
    status: { enum: ["Baik", "Perlu Dipantau", "Perlu Perhatian", null] },
  });
  returns(paths, "/analytics/students", "get", page(metrics));
  const summary = object({
    total_students: integer,
    total_classes: integer,
    perhatian: integer,
    dipantau: integer,
    baik: integer,
    incomplete: integer,
    average_score: nullableNumber,
    attendance_percentage: nullableNumber,
    students_with_grades: integer,
  });
  returns(
    paths,
    "/analytics/overview",
    "get",
    object({
      summary,
      classes: array(
        object({
          class_id: uuid,
          label: string,
          total: integer,
          baik: integer,
          dipantau: integer,
          perhatian: integer,
          incomplete: integer,
        }),
      ),
    }),
  );
  returns(
    paths,
    "/analytics/subjects",
    "get",
    page(
      object({
        id: uuid,
        code: string,
        name: string,
        average_score: nullableNumber,
        students_recorded: integer,
      }),
    ),
  );
  returns(
    paths,
    "/analytics/students/{id}",
    "get",
    object({
      student: object({
        id: uuid,
        ...z.toJSONSchema(models.students.schema).properties,
      }),
      summary: { anyOf: [metrics, { type: "null" }] },
      attendance_summary: object({
        total_days: integer,
        hadir: integer,
        izin: integer,
        sakit: integer,
        alpha: integer,
      }),
      series: array(object({ ...metrics.properties, label: string })),
      subjects: array(
        object({
          subject_id: uuid,
          code: string,
          subject: string,
          score: nullableNumber,
        }),
      ),
      attendance: array(
        object({
          month: string,
          total_days: integer,
          hadir: integer,
          izin: integer,
          sakit: integer,
          alpa: integer,
        }),
      ),
      subject_series: array(
        object({
          code: string,
          name: string,
          semester_id: uuid,
          label: string,
          score: nullableNumber,
        }),
      ),
    }),
  );
  const counts = object({
    accounts_created: integer,
    period: string,
    subjectCounts: { type: "object", additionalProperties: integer },
    new: integer,
    updated: integer,
    unchanged: integer,
    error: integer,
  });
  const batch = object({
    id: uuid,
    kind: string,
    status: { enum: ["processing", "ready", "invalid", "failed", "committed"] },
    result: counts,
    created_at: { type: "string", format: "date-time" },
    expires_at: { type: "string", format: "date-time" },
  });
  returns(paths, "/imports", "get", page(batch));
  returns(paths, "/imports/{kind}", "post", object({ id: uuid }), 201);
  returns(
    paths,
    "/imports/{id}",
    "get",
    object({
      batch: object({
        ...batch.properties,
        account_export_available: { type: "boolean" },
      }),
      columns: array(string),
      status: string,
      summary: object({ total: integer, students: integer, roster: integer, grades: integer, attendance: integer }),
      data: array(
        object({
          row_number: integer,
          data: { type: "object", additionalProperties: string },
          change: { enum: ["new", "updated", "unchanged", "error"] },
          errors: array(object({ message: string })),
        }),
      ),
      page: integer,
      limit: integer,
    }),
  );
  returns(
    paths,
    "/imports/{id}/accounts",
    "post",
    object({ accounts_xlsx: string }),
  );
  returns(
    paths,
    "/imports/{id}/commit",
    "post",
    object({
      message: string,
      result: counts,
      accounts_xlsx: {
        type: "string",
        description:
          "Workbook base64, hanya pada respons commit pertama yang membuat akun.",
      },
    }),
  );
  returns(
    paths,
    "/document-uploads/{type}/preview",
    "post",
    object({
      data: array(
        object({
          name: string,
          nis: string,
          student: string,
          version: string,
          error: { type: ["string", "null"] },
        }),
      ),
    }),
  );
  returns(paths, "/document-uploads/{type}", "post", object({ id: uuid }), 201);
  returns(paths, "/files/{studentId}", "post", object({ id: uuid }), 201);
  returns(
    paths,
    "/files/{id}/url",
    "get",
    object({
      url: { type: "string", format: "uri" },
      mime: string,
      expires_in: { ...number, maximum: 300 },
    }),
  );
  returns(
    paths,
    "/document-links/{id}/open",
    "get",
    object({ url: { type: "string", format: "uri" } }),
  );
  paths["/imports/templates/{kind}"].get.responses[200] = {
    description: "Template v1",
    content: {
      "text/csv": { schema: string },
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
        schema: { type: "string", format: "binary" },
      },
    },
  };
  paths["/imports/{id}/errors"].get.responses[200] = {
    description: "Laporan baris invalid",
    content: { "text/csv": { schema: string } },
  };
  paths["/imports/{key}"] = {
    get: paths["/imports/{id}"].get,
    post: paths["/imports/{kind}"].post,
  };
  for (const op of Object.values(paths["/imports/{key}"]))
    op.parameters = op.parameters.map((p) =>
      p.in === "path" ? { ...p, name: "key" } : p,
    );
  delete paths["/imports/{id}"];
  delete paths["/imports/{kind}"];
  for (const [path, ops] of Object.entries(paths)) {
    for (const [method, op] of Object.entries(ops)) {
      if (
        method !== "get" &&
        !op.parameters.some((p) => p.name === "X-CSRF-Token")
      )
        op.parameters.push({
          name: "X-CSRF-Token",
          in: "header",
          required: true,
          schema: string,
        });
      if (
        method === "get" &&
        ["/analytics/overview", "/analytics/students"].includes(path)
      )
        op.parameters.push(
          { name: "class_id", in: "query", schema: uuid },
          {
            name: "grade_level",
            in: "query",
            schema: { type: "integer", minimum: 10, maximum: 12 },
          },
        );
    }
  }
}
