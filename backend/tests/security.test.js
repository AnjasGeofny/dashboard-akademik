import JSZip from "jszip";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  same,
  hashPassword,
  verifyPassword,
} from "../src/modules/auth/crypto.js";
import { parseFile, inspectZip } from "../src/modules/imports/parse-worker.js";
import { safeCell } from "../src/modules/imports/templates.js";
import {
  driveFileId,
  normalizeFile,
} from "../src/modules/student-records/files.js";
import ExcelJS from "exceljs";
import sharp from "sharp";
test("Argon2id memeriksa kata sandi akun", async () => {
  const hash = await hashPassword("kata sandi pengujian panjang");
  assert.ok(await verifyPassword(hash, "kata sandi pengujian panjang"));
  assert.equal(await verifyPassword(hash, "salah"), false);
  assert.equal(same("é", "a"), false);
});
test("CSV mempertahankan NIS nol awal, nol, dan sel kosong", async () => {
  const rows = await parseFile(
    Buffer.from("nis,nilai\n00123,0\n00124,\n"),
    "nilai.csv",
    ["nis", "nilai"],
  );
  assert.equal(rows[0].data.nis, "00123");
  assert.equal(rows[0].data.nilai, "0");
  assert.equal(rows[1].data.nilai, "");
  await assert.rejects(
    parseFile(Buffer.from("nama,nilai\nx,1"), "x.csv", ["nis", "nilai"]),
  );
  assert.equal(safeCell('=HYPERLINK("x")'), '\'=HYPERLINK("x")');
});
test("XLSX menolak formula dan jenis palsu", async () => {
  const wb = new ExcelJS.Workbook(),
    sheet = wb.addWorksheet("Data");
  sheet.addRow(["nis", "nilai"]);
  sheet.addRow(["00123", { formula: "1+1", result: 2 }]);
  await assert.rejects(
    parseFile(Buffer.from(await wb.xlsx.writeBuffer()), "x.xlsx", [
      "nis",
      "nilai",
    ]),
    /Formula/,
  );
  await assert.rejects(
    parseFile(Buffer.from("not a zip"), "x.xlsx", ["nis", "nilai"]),
  );
  await assert.rejects(parseFile(Buffer.from("x"), "x.xls", ["nis", "nilai"]));
});
test("Drive menolak domain palsu dan berkas menguji signature", async () => {
  assert.equal(
    driveFileId("https://drive.google.com.evil.test/file/d/1234567890/view"),
    null,
  );
  assert.equal(
    driveFileId("http://drive.google.com/file/d/1234567890/view"),
    null,
  );
  assert.equal(
    driveFileId("https://drive.google.com/file/d/1234567890/view"),
    "1234567890",
  );
  await assert.rejects(
    normalizeFile({
      originalname: "x.pdf",
      mimetype: "application/pdf",
      buffer: Buffer.from("<script>bad</script>"),
    }),
  );
  const png = await sharp({
    create: { width: 10, height: 10, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  const normalized = await normalizeFile({
    originalname: "x.png",
    mimetype: "image/png",
    buffer: png,
  });
  assert.equal(normalized.mime, "image/png");
  await assert.rejects(
    normalizeFile({
      originalname: "x.jpg",
      mimetype: "image/jpeg",
      buffer: png,
    }),
  );
});
test("Batas spreadsheet menolak ekstraksi besar, terlalu banyak sheet dan baris", async () => {
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet("Data").addRows([
    ["nis", "nilai"],
    ["00123", 10],
  ]);
  const oversized = Buffer.from(await wb.xlsx.writeBuffer());
  const central = oversized.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
  assert.ok(central >= 0);
  oversized.writeUInt32LE(51 * 1024 * 1024, central + 24);
  await assert.rejects(inspectZip(oversized), /terlalu besar/);
  for (let i = 0; i < 10; i++) wb.addWorksheet(`Sheet${i}`);
  await assert.rejects(
    parseFile(Buffer.from(await wb.xlsx.writeBuffer()), "x.xlsx", [
      "nis",
      "nilai",
    ]),
    /sepuluh/,
  );
  await assert.rejects(
    parseFile(
      Buffer.from("nis,nilai\n" + "00123,10\n".repeat(10001)),
      "x.csv",
      ["nis", "nilai"],
    ),
    /10.000/,
  );
});

test("Workbook dengan prefiks SpreadsheetML membaca nilai dan NIS", async () => {
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet("Data").addRows([
    ["nis", "nilai"],
    ["00123", 0],
  ]);
  const zip = await JSZip.loadAsync(await wb.xlsx.writeBuffer());
  for (const name of [
    "xl/workbook.xml",
    "xl/sharedStrings.xml",
    "xl/worksheets/sheet1.xml",
  ]) {
    const xml = await zip.file(name).async("string");
    zip.file(
      name,
      xml
        .replace(/<(\/?)([a-zA-Z]+)(?=[\s/>])/g, "<$1x:$2")
        .replace(
          'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',
          'xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',
        ),
    );
  }
  const rows = await parseFile(
    await zip.generateAsync({ type: "nodebuffer" }),
    "Nilai.xlsx",
    ["nis", "nilai"],
  );
  assert.deepEqual(rows[0].data, { nis: "00123", nilai: "0" });
});
