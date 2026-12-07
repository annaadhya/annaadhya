/**
 * Self-contained dist assembler for Hostinger managed Node.js hosting.
 *
 * Hostinger runs the deployed app from the OUTPUT DIRECTORY (apps/api/dist):
 * whatever that folder contains at the end of the build is the entire runtime.
 * tsc output alone (launcher + dist/src/**) cannot boot there - the compiled
 * bootstrap requires @nestjs/*, firebase-admin, @annaadhya/* etc., and none of
 * that resolves inside dist. This mirrors the storefront's working shape:
 * Next standalone ships its own node_modules, so we ship ours too.
 *
 * How: `pnpm deploy --prod` materializes a pruned, flat, real-file
 * node_modules (workspace packages packed in, no symlinks) into a temp dir;
 * we move that node_modules into dist and remove the temp. Result:
 *
 *   apps/api/dist/main.js          (launcher: require("./src/boot.js"))
 *   apps/api/dist/boot.js          (launcher twin for the entry variant)
 *   apps/api/dist/src/main.js      (launcher twin for the entry variant)
 *   apps/api/dist/src/**           (compiled bootstrap)
 *   apps/api/dist/node_modules/**  (prod deps, hoisted real files)
 *   apps/api/dist/package.json     (runtime manifest, entry = src/boot.js)
 *   apps/api/dist/package-lock.json (npm ci/install no-op insurance)
 *
 * After assembly it reclaims build-side disk (per-build pnpm store cache)
 * BEFORE the platform's publish/copy phase starts - on a quota'd shared
 * account the publish copy is the suspected truncation point.
 *
 * Skipped on Vercel (its pipeline bundles its own entrypoint via
 * .generated-main.js) or when ASSEMBLE_DIST=0. Runs after tsc +
 * emit-dist-main via the package build script.
 */
import { cpSync, existsSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const apiDir = resolve(scriptDir, "..");
const dist = join(apiDir, "dist");
const repoRoot = resolve(apiDir, "..", "..");
const tmp = join(repoRoot, ".api-deploy-tmp");

if (process.env.VERCEL || process.env.ASSEMBLE_DIST === "0") {
  console.log("[assemble-dist] skipped (Vercel pipeline or ASSEMBLE_DIST=0)");
  process.exit(0);
}

if (!existsSync(join(dist, "src", "boot.js"))) {
  console.error("[assemble-dist] dist/src/boot.js missing - run tsc first");
  process.exit(1);
}

rmSync(tmp, { recursive: true, force: true });

console.log(
  `[assemble-dist] pnpm deploy --prod -> ${tmp} (installs pruned prod deps; ~30-60s)`,
);
const res = spawnSync(
  "pnpm",
  ["--filter", "@annaadhya/api", "deploy", "--prod", tmp],
  { cwd: repoRoot, stdio: "inherit" },
);
if (res.status !== 0) {
  console.error("[assemble-dist] pnpm deploy failed");
  process.exit(res.status ?? 1);
}

const srcNodeModules = join(tmp, "node_modules");
if (!existsSync(srcNodeModules)) {
  console.error("[assemble-dist] deploy produced no node_modules");
  process.exit(1);
}

rmSync(join(dist, "node_modules"), { recursive: true, force: true });
try {
  renameSync(srcNodeModules, join(dist, "node_modules"));
} catch {
  cpSync(srcNodeModules, join(dist, "node_modules"), { recursive: true });
  rmSync(srcNodeModules, { recursive: true, force: true });
}
rmSync(tmp, { recursive: true, force: true });

// Sanitize for the platform copy. pnpm deploy materializes top-level packages
// as real dirs but leaves (a) a vestigial .pnpm virtual store and (b) .bin
// symlink shims. The virtual store is dead weight (top level is flat real
// files, verified by a zero-symlink census outside .bin), and .bin shims are
// CLI launchers nothing requires at runtime. Strip both so the tree is 100%
// real files - it survives any copy semantics (preserving or dereferencing).
const nm = join(dist, "node_modules");
rmSync(join(nm, ".pnpm"), { recursive: true, force: true });
let sanitized = 0;
  (function walk(d) {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.name === ".bin" && e.isDirectory()) {
        rmSync(p, { recursive: true, force: true });
        sanitized++;
      } else if (e.isSymbolicLink()) {
        rmSync(p, { force: true });
        sanitized++;
      } else if (e.isDirectory()) {
        walk(p);
      }
    }
  })(nm);

let symlinks = 0;
(function walk(d) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    if (e.isSymbolicLink()) symlinks++;
    else if (e.isDirectory()) walk(join(d, e.name));
  }
})(nm);
if (symlinks > 0) {
  console.error(`[assemble-dist] ${symlinks} symlinks survived sanitization`);
  process.exit(1);
}

// Size insurance for the platform's deploy copy: strip files no runtime
// require() can reach - docs, source maps, license/author texts, VCS metadata,
// plus the node-prune-style safe set (test/ coverage/ editor dirs, tsbuildinfo
// patches). Keeps code, JSON (schemas/configs), and .d.ts type declarations
// untouched. Every byte/file removed shortens the deploy copy step, which is
// the suspected truncation point (deploy gap scales with output size).
const PRUNE_DIRS = new Set([
  ".github", "test", "tests", "__tests__", "example", "examples",
  "docs", "doc", "coverage", ".nyc_output", ".vscode", ".idea",
]);
// v15 FIX (admin reports 500 regression): the plain dir-name prune above used
// to delete exceljs's RUNTIME code — its workbook engine ships under
// lib/doc/, and "doc" was in this set. Every admin Excel export then 500'd in
// production ("Cannot find module './doc/workbook'") while the whole test
// suite stayed green, because tests resolve exceljs from the unpruned
// workspace tree, not from this assembled dist. Directories in the set are
// now pruned ONLY when their subtree holds nothing Node's require()/import()
// can load (.js/.cjs/.mjs/.node/.wasm/.json) — pure-documentation dirs still
// shrink the deploy copy, but runtime code in an unusually named directory
// can never be deleted again. PRUNE_FILES needs no such guard: none of its
// extensions (.md/.map/.d.ts/.ts/.yml/…) are resolvable require() targets.
// v14 file-set note: also strips TypeScript sources shipped by packages
// (.ts/.tsx/.cts/.mts - runtime Node never reads them; verified no
// package.json main points to .ts), CI/config noise and repo meta files.
const PRUNE_FILES = /\.md$|\.map$|\.d\.ts$|\.tsbuildinfo$|\.patch$|\.tgz$|^LICENSE|^AUTHORS|^\.eslintrc|^\.prettierrc|^\.babelrc|^\.jshintrc|\.npmignore$|\.tsx?$|\.cts$|\.mts$|\.nycrc$|\.editorconfig$|\.ya?ml$|\.flow$|^CONTRIBUTING|^CHANGELOG/i;
const RUNTIME_HINT_RE = /\.(?:js|cjs|mjs|node|wasm|json)$/i;
function subtreeHasRuntimeFile(dir) {
  const stack = [dir];
  while (stack.length > 0) {
    const cur = stack.pop();
    let entries;
    try {
      entries = readdirSync(cur, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (e.isSymbolicLink()) continue; // sanitize pass already removed all symlinks
      if (e.isFile() && RUNTIME_HINT_RE.test(e.name)) return true;
      if (e.isDirectory()) stack.push(join(cur, e.name));
    }
  }
  return false;
}
let pruned = 0;
(function walk(d) {
  let entries;
  try {
    entries = readdirSync(d, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const p = join(d, e.name);
    if (e.isDirectory()) {
      if (PRUNE_DIRS.has(e.name) && !subtreeHasRuntimeFile(p)) {
        rmSync(p, { recursive: true, force: true });
        pruned++;
        continue;
      }
      walk(p);
    } else if (PRUNE_FILES.test(e.name)) {
      rmSync(p, { force: true });
      pruned++;
    }
  }
})(nm);

// ---- Lazy-dependency smoke check (admin reports regression guard) ----
// ReportsService lazily requires exceljs on the first export. When the prune
// above broke it, the build still succeeded and only the deployed feature
// 500'd. Requiring the dep from the assembled tree turns that class of
// breakage into a loud build failure on the platform instead.
const smoke = spawnSync(
  process.execPath,
  ["-e", "require('exceljs'); process.stdout.write('exceljs-ok')"],
  { cwd: dist, encoding: "utf8", timeout: 60000 },
);
if (smoke.status !== 0 || !(smoke.stdout || "").includes("exceljs-ok")) {
  console.error(
    `[assemble-dist] exceljs smoke check FAILED against dist/node_modules — ` +
      `the assembled runtime cannot load Excel exports:\n${smoke.stderr || smoke.stdout}`,
  );
  process.exit(1);
}
console.log("[assemble-dist] exceljs smoke check passed (require from dist/node_modules)");

console.log(
  `[assemble-dist] dist/node_modules: ${readdirSync(nm).length} top-level entries, ` +
    `${sanitized} .bin/symlink artifacts stripped, ${symlinks} symlinks left, ` +
    `${pruned} doc/map/license files pruned`,
);

// Runtime manifest inside the output dir: Hostinger's NestJS preset resolves
// the entry file relative to the OUTPUT directory, and the platform's own
// deploy diagnosis for this repo prescribes entry = src/boot.js (the compiled
// bootstrap lives at dist/src/boot.js because tsc's rootDir spans the
// workspace). main/boot.js launchers stay byte-equivalent entries, so every
// startup convention boots: Entry File src/boot.js (panel, prescribed),
// Entry File main.js (NestJS docs default), node src/boot.js, node main.js,
// npm/node start, node . (main field). No "type" surprises: explicit CJS.
writeFileSync(
  join(dist, "package.json"),
  JSON.stringify(
    {
      name: "annaadhya-api-runtime",
      version: "0.1.0",
      private: true,
      type: "commonjs",
      main: "src/boot.js",
      scripts: {
        start: "node src/boot.js",
        "start:main": "node main.js",
      },
      annaadhya: {
        entryCandidates: ["src/boot.js", "main.js", "boot.js", "src/main.js"],
        build: "v14-publish-hygiene",
      },
    },
    null,
    2,
  ) + "\n",
);

// npm-compat lockfile: some managed pipelines run `npm ci`/`npm install` inside
// the published output dir before starting the app; without a lockfile npm ci
// fails fast ("EUSAGE") and surfaces only as the opaque deploy failure. With a
// zero-dependency manifest an empty v3 lockfile satisfies npm ci AND npm
// install as an instant no-op. Harmless for every other startup path.
writeFileSync(
  join(dist, "package-lock.json"),
  JSON.stringify(
    {
      name: "annaadhya-api-runtime",
      version: "0.1.0",
      lockfileVersion: 3,
      requires: true,
      packages: { "": { name: "annaadhya-api-runtime", version: "0.1.0", license: "UNLICENSED" } },
    },
    null,
    2,
  ) + "\n",
);

// ---- Pre-publish disk reclaim (Hostinger build environment) ----
// The publish/copy phase starts with the build workspace still fully
// populated: root node_modules (913 packages) PLUS the per-build
// content-addressable pnpm store under .../hbuilds/cache/<build-id>/.
// Every dependency is already materialized as real files inside
// dist/node_modules, so the store is dead weight - and on a quota'd shared
// account a publish copy needing another ~120M / ~11k files can hit EDQUOT
// after accumulated failed builds, showing up only as "Deployment failed
// unexpectedly". Delete exactly this build's cache dir (double-guarded:
// path must contain hbuilds/cache/<id>/pnpm-store/..., deleting only up to
// <build-id>). Never fatal.
function duBytes(p) {
  const r = spawnSync("du", ["-sk", p], { encoding: "utf8" });
  return r.status === 0 ? Number(r.stdout.trim().split(/\s+/)[0]) * 1024 : 0;
}
try {
  const storeRes = spawnSync("pnpm", ["store", "path"], { cwd: repoRoot, encoding: "utf8" });
  const storePath = (storeRes.stdout || "").trim();
  const segments = storePath ? storePath.split(/[\\/]+/).filter(Boolean) : [];
  const cacheIdx = segments.lastIndexOf("cache");
  if (
    storeRes.status === 0 &&
    cacheIdx >= 1 &&
    segments[cacheIdx - 1] === "hbuilds" &&
    segments.length >= cacheIdx + 3
  ) {
    const buildCacheDir = segments.slice(0, cacheIdx + 2).join("/");
    const freed = duBytes(buildCacheDir);
    rmSync(buildCacheDir, { recursive: true, force: true });
    console.log(
      `[assemble-dist] pre-publish reclaim: removed build pnpm store ${buildCacheDir}` +
        (freed ? ` (${(freed / 1024 / 1024).toFixed(0)}M freed)` : ""),
    );
  } else if (storePath) {
    console.log(`[assemble-dist] pnpm store ${storePath} kept (not a platform build cache)`);
  }
} catch (err) {
  console.log(`[assemble-dist] pre-publish reclaim skipped: ${err instanceof Error ? err.message : err}`);
}

try {
  const du = spawnSync("du", ["-sh", dist], { encoding: "utf8" });
  if (du.status === 0) console.log(`[assemble-dist] dist size: ${du.stdout.trim().split(/\s+/)[0]}`);
} catch {
  // du unavailable - skip
}

console.log("[assemble-dist] done - dist is self-contained (main.js + boot.js + src/ + node_modules/ + package.json)");
