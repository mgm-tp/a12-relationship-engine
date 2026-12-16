// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { devices, defineConfig } from "@playwright/test";

if (!process.env.BASE_URL) {
	process.env.BASE_URL = `http://127.0.0.1:17000`;
}

if (!process.env.BASE_ENTRY) {
	process.env.BASE_ENTRY = `composable-app/`;
}

process.env.APP_URL = `${process.env.BASE_URL}/${process.env.BASE_ENTRY}`;

// Both the local rsbuild dev server and the Jenkins docker image (nginx) serve the
// deprecated (pre-rework) showcase entry under `/app/`.
const DEPRECATED_APP_URL = `${process.env.BASE_URL}/app/`;

export default defineConfig({
	outputDir: "./target/test-results",
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 3 : 1,
	workers: process.env.CI ? 2 : 4,
	fullyParallel: true,
	reporter: [[process.env.CI ? "list" : "html", { outputFolder: "./target/playwright-report" }]],
	use: {
		baseURL: process.env.APP_URL,
		trace: "on-first-retry",
		screenshot: "only-on-failure",
		video: "retain-on-failure"
	},
	globalSetup: "./support/global-setup",
	globalTeardown: "./support/global-teardown",
	projects: [
		{
			name: "readonly",
			use: { ...devices["Desktop Chrome"] },
			testDir: "./tests/readonly-tests"
		},
		{
			name: "writeable",
			use: { ...devices["Desktop Chrome"] },
			testDir: "./tests/writeable-tests",
			workers: 1,
			dependencies: ["readonly"]
		},
		{
			name: "deprecated-readonly",
			use: { ...devices["Desktop Chrome"], baseURL: DEPRECATED_APP_URL },
			testDir: "./tests/deprecated/readonly-tests"
		},
		{
			name: "deprecated-writeable",
			use: { ...devices["Desktop Chrome"], baseURL: DEPRECATED_APP_URL },
			testDir: "./tests/deprecated/writeable-tests",
			workers: 1,
			dependencies: ["writeable", "deprecated-readonly"]
		}
	],
	webServer: process.env.PLAYWRIGHT_NO_WEB_SERVER
		? undefined
		: {
				command: "pnpm start",
				url: "http://localhost:17090/actuator/health",
				reuseExistingServer: true,
				cwd: "../",
				stdout: "pipe",
				timeout: 240 * 1000
			}
});
