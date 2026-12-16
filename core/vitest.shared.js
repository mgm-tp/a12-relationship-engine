// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import pluginReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
	/** Suppress annoying unsupported es2025 warning message from esbuild, which might crash Jenkins instance */
	esbuild: { tsconfigRaw: { compilerOptions: { target: "es2024", useDefineForClassFields: true } } },
	test: {
		setupFiles: ["./vitest.setup.ts"],
		environment: "jsdom",
		include: ["src/**/*.spec.ts", "src/**/*.spec.tsx", "src/**/*.test.tsx", "src/**/*.test.ts"],
		deps: { optimizer: { web: { enabled: true } }, web: { transformAssets: true } },
		maxWorkers: process.env.CI ? 2 : "50%",
		environmentOptions: { jsdom: { userAgent: "node.js" } },
		pool: "threads",
		isolate: false,
		clearMocks: true,
		testTimeout: 60000,
		hookTimeout: 60000
	},
	plugins: [pluginReact()]
});
