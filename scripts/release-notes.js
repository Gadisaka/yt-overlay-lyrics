#!/usr/bin/env node
// Prints the CHANGELOG section for a version: node scripts/release-notes.js 0.2.0
const fs = require("fs");
const ver = process.argv[2];
const text = fs.readFileSync("CHANGELOG.md", "utf8");
const esc = ver.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const m = text.match(new RegExp("^## " + esc + "\\b[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))", "m"));
process.stdout.write((m ? m[1].trim() : `Release v${ver}`) + "\n");
