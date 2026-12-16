// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as Path from "path";

import { defineConfig } from "@rsbuild/core";

const PATH = {
	NODE_MODULES: Path.join(__dirname, "node_modules"),
	SRC: Path.join(__dirname, "src"),
	ENTRY: Path.join(__dirname, "src", "cli.ts"),
	OUTPUT: Path.join(__dirname, "build"),
	LIB: Path.join(__dirname, "lib"),
	MODELS: Path.join(__dirname, "..", "showcase", "resources", "workspace", "models")
};

const config: ReturnType<typeof defineConfig> = defineConfig({
	source: {
		entry: { index: [PATH.ENTRY] }
	},
	output: {
		distPath: { root: PATH.OUTPUT },
		sourceMap: { js: "source-map" } as const,
		target: "node" as const,
		filename: { js: "services-utils.js" } as const,
		copy: [{ from: PATH.MODELS, to: "models" }]
	}
});

export default config;
