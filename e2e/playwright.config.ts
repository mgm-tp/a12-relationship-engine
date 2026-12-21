// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
	outputDir: "./target/test-results",
	testDir: "./tests",
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 1,
	workers: process.env.CI ? 2 : 4,
	reporter: [[process.env.CI ? "list" : "html", { outputFolder: "./target/playwright-report" }]],
	use: {
		baseURL: "http://localhost:17000/composable",
		trace: "on-first-retry"
	},
	globalSetup: "./support/global-setup",
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] }
		}
	],
	webServer: {
		command: 'pnpm -F "*-showcase" -F "*-server" start',
		url: "http://localhost:17090/actuator/health/initializationFinished",
		reuseExistingServer: !process.env.CI,
		cwd: "../",
		stdout: process.env.CI ? "ignore" : "pipe",
		timeout: 240 * 1000
	}
});
