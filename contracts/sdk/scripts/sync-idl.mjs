// Copies the generated IDL from the repository root into the SDK.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../../idl");
const out = resolve(here, "../src/idl");
mkdirSync(out, { recursive: true });
for (const file of ["kin.json", "kin.ts"]) copyFileSync(resolve(root, file), resolve(out, file));
console.log(`IDL copied from ${root}`);
