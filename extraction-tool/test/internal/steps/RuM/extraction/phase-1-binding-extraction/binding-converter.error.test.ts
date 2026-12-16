// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import type { GenericModel } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import type { BindingModel } from "../../../../../../src/internal/steps/binding/binding-model.js";
import { BindingConversionError } from "../../../../../../src/internal/steps/RuM/extraction/phase-1-binding-extraction/binding-conversion-error.js";
import { convertLegacyBinding } from "../../../../../../src/internal/steps/RuM/extraction/phase-1-binding-extraction/binding-converter.js";
import { extractBindingModels } from "../../../../../../src/internal/steps/RuM/extraction/phase-1-binding-extraction/index.js";
import type { ExtractionLogger, PipelineContext } from "../../../../../../src/internal/steps/RuM/extraction/types.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const noopLogger: ExtractionLogger = { log: () => {}, info: () => {}, error: () => {} };

function createContext(overrides?: Record<string, unknown>): PipelineContext {
	return {
		formModel: {
			header: {
				id: "TestForm",
				modelType: "form",
				modelVersion: "1.0.0",
				modelReferences: [{ reference: "Overview", modelType: "overview", purpose: "overview" }],
				annotations: [],
				...(overrides?.header as Record<string, unknown> | undefined)
			},
			content: {
				screens: [],
				...(overrides?.content as Record<string, unknown> | undefined)
			}
		},
		formModelId: "TestForm",
		bindings: [],
		migrations: {
			pageSizeMigrations: [],
			rowActionMigrations: [],
			rowActivationMigrations: [],
			overviewLabelMigrations: []
		},
		keepModels: false,
		rolesAnnotations: [],
		logger: noopLogger
	};
}

function createBrokenBinding(overrides?: Record<string, unknown>): BindingModel {
	return {
		type: "relationship",
		elementId: "bad-element",
		details: {
			name: "BadBinding",
			relationshipName: "BadRelationship",
			targetRole: "Target",
			metaInformation: { version: "1.0.0" },
			components: [{ name: "UnknownComponent", id: "bad", models: [{ name: "Overview", use: "candidate" }] }],
			...(overrides as Record<string, unknown> | undefined)
		}
	} as unknown as BindingModel;
}

function makeFormModel(bindingEntries: object[]): GenericModel {
	return {
		header: {
			id: "TestForm",
			modelType: "form",
			modelVersion: "1.0.0",
			modelReferences: [{ reference: "Overview", modelType: "overview", purpose: "overview" }],
			annotations: [{ name: "bindingConfiguration", value: JSON.stringify(bindingEntries) }]
		}
	} as unknown as GenericModel;
}

// ---------------------------------------------------------------------------
// binding conversion failure behavior
// ---------------------------------------------------------------------------

describe("binding conversion error propagation", () => {
	it("should throw BindingConversionError from convertLegacyBinding with metadata and cause", () => {
		const badBinding = createBrokenBinding();

		expect(() => convertLegacyBinding(badBinding, createContext())).toThrow(BindingConversionError);

		try {
			convertLegacyBinding(badBinding, createContext());
		} catch (error) {
			if (!(error instanceof BindingConversionError)) {
				throw error;
			}

			expect(error.formModelId).toBe("TestForm");
			expect(error.bindingElementId).toBe("bad-element");
			expect(error.relationshipName).toBe("BadRelationship");
			expect(error.cause).toBeInstanceOf(Error);
			expect(error.name).toBe("BindingConversionError");
		}
	});

	it("should propagate BindingConversionError out of extractBindingModels", () => {
		const formModel = makeFormModel([createBrokenBinding()]);
		const context = createContext();

		expect(() => extractBindingModels(formModel, context)).toThrow(BindingConversionError);

		try {
			extractBindingModels(formModel, context);
		} catch (error) {
			if (!(error instanceof BindingConversionError)) {
				throw error;
			}

			expect(error.formModelId).toBe("TestForm");
			expect(error.bindingElementId).toBe("bad-element");
			expect(error.relationshipName).toBe("BadRelationship");
			expect(error.cause).toBeInstanceOf(Error);
		}
	});
});
