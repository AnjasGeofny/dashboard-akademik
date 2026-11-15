import { writeFile } from "node:fs/promises";
import { specification } from "../src/openapi.js";
await writeFile(new URL("../../docs/openapi.json", import.meta.url), JSON.stringify(specification,null,2)+"\n");
console.log("docs/openapi.json diperbarui dari kontrak server.");
