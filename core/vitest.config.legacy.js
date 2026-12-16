// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { defineConfig } from "vitest/config";

import sharedConfig from "./vitest.shared.js";

// mergeConfig concatenates array-valued keys (e.g. `include`) instead of replacing them, so
// narrowing must be done via spread, not mergeConfig, or the shared broad glob leaks back in.
export default defineConfig({
	...sharedConfig,
	test: {
		...sharedConfig.test,
		include: ["src/test/**/*.spec.ts", "src/test/**/*.spec.tsx", "src/test/**/*.test.ts", "src/test/**/*.test.tsx"]
	}
});
