// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import Fs from "node:fs/promises";
import Path from "node:path";

import { createServer } from "vite";

import { compileDoc } from "./compile.js";
import Config from "./config.js";

const PORT = 17001;

process.on("SIGINT", () => {
	process.exit();
});

async function compile() {
	await compileDoc();
	await compileEntryPage();
}

await compile();

const server = await createServer({
	root: Config.buildDir,
	logLevel: "silent",
	server: { port: PORT }
});

await server.listen();
console.log(`Documentation live server: http://localhost:${PORT} (reloads on changes)`);

await Promise.all([watchDirectory(Config.relationship.srcDir), watchDirectory(Config.crud.srcDir)]);

async function watchDirectory(dir) {
	for await (const { filename } of Fs.watch(dir, { recursive: true })) {
		console.log(`Detected changes on file: ${filename} in ${dir}`);
		await compile();
		server.ws.send({ type: "full-reload" });
	}
}

async function compileEntryPage() {
	const content = (await Fs.readdir(Config.buildDir, { withFileTypes: true }))
		.filter((dir) => dir.isDirectory())
		.map(({ name }) => `<li><a href="./${name}/">${name}</a></li>`)
		.join("\n");

	await Fs.writeFile(Path.join(Config.buildDir, "index.html"), `<ul>${content}</ul>`, "utf-8");
}
