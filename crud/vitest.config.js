// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { defineConfig } from "vitest/config";
import pluginReact from "@vitejs/plugin-react";

export default defineConfig({
	test: {
		setupFiles: ["./src/test/utils/vitest.setup.ts"],
		environment: "jsdom",
		include: ["src/**/*.spec.ts", "src/**/*.spec.tsx", "src/**/*.test.tsx", "src/**/*.test.ts"],
		deps: { optimizer: { web: { enabled: true } }, web: { transformAssets: true } },
		maxWorkers: process.env.CI ? 4 : "50%",
		environmentOptions: { jsdom: { userAgent: "node.js" } },
		pool: "vmForks",
		clearMocks: true,
		testTimeout: 60000,
		hookTimeout: 60000
	},
	plugins: [pluginReact()]
});
