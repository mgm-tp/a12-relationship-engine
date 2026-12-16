// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { extractionModelAttributeAccessor } from "../../../../../src/internal/steps/RuM/extraction/model-attribute-accessor.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createFormModel(overrides?: Record<string, unknown>) {
	return {
		header: {
			id: "TestForm",
			modelType: "form",
			modelVersion: "1.0.0",
			...overrides
		}
	};
}

// ---------------------------------------------------------------------------
// isTargetModel — must be form with bindingConfiguration annotation
// ---------------------------------------------------------------------------

describe("isTargetModel", () => {
	it("should return true for a form model with bindingConfiguration annotation", () => {
		const model = createFormModel({
			annotations: [{ name: "bindingConfiguration", value: "{}" }]
		});
		expect(extractionModelAttributeAccessor.isTargetModel(model)).toBe(true);
	});

	it("should return false for a form model without annotations", () => {
		const model = createFormModel();
		expect(extractionModelAttributeAccessor.isTargetModel(model)).toBe(false);
	});

	it("should return false for a form model with non-binding annotation", () => {
		const model = createFormModel({
			annotations: [{ name: "roles", value: "test" }]
		});
		expect(extractionModelAttributeAccessor.isTargetModel(model)).toBe(false);
	});

	it("should return false for a non-form model with binding annotation", () => {
		const model = {
			header: {
				id: "OverviewModel",
				modelType: "overview",
				modelVersion: "1.0.0",
				annotations: [{ name: "bindingConfiguration", value: "{}" }]
			}
		};
		expect(extractionModelAttributeAccessor.isTargetModel(model)).toBe(false);
	});

	it("should return false for a model with no header", () => {
		expect(extractionModelAttributeAccessor.isTargetModel({})).toBe(false);
	});
});

// ---------------------------------------------------------------------------
// isIgnoredModel — always returns false
// ---------------------------------------------------------------------------

describe("isIgnoredModel", () => {
	it("should return false for any model", () => {
		const isIgnored = extractionModelAttributeAccessor.isIgnoredModel;

		if (isIgnored) {
			expect(isIgnored({})).toBe(false);
			expect(isIgnored(createFormModel())).toBe(false);
		}
	});
});

// ---------------------------------------------------------------------------
// getId
// ---------------------------------------------------------------------------

describe("getId", () => {
	it("should return the model ID from header", () => {
		const model = createFormModel();
		expect(extractionModelAttributeAccessor.getId(model)).toBe("TestForm");
	});

	it("should return empty string for model without header", () => {
		expect(extractionModelAttributeAccessor.getId({})).toBe("");
	});

	it("should return empty string for model with header but no id", () => {
		const model = { header: { modelType: "form", modelVersion: "1.0.0" } };
		expect(extractionModelAttributeAccessor.getId(model)).toBe("");
	});
});

// ---------------------------------------------------------------------------
// getVersion — synthetic versioning logic
// ---------------------------------------------------------------------------

describe("getVersion", () => {
	it("should return '1.0.0' for models with bindingConfiguration annotation (synthetic version)", () => {
		const model = createFormModel({
			modelVersion: "2.0.0",
			annotations: [{ name: "bindingConfiguration", value: "{}" }]
		});
		// Even though modelVersion is "2.0.0", getVersion returns "1.0.0"
		// because hasBindingAnnotation takes priority
		expect(extractionModelAttributeAccessor.getVersion(model)).toBe("1.0.0");
	});

	it("should return modelVersion for models without binding annotation", () => {
		const model = createFormModel({ modelVersion: "3.0.0" });
		expect(extractionModelAttributeAccessor.getVersion(model)).toBe("3.0.0");
	});

	it("should return '1.0.0' as default when modelVersion is missing", () => {
		const model = createFormModel({ modelVersion: undefined });
		expect(extractionModelAttributeAccessor.getVersion(model)).toBe("1.0.0");
	});

	it("should return '1.0.0' for model without header", () => {
		expect(extractionModelAttributeAccessor.getVersion({})).toBe("1.0.0");
	});
});

// ---------------------------------------------------------------------------
// setVersion — currently a no-op
// ---------------------------------------------------------------------------

describe("setVersion", () => {
	it("should return the model unchanged", () => {
		const model = createFormModel({
			annotations: [{ name: "bindingConfiguration", value: "{}" }]
		});
		const result = extractionModelAttributeAccessor.setVersion(model, "2.0.0-alpha.2");
		expect(result).toBe(model);
		expect((result as Record<string, unknown>).header).toBe(model.header);
	});
});
