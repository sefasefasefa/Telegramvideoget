/**
 * Post-codegen patch: completely rewrites lib/api-zod/src/index.ts.
 *
 * Orval appends barrel exports to the file on every run, which causes
 * TS2308 collisions when generated/api.ts and generated/types/ export
 * the same name (e.g. GetChannelVideosParams). Instead of patching in-place,
 * we fully regenerate the barrel every time to stay idempotent.
 */
import { readFileSync, writeFileSync, readdirSync } from "fs";
import { fileURLToPath } from "url";
import { resolve, dirname } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const apiZodSrc = resolve(__dirname, "../api-zod/src");
const indexPath = resolve(apiZodSrc, "index.ts");
const generatedApiPath = resolve(apiZodSrc, "generated/api.ts");
const generatedTypesDir = resolve(apiZodSrc, "generated/types");

// Step 1: Collect all names exported as consts from generated/api.ts (value exports)
const apiContent = readFileSync(generatedApiPath, "utf8");
const apiValueExports = new Set(
  [...apiContent.matchAll(/^export const (\w+)/gm)].map((m) => m[1])
);

// Step 2: Collect all exported names from generated/types/ individual files
const typeFiles = readdirSync(generatedTypesDir).filter(
  (f) => f.endsWith(".ts") && f !== "index.ts"
);

const allTypeNames = [];
for (const file of typeFiles) {
  const content = readFileSync(resolve(generatedTypesDir, file), "utf8");
  // Match: export type Foo, export interface Foo, export enum Foo, export Foo
  const names = [
    ...content.matchAll(/^export (?:type |interface |enum )?([A-Z]\w+)/gm),
  ].map((m) => m[1]);
  allTypeNames.push(...names);
}

// Step 3: Identify conflicts and non-conflicting types
const conflicts = allTypeNames.filter((name) => apiValueExports.has(name));
const nonConflicting = [...new Set(allTypeNames.filter(
  (name) => !apiValueExports.has(name) && /^[A-Z]/.test(name)
))];

// Step 4: Completely rewrite the barrel file
const typeExportLine =
  nonConflicting.length > 0
    ? `export type { ${nonConflicting.join(", ")} } from "./generated/types";`
    : `// All types from generated/types are already covered by generated/api`;

const newContent = `export * from "./generated/api";\n${typeExportLine}\n`;
writeFileSync(indexPath, newContent);

console.log("✅ Rewrote api-zod/src/index.ts");
if (conflicts.length > 0) {
  console.log(
    `   Skipped (already in generated/api): ${conflicts.join(", ")}`
  );
}
