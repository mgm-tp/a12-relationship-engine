// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import Fs from "node:fs/promises";
import Path from "node:path";

import asciidoctor0 from "asciidoctor";
import highlightJsExt from "asciidoctor-highlight.js";

const asciidoctor = asciidoctor0();
const registry = asciidoctor.Extensions.create();
highlightJsExt.register(registry);

import PackageJson from "../package.json" with { type: "json" };

import Config from "./config.js";

export async function compileDoc() {
	for (const component of ["relationship", "crud"]) {
		const config = Config[component];

		asciidoctor.convertFile(Path.join(config.srcDir, "index.adoc"), {
			to_dir: config.outDir,
			mkdirs: true,
			safe: 0,
			extension_registry: registry,
			attributes: {
				icons: "font",
				["source-highlighter"]: "highlightjs-ext",
				toclevels: 5,
				["toc-title"]: "Table of Contents",
				docinfo: "shared",
				docinfodir: config.resourcesDir,
				toc: "left",
				doctype: "article",
				["source-linenums-option"]: true,
				tabsize: 2,
				sectnums: true,
				sectanchors: true,
				sectlinks: true,
				experimental: true,
				sectids: true,
				encoding: "utf-8",
				lang: "en",
				fragment: true,
				xrefstyle: "short",
				standalone: true,
				revnumber: PackageJson.version,
				author: `${config.label} Product Team`
			}
		});

		await Fs.cp(config.srcAssets, config.outAssets, { recursive: true });
		await Fs.cp(config.srcStylesFile, config.outStylesFile);
	}
}

if (process.argv.some((arg) => arg.includes("scripts/compile"))) {
	compileDoc()
		.then(() => {
			console.log("Documentation compiled successfully");
		})
		.catch((error) => {
			console.error(error);
			process.exit(1);
		});
}
