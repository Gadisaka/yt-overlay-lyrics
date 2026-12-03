#!/usr/bin/env node
// One-command release: bumps version, writes CHANGELOG from git log, commits, tags, pushes.
// Usage: npm run release -- <patch|minor|major> [--no-push]
// Pushing the tag triggers .github/workflows/release.yml, which builds and publishes the release.
const fs = require("fs");
const { execSync } = require("child_process");
const run = (c) => execSync(c, { stdio: "pipe", encoding: "utf8" }).trim();
const die = (msg) => { console.error(msg); process.exit(1); };

const kind = process.argv[2];
const noPush = process.argv.includes("--no-push");
if (!["patch", "minor", "major"].includes(kind)) die("Usage: npm run release -- <patch|minor|major> [--no-push]");
if (run("git status --porcelain")) die("Working tree is not clean. Commit or stash your changes first.");

const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const writeJson = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2) + "\n");

const manifest = readJson("manifest.json");
let [a, b, c] = manifest.version.split(".").map(Number);
if (kind === "major") { a++; b = 0; c = 0; } else if (kind === "minor") { b++; c = 0; } else c++;
const next = `${a}.${b}.${c}`;

let last = "";
try { last = run("git describe --tags --abbrev=0"); } catch (_) {}
const commits = run(`git log ${last ? last + "..HEAD" : ""} --pretty=format:%s`)
  .split("\n")
  .filter((s) => s && !s.startsWith("chore(release)"));
if (!commits.length) die("No new commits since the last release. Nothing to release.");

manifest.version = next;
writeJson("manifest.json", manifest);
const pkg = readJson("package.json");
pkg.version = next;
writeJson("package.json", pkg);

const date = new Date().toISOString().slice(0, 10);
const section = `## ${next} - ${date}\n${commits.map((s) => "- " + s).join("\n")}\n\n`;
const log = fs.readFileSync("CHANGELOG.md", "utf8");
fs.writeFileSync("CHANGELOG.md", log.replace(/^# Changelog\s*\n+/, (h) => h + section));

run("git add manifest.json package.json CHANGELOG.md");
run(`git commit -m "chore(release): v${next}"`);
run(`git tag v${next}`);
console.log(`Released v${next} locally (previous: ${last || "none"}).`);
if (noPush) {
  console.log("Skipped push. Run: git push && git push origin v" + next);
} else {
  run("git push");
  run(`git push origin v${next}`);
  console.log("Pushed. GitHub Actions will build and publish the release.");
}
