// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		include: ["test/**/*.test.ts"],
		maxWorkers: process.env.CI ? 2 : "50%",
		pool: "forks",
		clearMocks: true,
		coverage: {
			enabled: true,
			include: ["src/**/transform.ts"],
			reporter: ["text", "text-summary"],
			reportsDirectory: "./target/coverage",
			thresholds: {
				branches: 100,
				functions: 100,
				lines: 100,
				statements: 100
			}
		}
	}
});
