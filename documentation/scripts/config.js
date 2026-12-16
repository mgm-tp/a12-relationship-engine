// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import Path from "node:path";

const __dirname = import.meta.dirname;
const rootDir = Path.join(__dirname, "..");
const buildDir = Path.join(rootDir, "build");

function createConfig(name, label) {
	const srcDir = Path.join(rootDir, name, "src");
	const outDir = Path.join(rootDir, "build", name);
	const resourcesDir = Path.join(rootDir, "resources");

	return {
		label,

		srcDir,
		outDir,
		resourcesDir,

		srcAssets: Path.join(srcDir, "assets"),
		outAssets: Path.join(outDir, "assets"),

		srcStylesFile: Path.join(import.meta.dirname, "..", "node_modules", "highlight.js/styles/atom-one-light.css"),
		outStylesFile: Path.join(outDir, "styles", "highlightjs-theme.css")
	};
}

export default {
	relationship: createConfig("relationship", "Relationship Engine & CDM"),
	crud: createConfig("crud", "CRUD"),
	buildDir
};
