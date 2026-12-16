// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { requireWorkspaceModel } from "../../../../../../src/internal/steps/RuM/extraction/model-accessors/workspace-model-resolver.js";

describe("requireWorkspaceModel", () => {
	it("should return the resolved model when present with a structural model header", () => {
		const model = {
			header: {
				id: "TestModel",
				modelType: "document",
				modelVersion: "1.0.0"
			}
		};
		const resolveModel = (modelId: string) => (modelId === "TestModel" ? model : undefined);

		expect(requireWorkspaceModel("TestModel", resolveModel)).toBe(model);
	});

	it("should throw when model resolution fails", () => {
		const resolveModel = (_modelId: string) => undefined;

		expect(() => requireWorkspaceModel("TestModelId", resolveModel)).toThrow(
			"Invalid workspace! Cannot found TestModelId"
		);
	});

	it("should throw when the resolved model does not expose a valid model header", () => {
		const resolveModel = (modelId: string) => (modelId === "TestModel" ? { id: "TestModel" } : undefined);

		expect(() => requireWorkspaceModel("TestModel", resolveModel)).toThrow(
			"Invalid workspace! Invalid model TestModel"
		);
	});
});
