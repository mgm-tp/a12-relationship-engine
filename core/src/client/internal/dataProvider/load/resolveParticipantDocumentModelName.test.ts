/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
