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
export async function parseFile(buffer, name, columns) {
  let rows;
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
    await wb.xlsx.load(buffer);
    if (wb.worksheets.length > 10) throw new Error("Maksimal sepuluh sheet.");
    const sheet = wb.getWorksheet("Data");
    if (!sheet) throw new Error("Sheet Data tidak ditemukan.");
    if (sheet.rowCount > 10001 || sheet.columnCount > 100)
      throw new Error("Jumlah baris atau kolom melampaui batas.");
    rows = [];
    sheet.eachRow({ includeEmpty: true }, (row) => {
      const values = [];
      for (let i = 1; i <= Math.max(columns.length, sheet.columnCount); i++) {
        const cell = row.getCell(i);
        if (
          cell.type === ExcelJS.ValueType.Formula ||
          cell.value?.sharedFormula
        )
          throw new Error("Formula pada sheet Data tidak diizinkan.");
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
  } else throw new Error("Hanya CSV dan XLSX yang diterima.");
  if (!rows.length || rows.length > 10001)
    throw new Error("File kosong atau melebihi 10.000 baris.");
  const header = rows.shift().map((v) => String(v).trim());
  if (
    header.length !== columns.length ||
    header.some((v, i) => v !== columns[i])
  )
    throw new Error(`Kolom wajib: ${columns.join(", ")}.`);
  return rows
    .filter((r) => r.some((v) => String(v).trim()))
    .map((r, i) => {
      if (r.length !== header.length)
        throw new Error(`Jumlah kolom baris ${i + 2} tidak sesuai.`);
      return {
        row_number: i + 2,
        data: Object.fromEntries(
          header.map((h, j) => [h, String(r[j] ?? "").trim()]),
        ),
      };
    });
}
if (parentPort) {
  try {
    parentPort.postMessage({
      rows: await parseFile(
        Buffer.from(workerData.buffer),
        workerData.name,
        workerData.columns,
      ),
    });
  } catch (error) {
    parentPort.postMessage({ error: error.message });
  }
}
