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
