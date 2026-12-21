// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect } from "vitest";

import { type ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { getDocumentModelOfSuperType } from "../../../../../internal/relationship/platform/getDocumentModelOfSuperType.js";

const modelGraph: ModelGraph = {
	documentModels: [
		{
			modelId: "Great-Grandparent",
			subTypes: ["Grandparent"],
			relations: []
		},
		{
			modelId: "Grandparent",
			subTypes: ["Parent"],
			relations: []
		},
		{
			modelId: "Parent",
			subTypes: ["Child"],
			relations: []
		},
		{
			modelId: "Child",
			subTypes: [],
			relations: []
		},
		{
			modelId: "Orphan",
			subTypes: [],
			relations: []
		}
	],
	composeDocumentModels: [],
	relationshipModels: []
};

describe("com.mgmtp.a12.client.lib.extensions.relationship.dataProvider", () => {
	describe("getDocumentModelOfSuperType", () => {
		test("returns undefined if given model has no super types", () => {
			const modelProvider = (id: string) => ({ header: { id } }) as DocumentModel;

			const result = getDocumentModelOfSuperType(modelProvider, modelGraph, "Orphan");
			expect(result?.header.id).to.equal(undefined);
		});

		describe("when the given model has a super type model", () => {
			test("that can provided, returns it", () => {
				const modelProvider = (id: string) => ({ header: { id } }) as DocumentModel;

				const result = getDocumentModelOfSuperType(modelProvider, modelGraph, "Child");
				expect(result?.header.id).to.equal("Parent");
			});

			describe("that can not be provided", () => {
				test("returns the closest providable super type", () => {
					const modelProvider = (id: string) =>
						id === "Great-Grandparent" ? ({ header: { id } } as DocumentModel) : undefined;

					const result = getDocumentModelOfSuperType(modelProvider, modelGraph, "Child");
					expect(result?.header.id).to.equal("Great-Grandparent");
				});

				test("returns undefined if no providable super type exists in the graph", () => {
					const modelProvider = () => undefined;

					const result = getDocumentModelOfSuperType(modelProvider, modelGraph, "Child");
					expect(result?.header.id).to.equal(undefined);
				});
			});
		});
	});
});
