// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import semverSatisfies from "semver/functions/satisfies.js";
import { test, expect } from "vitest";

import corePackageJson from "../../core/package.json" with { type: "json" };
import { SUPPORTED_MODEL_VERSIONS } from "../../core/src/models/internal/supported-model-versions.js";
import { RUM_VERSION } from "../../extraction-tool/src/internal/steps/RuM/extraction/versions.js";
import { MIGRATION_STEPS } from "../src/internal/steps/index.js";

test("latest migration step satisfies the core supported model version range", () => {
	const latestVersion = MIGRATION_STEPS.at(-1)?.version;

	if (latestVersion === undefined) {
		expect.fail("Unable to determine latest migration step version");
	}

	expect(semverSatisfies(latestVersion, corePackageJson.modelVersion)).toBe(true);
	expect(corePackageJson.modelVersion).toBe(SUPPORTED_MODEL_VERSIONS);
});

test("the extraction tool writes the version of the latest migration step", () => {
	expect(RUM_VERSION).toBe(MIGRATION_STEPS.at(-1)?.version);
});
