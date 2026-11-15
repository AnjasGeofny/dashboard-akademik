import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { createTotp } from "../src/modules/auth/crypto.js";
const origin = process.env.SMOKE_ORIGIN || "http://127.0.0.1:3010";
if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname))
  throw new Error("Smoke ini hanya untuk layanan lokal dengan data sintetis.");
const output = path.resolve(".local/browser-backend");
await mkdir(output, { recursive: true });
const browser =
  process.env.CHROME_PATH ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const proc = spawn(
  browser,
  [
    "--headless=new",
    "--disable-gpu",
    "--in-process-gpu",
    ...(process.env.CHROME_NO_SANDBOX === "1" ? ["--no-sandbox"] : []),
    "--remote-debugging-port=9334",
    `--user-data-dir=${output}/profile-${randomUUID()}`,
    "--no-first-run",
    "about:blank",
  ],
  { windowsHide: true, stdio: "ignore" },
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50; i++) {
  try {
    target = (await (await fetch("http://127.0.0.1:9334/json")).json()).find(
      (t) => t.type === "page",
    );
    if (target) break;
  } catch {}
  await sleep(200);
}
if (!target) throw new Error("Chrome tidak tersedia.");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let seq = 0;
const callbacks = new Map(),
  errors = [];
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.method === "Runtime.exceptionThrown")
    errors.push(m.params.exceptionDetails.text);
  if (m.id) {
    callbacks.get(m.id)?.(m);
    callbacks.delete(m.id);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(
      () => reject(new Error(`CDP timeout ${method}`)),
      20000,
    );
    callbacks.set(id, (result) => {
      clearTimeout(timer);
      resolve(result);
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
const run = async (expression) => {
  const r = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (r.result.exceptionDetails)
    throw new Error(
      r.result.exceptionDetails.exception?.description ||
        r.result.exceptionDetails.text,
    );
  return r.result.result.value;
};
async function until(expression) {
  for (let i = 0; i < 50; i++) {
    if (await run(expression)) return;
    await sleep(150);
  }
  throw new Error(
    `Tidak terpenuhi: ${expression}; ${await run("document.body.innerText.slice(0,700)")}`,
  );
}
async function click(text) {
  await run(
    `(()=>{const e=[...document.querySelectorAll('button,a')].find(e=>e.textContent.trim()===${JSON.stringify(text)});if(!e)throw Error('Kontrol tidak ditemukan');e.click();})()`,
  );
  await sleep(200);
}
async function fill(selector, value) {
  await run(
    `(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Input tidak ditemukan');const set=Object.getOwnPropertyDescriptor(e instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set;set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event(e instanceof HTMLSelectElement?'change':'input',{bubbles:true}));})()`,
  );
}
async function dimensions() {
  for (const width of [360, 768, 1440]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await sleep(150);
    if (!(await run("document.documentElement.scrollWidth<=innerWidth")))
      throw new Error(`Overflow ${width}`);
    if (width === 360) {
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(`${output}/mobile.png`, Buffer.from(shot.result.data,"base64"));
    }
  }
}
try {
  await send("Runtime.enable");
  for (const username of ["admin_uji", "guru_uji", "00123"]) {
    await send("Page.navigate", { url: `${origin}/login` });
    await until('!!document.querySelector("#login-username")');
    await fill("#login-username", username);
    await fill("#login-password", "Pengujian SIMONAKA 2026!");
    await click("Masuk");
    if (username === "admin_uji") {
      await until('!!document.querySelector("input[name=code]")');
      await until('!!document.querySelector("code")');
      const secret = await run('document.querySelector("code").textContent');
      await fill("input[name=code]", createTotp(username, secret).generate());
      await click("Verifikasi");
      await until('document.body.innerText.includes("Simpan kode pemulihan")');
      await click("Saya sudah menyimpan kode");
    }
    await until('!!document.querySelector("#main-content")');
    await dimensions();
    if (username !== "00123") {
      await click("Monitoring Siswa");
      await until('document.body.innerText.includes("Monitoring siswa")');
      await run(
        `(()=>{const s=[...document.querySelectorAll('select')].find(e=>[...e.options].some(o=>o.text==='ganjil'));s.value=[...s.options].find(o=>o.text==='ganjil').value;s.dispatchEvent(new Event('change',{bubbles:true}));})()`,
      );
      await until('document.body.innerText.includes("Siswa Uji")');
      await click("Lihat");
    }
    await until('document.body.innerText.includes("Dashboard siswa")');
    if (username !== "00123") {
      await until('!!document.querySelector("rect.bar")');
      await run(
        `document.querySelector('rect.bar').dispatchEvent(new MouseEvent('mouseenter',{bubbles:true}))`,
      );
      await until(
        `document.querySelector('.d3-tooltip.visible')?.textContent.includes('<img src=x onerror=alert(1)>')`,
      );
      if (await run("!!document.querySelector('.d3-tooltip img')"))
        throw new Error("Tooltip mem-parsing HTML impor");
    }
    await dimensions();
    await run(`document.querySelector('a[href="/achievements"]').click()`);
    await until(
      'document.body.innerText.includes("Prestasi dan ekstrakurikuler siswa")',
    );
    if (username !== "00123") {
      await until('document.body.innerText.includes("Siswa Uji")');
      await click("Lihat");
    }
    await click("Ekstrakurikuler");
    if (username === "admin_uji") {
      await until(
        'document.body.innerText.includes("Belum ada data yang sesuai")',
      );
      await click("Tambah keikutsertaan");
      await until(
        'document.querySelector("select[name=extracurricular_id]")?.options.length>1',
      );
      await fill(
        "select[name=extracurricular_id]",
        await run(
          'document.querySelector("select[name=extracurricular_id]").options[1].value',
        ),
      );
      await fill(
        "select[name=academic_year_id]",
        await run(
          'document.querySelector("select[name=academic_year_id]").options[1].value',
        ),
      );
      await click("Simpan");
      await until('document.body.innerText.includes("Catatan tersimpan")');
      await click("Ubah");
      await fill("input[name=role]", "Ketua");
      await click("Simpan");
    }
    await until(
      'document.querySelector("table")?.textContent.includes("Pramuka")',
    );
    await until(
      'document.querySelector("table")?.textContent.includes("Ketua")',
    );
    await dimensions();
    if (username === "admin_uji") {
      await run(`document.querySelector('a[href="/data-management"]').click()`);
      await until('document.body.innerText.includes("Pengelolaan data")');
      await click("Data master");
      await until('document.body.innerText.includes("Jenis data master")');
      await dimensions();
      await click("Tambah tahun ajaran");
      await until('document.body.innerText.includes("Tanggal mulai")');
      await click("Batal");
      await click("Impor CSV/Excel");
      const csvPath = path.join(output, "nilai.csv");
      await writeFile(
        csvPath,
        "nis,tahun_ajaran,semester,kode_kelas,kode_mapel,nilai\n00123,2025/2026,ganjil,X-1,MAT,86\n",
      );
      const dom = await send("DOM.getDocument");
      const input = await send("DOM.querySelector", {
        nodeId: dom.result.root.nodeId,
        selector: "input[type=file]",
      });
      await send("DOM.setFileInputFiles", {
        nodeId: input.result.nodeId,
        files: [csvPath],
      });
      await click("Unggah dan validasi");
      await until(
        'document.body.innerText.includes("Konfirmasi simpan seluruh data")',
      );
      await click("Konfirmasi simpan seluruh data");
      await until(
        'document.body.innerText.includes("Impor tersimpan di server")',
      );
      await click("Akun dan keamanan");
      await until(
        'document.body.innerText.includes("Verifikasi untuk mengelola akun")',
      );
      await dimensions();
    }
    const shot = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(
      `${output}/${username}.png`,
      Buffer.from(shot.result.data, "base64"),
    );
    await run(
      `document.querySelector('button[aria-label*="Keluar"],button[title*="Keluar"]')?.click()`,
    );
    // Logout melalui API tetap memakai cookie dan CSRF yang sama dengan aplikasi.
    await run(
      `(async()=>{const {csrf_token}=await(await fetch('/api/v1/auth/csrf')).json();await fetch('/api/v1/auth/logout',{method:'POST',headers:{'X-CSRF-Token':csrf_token}});})()`,
    );
    console.log(
      `PASS browser ${username}: login, navigasi, tab, viewport 360/768/1440`,
    );
  }
  if (errors.length) throw new Error(errors.join("; "));
  console.log("PASS tidak ada exception browser");
} finally {
  await send("Browser.close").catch(() => {});
  ws.close();
  proc.kill();
}
