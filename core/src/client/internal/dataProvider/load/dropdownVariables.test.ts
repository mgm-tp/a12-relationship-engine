// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi, test, expect, describe, afterEach } from "vitest";

import { QueryBuilder } from "@com.mgmtp.a12.querymodel/querymodel-core";

import {
	makeDataHolder,
	makeQueryModel,
	mockSelectors,
	productTypeQueryModel,
	queryOf,
	runPlan
} from "./dropdownVariables.test-helpers.js";

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.dropdownVariables", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("available items: substitutes a parent field placeholder into the constraint", async () => {
		const queryModel = productTypeQueryModel();
		mockSelectors(queryModel, { Product: { Type: "Footwear" } });
		const plan = await runPlan("planForAvailableItems", queryModel, makeDataHolder({ searchText: "shoe" }));
		const constraint = queryOf(plan).constraint as { operands: unknown[] };
		expect(constraint.operands).toContainEqual({
			operator: "exact_match",
			field: "/Category/AcceptedType",
			value: "Footwear",
			caseSensitive: true
		});
	});

	test("available items: leaves the placeholder of an empty parent field unchanged", async () => {
		const queryModel = productTypeQueryModel();
		mockSelectors(queryModel, { Product: { Type: "" } });
		const plan = await runPlan("planForAvailableItems", queryModel, makeDataHolder({ searchText: "shoe" }));
		const constraint = queryOf(plan).constraint as { operands: unknown[] };

		expect(constraint.operands).toContainEqual({
			operator: "exact_match",
			field: "/Category/AcceptedType",
			value: "${Product_DM, [/Product/Type]}",
			caseSensitive: true
		});
	});

	test("selected items: substitutes a parent field placeholder into the constraint", async () => {
		const queryModel = productTypeQueryModel();
		mockSelectors(queryModel, { Product: { Type: "Footwear" } });
		const plan = await runPlan("planForSelectedItem", queryModel, makeDataHolder({}));

		expect(queryOf(plan).constraint).toEqual({
			operator: "exact_match",
			field: "/Category/AcceptedType",
			value: "Footwear",
			caseSensitive: true
		});
	});

	test("regression: a docRef-only placeholder with no parent document resolves as before", async () => {
		const queryModel = makeQueryModel(
			QueryBuilder.exactMatch("/Category/ProductRef", "${Product_DM, [/__meta/docRef]}").build()
		);
		mockSelectors(queryModel, undefined);
		const plan = await runPlan("planForSelectedItem", queryModel, makeDataHolder({}));

		expect(plan?.requests[0]).toEqual({
			jsonrpc: "2.0",
			method: "QUERY",
			id: "q",
			params: {
				query: {
					targetDocumentModel: "Category_DM",
					projectionName: "document",
					paging: { pageNumber: 0, pageSize: 20 },
					fields: ["/Category/Name"],
					constraint: {
						operator: "exact_match",
						field: "/Category/ProductRef",
						value: "prod-1",
						caseSensitive: true
					},
					links: undefined
				}
			}
		});
	});
});
