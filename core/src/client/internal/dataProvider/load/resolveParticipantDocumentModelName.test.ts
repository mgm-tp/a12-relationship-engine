// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { resolveParticipantDocumentModelName } from "./resolveParticipantDocumentModelName.js";

function buildModelGraph(overrides: Partial<DeepPartial<ModelGraph>> = {}): DeepPartial<ModelGraph> {
	return {
		relationshipModels: [
			{
				header: { id: "CategoryCategory" },
				content: {
					entityCharacteristics: [
						{ role: "parent", documentModel: "ParentCategoryModel" },
						{ role: "child", documentModel: "ChildCategoryModel" }
					]
				}
			}
		],
		...overrides
	};
}

describe("resolveParticipantDocumentModelName", () => {
	test("returns undefined when modelGraph is undefined", () => {
		expect(resolveParticipantDocumentModelName("CategoryCategory", undefined, "parent")).toBeUndefined();
	});

	test("returns undefined when no relationship model matches the id", () => {
		const modelGraph = buildModelGraph();

		expect(
			resolveParticipantDocumentModelName("UnknownRelationship", modelGraph as ModelGraph, "parent")
		).toBeUndefined();
	});

	test("returns undefined when no characteristic matches the role", () => {
		const modelGraph = buildModelGraph();

		expect(
			resolveParticipantDocumentModelName("CategoryCategory", modelGraph as ModelGraph, "unknownRole")
		).toBeUndefined();
	});

	test("returns the parent role's document model, not the child's, when they differ", () => {
		const modelGraph = buildModelGraph();

		expect(resolveParticipantDocumentModelName("CategoryCategory", modelGraph as ModelGraph, "parent")).toBe(
			"ParentCategoryModel"
		);
	});

	test("returns the shared document model for a self-referencing relationship model", () => {
		const modelGraph = buildModelGraph({
			relationshipModels: [
				{
					header: { id: "CategoryCategory" },
					content: {
						entityCharacteristics: [
							{ role: "parent", documentModel: "CategoryModel" },
							{ role: "child", documentModel: "CategoryModel" }
						]
					}
				}
			]
		});

		expect(resolveParticipantDocumentModelName("CategoryCategory", modelGraph as ModelGraph, "child")).toBe(
			"CategoryModel"
		);
	});
});
