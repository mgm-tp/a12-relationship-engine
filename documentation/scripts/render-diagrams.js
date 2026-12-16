// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { execSync } from "node:child_process";
import { globSync, statSync, mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const docRoot = resolve(__dirname, "..");
const diagramDir = resolve(docRoot, "relationship/src/assets/diagrams");
const outputDir = resolve(docRoot, "relationship/src/assets/images/new-architecture");
const targetDir = resolve(docRoot, "target");

mkdirSync(outputDir, { recursive: true });
mkdirSync(targetDir, { recursive: true });

const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");

const puppeteerConfig = resolve(targetDir, "puppeteer-config.json");
const newPath = chromium.executablePath();
let needsWrite = true;

if (existsSync(puppeteerConfig)) {
	try {
		const existing = JSON.parse(readFileSync(puppeteerConfig, "utf-8"));
		needsWrite = existing.executablePath !== newPath || !existing.args;
	} catch {
		needsWrite = true; // malformed file — overwrite
	}
}

if (needsWrite) {
	// Chromium refuses to start as root (CI containers) unless the sandbox is off.
	writeFileSync(puppeteerConfig, JSON.stringify({ executablePath: newPath, args: ["--no-sandbox"] }));
}

const mmdFiles = globSync(resolve(diagramDir, "*.mmd"));

for (const input of mmdFiles) {
	const name = basename(input, ".mmd");
	const output = resolve(outputDir, `${name}.png`);

	if (isUpToDate(input, output)) {
		console.log(`Skipping ${name} (up to date)`);
		continue;
	}

	console.log(`Rendering ${name}...`);
	execSync(`mmdc -i "${input}" -o "${output}" -t default -w 1200 -b transparent -p "${puppeteerConfig}"`, {
		stdio: "inherit",
		shell: true
	});
}

console.log("Done.");

function isUpToDate(input, output) {
	return existsSync(output) && statSync(output).mtimeMs >= statSync(input).mtimeMs;
}
