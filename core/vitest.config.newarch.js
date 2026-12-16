// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { mergeConfig, defineConfig, defaultExclude } from "vitest/config";

import sharedConfig from "./vitest.shared.js";

export default mergeConfig(
	sharedConfig,
	defineConfig({
		test: {
			include: ["src/**/*.spec.ts", "src/**/*.spec.tsx", "src/**/*.test.tsx", "src/**/*.test.ts"],
			exclude: [...defaultExclude, "src/test/**", "src/internal/**"]
		}
	})
);
