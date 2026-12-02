import { z } from "zod";
import { models } from "./modules/academic/models.js";
import { templates, downloadableKinds } from "./modules/imports/templates.js";
import { recordSchemas } from "./modules/student-records/routes.js";
import { documentResponses } from "./openapi-responses.js";
const json = (schema) => ({ "application/json": { schema } });
const response = { description: "Berhasil", content: json({ type: "object" }) };
const error = {
  description: "Permintaan ditolak",
  content: json({ $ref: "#/components/schemas/Error" }),
};
const pagination = [
  {
    name: "page",
    in: "query",
    schema: { type: "integer", minimum: 1, default: 1 },
  },
  {
    name: "limit",
    in: "query",
    schema: { type: "integer", minimum: 1, maximum: 100, default: 50 },
  },
];
const pathId = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};
const csrf = {
  name: "X-CSRF-Token",
  in: "header",
  required: true,
  schema: { type: "string" },
};
const fileBody = {
  required: true,
  content: {
    "multipart/form-data": {
      schema: {
        type: "object",
        required: ["file"],
        properties: { file: { type: "string", format: "binary" } },
      },
    },
  },
};
function operation(summary, role = "authenticated", schema, parameters = []) {
  return {
    summary,
    "x-roles": role,
    security: [{ session: [] }],
    parameters: [...parameters, ...(schema ? [csrf] : [])],
    ...(schema
      ? { requestBody: { required: true, content: json(schema) } }
      : {}),
    responses: {
      200: response,
      400: error,
      401: error,
      403: error,
      404: error,
      409: error,
      429: error,
      500: error,
    },
  };
}
const paths = {};
for (const [route, { schema }] of Object.entries(models)) {
  paths[`/${route}`] = {
    get: operation(
      `Daftar ${route} dengan pagination`,
      "authenticated",
      null,
      pagination,
    ),
    post: operation(`Tambah ${route}`, "management", z.toJSONSchema(schema)),
  };
  paths[`/${route}/{id}`] = {
    get: operation(`Baca ${route}`, "authenticated", null, [pathId]),
    put: operation(`Perbarui ${route}`, "management", z.toJSONSchema(schema), [
      pathId,
    ]),
    delete: operation(
      route === "students" ? "Hapus siswa (verifikasi ulang)" : `Hapus ${route}`,
      "management",
      null,
      [pathId, csrf],
    ),
  };
}
paths["/students"].delete = operation(
  "Hapus semua siswa (verifikasi ulang)", "management", null, [csrf],
);
for (const [route, fields] of Object.entries({
  login: {
    username: { type: "string" },
    password: { type: "string", maxLength: 128 },
  },
  "change-password": {
    current_password: { type: "string" },
    password: { type: "string", minLength: 8, maxLength: 128 },
  },
  reauthenticate: { password: { type: "string", minLength: 1, maxLength: 128 } },
  logout: {},
}))
  paths[`/auth/${route}`] = {
    post: operation(route, route === "login" ? "anonymous" : route === "reauthenticate" ? "management" : "session", {
      type: "object",
      properties: fields,
      required: Object.keys(fields),
      additionalProperties: false,
    }),
  };
paths["/auth/csrf"] = {
  get: operation(
    "Membuat sesi anonim dan mengembalikan csrf_token",
    "anonymous",
  ),
};
paths["/auth/me"] = { get: operation("Identitas akun dengan sesi penuh") };
const semester = {
  name: "semester_id",
  in: "query",
  required: true,
  schema: { type: "string", format: "uuid" },
};
for (const route of ["overview", "students", "subjects"])
  paths[`/analytics/${route}`] = {
    get: operation(
      `Analitik ${route}`,
      route === "students" ? "authenticated" : "management,teacher",
      null,
      [semester, ...pagination],
    ),
  };
paths["/analytics/students/{id}"] = {
  get: operation(
    "Profil, ringkasan, nilai mapel, riwayat semester dan kehadiran siswa",
    "authenticated",
    null,
    [pathId, semester],
  ),
};
paths["/imports/templates"] = {
  get: operation("Daftar template impor", "management"),
};
paths["/imports/templates/{kind}"] = {
  get: operation("Unduh template akademik per semester atau alumni", "management", null, [
    {
      name: "kind",
      in: "path",
      required: true,
      schema: { type: "string", enum: downloadableKinds },
    },
    {
      name: "semester_id",
      in: "query",
      description: "Wajib untuk workbook akademik",
      schema: { type: "string", format: "uuid" },
    },
    { name: "format", in: "query", schema: { enum: ["csv", "xlsx"] } },
  ]),
};
paths["/imports"] = {
  get: operation(
    "Riwayat impor milik pengelola",
    "management",
    null,
    pagination,
  ),
};
paths["/imports/{kind}"] = {
  post: {
    ...operation(
      "Validasi unggahan, membuat batch staging",
      "management",
      null,
      [
        csrf,
        {
          name: "kind",
          in: "path",
          required: true,
          schema: { type: "string", enum: Object.keys(templates) },
        },
      ],
    ),
    requestBody: fileBody,
  },
};
paths["/imports/{id}"] = {
  delete: operation("Hapus riwayat dan pratinjau impor", "management", null, [pathId, csrf]),
  get: operation(
    "Pratinjau batch, result dan baris bernomor",
    "management",
    null,
    [pathId, ...pagination,
      { name: "sheet", in: "query", schema: { type: "string" }, description: "Nama lembar akademik" },
      { name: "nis", in: "query", schema: { type: "string", maxLength: 100 }, description: "Sebagian atau seluruh NIS" },
      { name: "change", in: "query", schema: { type: "string", enum: ["", "auto", "new", "updated", "unchanged", "error"] } },
    ],
  ),
};
paths["/imports/{id}/errors"] = {
  get: operation("Unduh laporan error CSV", "management", null, [pathId]),
};
paths["/imports/{id}/accounts"] = {
  post: operation("Unduh arsip akun impor (verifikasi ulang)", "management", null, [pathId, csrf]),
};
paths["/imports/{id}/accounts"].post.responses[410] = error;
paths["/imports/{id}/commit"] = {
  post: operation(
    "Commit atomik; 409 bila preview kedaluwarsa atau revisi berubah",
    "management",
    { type: "object" },
    [
      pathId,
      {
        name: "Idempotency-Key",
        in: "header",
        required: true,
        schema: { type: "string", format: "uuid" },
      },
    ],
  ),
};
for (const route of [
  "achievements",
  "extracurricular-memberships",
  "document-links",
]) {
  paths[`/${route}`] = {
    get: operation(`Daftar ${route} milik siswa`, "authenticated", null, [
      ...pagination,
      {
        name: "student_id",
        in: "query",
        schema: { type: "string", format: "uuid" },
      },
    ]),
    post: operation(
      `Tambah ${route}`,
      "management",
      z.toJSONSchema(recordSchemas[route]),
    ),
  };
  paths[`/${route}/{id}`] = {
    put: operation(
      `Ubah ${route}`,
      "management",
      z.toJSONSchema(recordSchemas[route]),
      [pathId],
    ),
    delete: operation(`Hapus ${route}`, "management", { type: "object" }, [
      pathId,
    ]),
  };
}
paths["/achievements/summary"] = {
  get: operation(
    "Jumlah prestasi dan kategori milik siswa; siswa hanya boleh mengakses dirinya",
    "authenticated",
    null,
    [
      {
        name: "student_id",
        in: "query",
        schema: { type: "string", format: "uuid" },
      },
    ],
  ),
};
paths["/achievements"].get.parameters.push(
  {
    name: "type",
    in: "query",
    schema: { type: "string", enum: ["academic", "non-academic"] },
  },
  { name: "category", in: "query", schema: { type: "string", maxLength: 200 } },
);
paths["/analytics/students"].get.parameters.push(
  {
    name: "status",
    in: "query",
    schema: {
      type: "string",
      enum: [
        "Baik",
        "Perlu Dipantau",
        "Perlu Perhatian",
        "incomplete",
        "attention",
      ],
    },
  },
  {
    name: "sort",
    in: "query",
    schema: {
      type: "string",
      enum: ["name", "class_name", "average_score", "attendance_percentage"],
      default: "name",
    },
  },
  {
    name: "order",
    in: "query",
    schema: { type: "string", enum: ["asc", "desc"], default: "asc" },
  },
);
paths["/document-roster/groups"] = {
  get: operation(
    "Kelas siswa aktif per semester atau angkatan alumni beserta jumlahnya",
    "management,teacher",
    null,
    [
      {
        name: "mode",
        in: "query",
        required: true,
        schema: { type: "string", enum: ["active", "graduated"] },
      },
      {
        name: "semester_id",
        in: "query",
        description: "Wajib untuk mode active",
        schema: { type: "string", format: "uuid" },
      },
    ],
  ),
};
paths["/document-roster"] = {
  get: operation(
    "Pilih siswa aktif dalam kelas/semester atau alumni dalam angkatan",
    "management,teacher",
    null,
    [
      ...pagination,
      {
        name: "mode",
        in: "query",
        required: true,
        schema: { type: "string", enum: ["active", "graduated"] },
      },
      {
        name: "semester_id",
        in: "query",
        description: "Wajib untuk mode active",
        schema: { type: "string", format: "uuid" },
      },
      {
        name: "class_id",
        in: "query",
        description: "Wajib untuk mode active",
        schema: { type: "string", format: "uuid" },
      },
      {
        name: "graduation_year",
        in: "query",
        description: "Wajib untuk graduated; tahun 1900–2200 atau unknown",
        schema: { type: "string" },
      },
      {
        name: "search",
        in: "query",
        schema: { type: "string", maxLength: 100 },
      },
      {
        name: "sort",
        in: "query",
        schema: { type: "string", enum: ["name", "nis"], default: "name" },
      },
      {
        name: "order",
        in: "query",
        schema: { type: "string", enum: ["asc", "desc"], default: "asc" },
      },
    ],
  ),
};
const documentType = {
  name: "type",
  in: "path",
  required: true,
  schema: { enum: ["tka", "diploma"] },
};
paths["/document-uploads/{type}/preview"] = {
  post: operation(
    "Cocokkan nama PDF dengan NIS",
    "management",
    {
      type: "object",
      required: ["names"],
      properties: {
        names: { type: "array", maxItems: 500, items: { type: "string" } },
      },
    },
    [documentType],
  ),
};
paths["/document-uploads/{type}"] = {
  post: {
    ...operation("Simpan PDF yang dipilih pada pratinjau", "management", null, [
      documentType,
      csrf,
    ]),
    requestBody: {
      required: true,
      content: {
        "multipart/form-data": {
          schema: {
            type: "object",
            required: ["file", "version"],
            properties: {
              file: { type: "string", format: "binary" },
              version: { type: "string" },
            },
          },
        },
      },
    },
  },
};
paths["/files/{studentId}"] = {
  post: {
    ...operation(
      "Unggah sertifikat privat, maksimal 1 MB",
      "management",
      null,
      [
        csrf,
        {
          name: "studentId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
    ),
    requestBody: fileBody,
  },
};
paths["/files/{id}/url"] = {
  get: operation("URL sementara, maksimal 300 detik", "authenticated", null, [
    pathId,
  ]),
};
paths["/document-links/{id}/open"] = {
  get: operation(
    "Periksa hak akses dan audit pembukaan dokumen",
    "authenticated",
    null,
    [
      pathId,
      {
        name: "download",
        in: "query",
        schema: { type: "string", enum: ["true", "false"], default: "false" },
      },
    ],
  ),
};
paths["/users"] = {
  get: operation("Daftar akun", "management", null, [
    ...pagination,
    {
      name: "role",
      in: "query",
      schema: { enum: ["management", "teacher", "student"] },
    },
    { name: "search", in: "query", schema: { type: "string" } },
  ]),
  post: operation(
    "Buat akun; wajib autentikasi ulang lima menit terakhir",
    "management",
    {
      type: "object",
      required: ["role"],
      oneOf: [
        {
          properties: { role: { const: "student" } },
          required: ["student_id"],
        },
        {
          properties: { role: { enum: ["teacher", "management"] } },
          required: ["username", "name"],
        },
      ],
      properties: {
        username: { type: "string" },
        name: { type: "string" },
        role: { enum: ["management", "teacher", "student"] },
        student_id: { type: ["string", "null"], format: "uuid" },
      },
    },
    [],
  ),
};
paths["/users/{id}"] = {
  delete: operation("Hapus akun (verifikasi ulang)", "management", null, [pathId, csrf]),
  patch: operation(
    "Ubah status akses atau nama tampilan staf",
    "management",
    {
      type: "object",
      oneOf: [{ required: ["active"] }, { required: ["name"] }],
      properties: {
        active: { type: "boolean" },
        name: { type: "string", minLength: 1, maxLength: 200 },
      },
      additionalProperties: false,
    },
    [pathId],
  ),
};
paths["/users/{id}/reset-password"] = {
  post: operation(
    "Reset kata sandi akun guru/siswa",
    "management",
    { type: "object" },
    [pathId],
  ),
};
paths["/audit-logs"] = {
  get: operation("Audit pengelola", "management", null, pagination),
};
documentResponses(paths);
export const specification = {
  openapi: "3.1.0",
  info: {
    title: "SIMONAKA API",
    version: "1.0.0",
    description:
      "Sesi cookie + CSRF. API siswa dibatasi pada student_id sesi. Nilai numerik yang belum tersedia adalah null.",
  },
  servers: [{ url: "/api/v1" }],
  paths,
  components: {
    securitySchemes: {
      session: {
        type: "apiKey",
        in: "cookie",
        name: "__Host-simonaka_session",
      },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              details: { type: "array" },
              request_id: { type: "string" },
            },
          },
        },
      },
    },
  },
};
