import { readFile, readdir } from "node:fs/promises";
const dir = new URL("../../frontend/dist/assets/", import.meta.url);
for (const file of await readdir(dir)) {
  if (!file.endsWith(".js")) continue;
  const source = await readFile(new URL(file,dir),"utf8");
  if (/admin123|pengelola123|studentAccounts|managementUsers|teacherUsers|localStorage|sessionStorage/.test(source))
    throw new Error(`Data demo atau penyimpanan browser ditemukan di ${file}`);
}
console.log("Bundle aktif tidak berisi akun demo atau penyimpanan data browser.");
