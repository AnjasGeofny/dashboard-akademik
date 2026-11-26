import JSZip from "jszip";
import { SaxesParser } from "saxes";
import { academicSheets } from "./templates.js";
import { parentPort, workerData } from "node:worker_threads";
import Papa from "papaparse";
import ExcelJS from "exceljs";
import yauzl from "yauzl";
export async function inspectZip(buffer) {
  return new Promise((resolve, reject) =>
    yauzl.fromBuffer(
      buffer,
      { lazyEntries: true, validateEntrySizes: true },
      (error, zip) => {
        if (error) return reject(new Error("Struktur XLSX tidak valid."));
        let total = 0,
          count = 0;
        zip.on("error", reject);
        zip.on("end", resolve);
        zip.on("entry", (entry) => {
          total += entry.uncompressedSize;
          count++;
          if (
            total > 50 * 1024 * 1024 ||
            count > 2000 ||
            entry.generalPurposeBitFlag & 1 ||
            /vbaProject|externalLinks|\.bin$/i.test(entry.fileName)
          ) {
            zip.close();
            return reject(
              new Error(
                "XLSX terlalu besar, terenkripsi, atau mengandung macro/tautan eksternal.",
              ),
            );
          }
          zip.openReadStream(entry, (err, stream) => {
            if (err) {
              zip.close();
              return reject(err);
            }
            let actual = 0;
            stream.on("data", (chunk) => {
              actual += chunk.length;
              if (
                actual > entry.uncompressedSize ||
                actual > 50 * 1024 * 1024
              ) {
                stream.destroy(new Error("Ukuran ekstraksi melampaui batas."));
                zip.close();
              }
            });
            stream.on("error", reject);
            stream.on("end", () => zip.readEntry());
          });
        });
        zip.readEntry();
      },
    ),
  );
}
export async function parseFile(buffer, name, columns, kind) {
  let rows;
  if (kind === "academic" && !name.toLowerCase().endsWith(".xlsx"))
    throw new Error("Gunakan template akademik XLSX.");
  if (name.toLowerCase().endsWith(".csv")) {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    if (text.includes("\0")) throw new Error("CSV harus berupa teks UTF-8.");
    const parsed = Papa.parse(text.replace(/^\uFEFF/, ""), {
      delimiter: ",",
      skipEmptyLines: "greedy",
    });
    if (parsed.errors.length) throw new Error("Struktur CSV tidak valid.");
    rows = parsed.data;
  } else if (name.toLowerCase().endsWith(".xlsx")) {
    if (buffer[0] !== 0x50 || buffer[1] !== 0x4b)
      throw new Error("Isi berkas bukan XLSX.");
    await inspectZip(buffer);
    const wb = new ExcelJS.Workbook();
    await loadWorkbook(wb, buffer);
    if (wb.worksheets.length > 10) throw new Error("Maksimal sepuluh sheet.");
    if (kind === "academic") {
      const info = wb.getWorksheet("Petunjuk");
      const year = info?.getCell("B1").text.trim();
      const semester = info?.getCell("B2").text.trim();
      if (
        !/^\d{4}\/\d{4}$/.test(year) ||
        !["ganjil", "genap"].includes(semester)
      )
        throw new Error("Periode pada sheet Petunjuk tidak valid.");
      for (const sheet of wb.worksheets) {
        if (
          !Object.hasOwn(academicSheets, sheet.name) &&
          !["Petunjuk", "Referensi"].includes(sheet.name)
        )
          throw new Error(
            "Sheet tidak dikenali: " +
              sheet.name +
              ". Gunakan nama sheet pada template.",
          );
      }
      const combined = [];
      for (const [name, headers] of Object.entries(academicSheets)) {
        const sheet = wb.getWorksheet(name);
        if (!sheet || !sheet.rowCount) continue;
        try {
          for (const row of records(sheetValues(sheet, headers), headers)) {
            combined.push({
              row_number: combined.length + 1,
              data: {
                ...row.data,
                sheet: name,
                baris: row.row_number,
                tahun_ajaran: year,
                semester,
              },
            });
          }
        } catch (e) {
          throw new Error(name + " - " + e.message);
        }
      }
      if (combined.length > 10000)
        throw new Error("Maksimal 10.000 baris per file.");
      return combined;
    }
    const sheet = wb.getWorksheet("Data");
    if (!sheet) throw new Error("Sheet Data tidak ditemukan.");
    rows = sheetValues(sheet, columns);
  } else throw new Error("Hanya CSV dan XLSX yang diterima.");
  return records(rows, columns);
}
function records(rows, columns) {
  if (!rows.length || rows.length > 10001)
    throw new Error("File kosong atau melebihi 10.000 baris.");
  const header = rows.shift().map((v) => String(v).trim());
  if (
    header.length !== columns.length ||
    header.some((v, i) => v !== columns[i])
  )
    throw new Error(`Kolom wajib: ${columns.join(", ")}.`);
  return rows

    .map((r, i) => {
      if (r.length !== header.length)
        throw new Error(`Jumlah kolom baris ${i + 2} tidak sesuai.`);
      return {
        row_number: i + 2,
        data: Object.fromEntries(
          header.map((h, j) => [h, String(r[j] ?? "").trim()]),
        ),
      };
    })
    .filter((r) => Object.values(r.data).some(Boolean));
}
if (parentPort) {
  try {
    parentPort.postMessage({
      rows: await parseFile(
        Buffer.from(workerData.buffer),
        workerData.name,
        workerData.columns,
        workerData.kind,
      ),
    });
  } catch (error) {
    parentPort.postMessage({ error: error.message });
  }
}

function sheetValues(sheet, columns) {
  if (sheet.rowCount > 10001 || sheet.columnCount > 100)
    throw new Error("Jumlah baris atau kolom melampaui batas.");
  const rows = [];
  const width = Math.max(columns.length, sheet.columnCount);
  sheet.eachRow({ includeEmpty: true }, (row) => {
    const values = [];
    for (let i = 1; i <= width; i++) {
      const cell = row.getCell(i);
      if (cell.type === ExcelJS.ValueType.Formula || cell.value?.sharedFormula)
        throw new Error(
          "Formula tidak diizinkan pada " +
            sheet.name +
            " baris " +
            row.number +
            ".",
        );
      if (
        cell.value &&
        typeof cell.value === "object" &&
        !(cell.value instanceof Date) &&
        !cell.value.richText
      )
        throw new Error("Sel harus berisi teks atau angka, bukan tautan.");
      values.push(cell.text.trim());
    }
    rows.push(values);
  });
  return rows;
}

async function loadWorkbook(workbook, buffer) {
  try {
    await workbook.xlsx.load(buffer);
    if (workbook.worksheets.length) return;
  } catch {}
  const zip = await JSZip.loadAsync(buffer);
  const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const escape = (value) =>
    value
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  for (const file of zip.file(/^xl\/.*\.xml$/)) {
    const xml = await file.async("string");
    const parser = new SaxesParser({ xmlns: true });
    const parts = [];
    let changed = false;
    function tag(node) {
      if (node.uri === main && node.prefix) {
        changed = true;
        return node.local;
      }
      return node.name;
    }
    parser.on("doctype", () => {
      throw new Error("Deklarasi XML tidak didukung.");
    });
    parser.on("opentag", (node) => {
      parts.push("<" + tag(node));
      for (const attr of Object.values(node.attributes))
        parts.push(" " + attr.name + '="' + escape(attr.value) + '"');
      parts.push(">");
    });
    parser.on("closetag", (node) => parts.push("</" + tag(node) + ">"));
    parser.on("text", (t) => parts.push(escape(t)));
    parser.on("cdata", (t) => parts.push(escape(t)));
    parser.write(xml).close();
    if (changed) zip.file(file.name, parts.join(""));
  }
  try {
    await workbook.xlsx.load(await zip.generateAsync({ type: "nodebuffer" }));
  } catch {
    throw new Error("Struktur workbook XLSX tidak dapat dibaca.");
  }
}
