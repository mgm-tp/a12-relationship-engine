// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import Fs from "node:fs/promises";
import Path from "node:path";

import { create } from "browser-sync";

import { compileDoc } from "./compile.js";
import Config from "./config.js";

const browserSync = create();

async function compile() {
	await compileDoc();
	await compileEntryPage();
}

compile()
	.then(async () => {
		browserSync.init({
			port: 17001,
			open: false,
			watch: true,
			online: false,
			logLevel: "silent",
			server: { baseDir: Config.buildDir }
		});

		await Promise.all([watchDirectory(Config.relationship.srcDir), watchDirectory(Config.crud.srcDir)]);
	})
	.catch((error) => {
		console.error(error);
		process.exit(1);
	});

async function watchDirectory(dir) {
	for await (const { filename } of Fs.watch(dir, { recursive: true })) {
		console.log(`Detected changes on file: ${filename} in ${dir}`);
		await compile();
		browserSync.reload();
	}
}

process.on("SIGINT", () => {
	process.exit();
});

async function compileEntryPage() {
	const content = (await Fs.readdir(Config.buildDir, { withFileTypes: true }))
		.filter((dir) => dir.isDirectory())
		.map(({ name }) => `<li><a href="./${name}">${name}</a></li>`)
		.join("\n");

	await Fs.writeFile(Path.join(Config.buildDir, "index.html"), `<ul>${content}</ul>`, "utf-8");
}
