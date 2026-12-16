// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import pluginReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		setupFiles: ["./src/test/utils/vitest.setup.ts"],
		environment: "jsdom",
		deps: { optimizer: { web: { enabled: true } }, web: { transformAssets: true } },
		maxWorkers: process.env.CI ? 2 : "50%",
		environmentOptions: { jsdom: { userAgent: "node.js" } },
		pool: "threads",
		isolate: false,
		clearMocks: true,
		testTimeout: 60000,
		hookTimeout: 60000,
		projects: [
			{
				extends: true,
				test: {
					name: "shared",
					include: ["src/**/*.spec.ts", "src/**/*.spec.tsx", "src/**/*.test.tsx", "src/**/*.test.ts"],
					exclude: ["src/test/unit/extensions/crud/form-engine.spec.tsx"]
				}
			},
			// Its vi.mock of formengine-core misses when another file already loaded the real module
			{
				extends: true,
				test: { name: "isolated", include: ["src/test/unit/extensions/crud/form-engine.spec.tsx"], isolate: true }
			}
		]
	},
	plugins: [pluginReact()]
});
