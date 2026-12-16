// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import type { GenericModel, MigrationStepContext } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import {
	readConfigFlags,
	extractionIsMigrated
} from "../../../../../src/internal/steps/RuM/extraction/extraction-config.js";

function createMigratedFormModel(): GenericModel {
	return {
		header: {
			id: "form:test",
			modelType: "form",
			modelVersion: "28.4.0",
			modelReferences: [{ id: "rum:test", modelType: "relationship-ui" }],
			annotations: [{ name: "bindingConfiguration", value: "{}" }]
		},
		content: {}
	};
}

function createContext(userConfig: unknown): MigrationStepContext {
	return { userConfig } as unknown as MigrationStepContext;
}

describe("readConfigFlags", () => {
	it("recognizes the camelCase keepModels flag", () => {
		expect(readConfigFlags(createContext({ keepModels: true }))).toEqual({ keepModels: true });
	});

	it("recognizes the kebab-case keep-models flag", () => {
		expect(readConfigFlags(createContext({ "keep-models": true }))).toEqual({ keepModels: true });
	});

	it("ignores malformed config values", () => {
		expect(readConfigFlags(createContext({ keepModels: "true", "keep-models": 1 }))).toEqual({
			keepModels: false
		});
		expect(readConfigFlags(createContext("invalid"))).toEqual({ keepModels: false });
		expect(readConfigFlags(undefined)).toEqual({ keepModels: false });
	});
});

describe("extractionIsMigrated", () => {
	it("does not treat keepModels=true as migrated when binding annotation still exists", () => {
		const model = createMigratedFormModel();

		expect(extractionIsMigrated(model, createContext({ keepModels: true }))).toBe(false);
	});

	it("supports the raw CLI keep-models passthrough flag", () => {
		const model = createMigratedFormModel();

		expect(extractionIsMigrated(model, createContext({ "keep-models": true }))).toBe(false);
	});
});
