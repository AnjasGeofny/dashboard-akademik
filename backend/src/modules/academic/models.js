import { z } from "zod";
export const id = z.uuid();
export const text = z.string().trim().min(1).max(200);
const optionalText = z.string().trim().max(200).default("");
export const date = z.iso.date();
export const models = {
  "academic-years": {
    table: "academic_years",
    schema: z
      .object({
        name: z.string().regex(/^\d{4}\/\d{4}$/),
        starts_on: date,
        ends_on: date,
      })
      .strict(),
  },
  semesters: {
    table: "semesters",
    schema: z
      .object({
        academic_year_id: id,
        name: z.enum(["ganjil", "genap"]),
        starts_on: date,
        ends_on: date,
        locked: z.boolean().default(false),
      })
      .strict(),
  },
  classes: {
    table: "classes",
    schema: z
      .object({
        academic_year_id: id,
        code: text,
        name: text,
        grade_level: z.number().int().min(10).max(12),
        homeroom_teacher: z.string().trim().max(200).optional(),
        active: z.boolean().default(true),
      })
      .strict(),
  },
  subjects: {
    table: "subjects",
    schema: z
      .object({
        code: text,
        name: text,
        category: text,
        active: z.boolean().default(true),
      })
      .strict(),
  },
  "class-subjects": {
    table: "class_subjects",
    schema: z
      .object({ class_id: id, semester_id: id, subject_id: id })
      .strict(),
  },
  enrollments: {
    table: "enrollments",
    schema: z
      .object({ student_id: id, semester_id: id, class_id: id })
      .strict(),
  },
  students: {
    table: "students",
    schema: z
      .object({
        nis: z.string().regex(/^\d{1,30}$/),
        nisn: z
          .string()
          .regex(/^\d{1,30}$/)
          .nullable()
          .default(null),
        name: text,
        gender: z.enum(["L", "P"]),
        parent_name: optionalText,
        status: z.enum(["active", "graduated", "inactive"]).default("active"),
        graduation_year: z
          .number()
          .int()
          .min(1900)
          .max(2200)
          .nullable()
          .default(null),
      })
      .strict(),
  },
  extracurriculars: {
    table: "extracurriculars",
    schema: z
      .object({ name: text, active: z.boolean().default(true) })
      .strict(),
  },
};
export function pageQuery(query) {
  return z
    .object({
      page: z.coerce.number().int().min(1).max(100000).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(50),
      search: z.string().max(100).default(""),
    })
    .parse(query);
}
