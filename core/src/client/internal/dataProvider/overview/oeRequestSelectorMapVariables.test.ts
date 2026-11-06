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

import type { Query } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { QueryBuilder } from "@com.mgmtp.a12.querymodel/querymodel-core";

import {
	makeConfig,
	mockSelectors,
	SOURCE_DOC_REF,
	stubRequestSelectorMap
} from "./oeRequestSelectorMap.test-helpers.js";
import { createOERelationshipRequestSelectorMap } from "./OERequestSelectorMapFactory.js";

function productTypeConstraint(): Query.Operator | undefined {
	return QueryBuilder.exactMatch("/Category/AcceptedType", "${Product_DM, [/Product/Type]}").build();
}

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.overview.oeRequestSelectorMapVariables", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("substitutes a parent field placeholder into the constraint", () => {
		mockSelectors({ Product: { Type: "Footwear" } });

		const rsm = createOERelationshipRequestSelectorMap(stubRequestSelectorMap(productTypeConstraint()));
		const requests = rsm.loadListDocuments(makeConfig())({});

		expect(requests[0].params.query.constraint).toEqual({
			operator: "exact_match",
			field: "/Category/AcceptedType",
			value: "Footwear",
			caseSensitive: true
		});
	});

	test("leaves the placeholder of an empty parent field unchanged", () => {
		mockSelectors({ Product: { Type: "" } });

		const rsm = createOERelationshipRequestSelectorMap(stubRequestSelectorMap(productTypeConstraint()));
		const requests = rsm.loadListDocuments(makeConfig())({});

		expect(requests[0].params.query.constraint).toEqual({
			operator: "exact_match",
			field: "/Category/AcceptedType",
			value: "${Product_DM, [/Product/Type]}",
			caseSensitive: true
		});
	});

	test("leaves the placeholder of a parent field the document instance never carried unchanged", () => {
		mockSelectors({ Product: { Size: 42 } });

		const rsm = createOERelationshipRequestSelectorMap(stubRequestSelectorMap(productTypeConstraint()));
		const requests = rsm.loadListDocuments(makeConfig())({});

		expect(requests[0].params.query.constraint).toEqual({
			operator: "exact_match",
			field: "/Category/AcceptedType",
			value: "${Product_DM, [/Product/Type]}",
			caseSensitive: true
		});
	});

	test("falls back to the activity's root docRef when the holder names no source document", () => {
		const rootDocRef = "root-doc-1";
		const constraint = QueryBuilder.exactMatch("/Category/ProductRef", "${Product_DM, [/__meta/docRef]}").build();

		mockSelectors({ Product: { Type: "Footwear" } }, { sourceDocRef: undefined, rootDocRef });

		const rsm = createOERelationshipRequestSelectorMap(stubRequestSelectorMap(constraint));
		const requests = rsm.loadListDocuments(makeConfig())({});

		expect(requests[0].params.query.constraint).toEqual({
			operator: "exact_match",
			field: "/Category/ProductRef",
			value: rootDocRef,
			caseSensitive: true
		});
	});

	test("regression: a docRef-only placeholder with no parent document resolves as before", () => {
		const constraint = QueryBuilder.exactMatch("/Category/ProductRef", "${Product_DM, [/__meta/docRef]}").build();

		mockSelectors(undefined);

		const rsm = createOERelationshipRequestSelectorMap(stubRequestSelectorMap(constraint));
		const requests = rsm.loadListDocuments(makeConfig())({});

		expect(requests[0]).toEqual({
			jsonrpc: "2.0",
			method: "QUERY",
			id: "q1",
			params: {
				query: {
					projectionName: "document",
					targetDocumentModel: "Category_DM",
					paging: { pageSize: 20, pageNumber: 0 },
					constraint: {
						operator: "exact_match",
						field: "/Category/ProductRef",
						value: SOURCE_DOC_REF,
						caseSensitive: true
					},
					sort: undefined,
					fields: ["/Category/Name"],
					links: undefined,
					exclude: undefined
				}
			}
		});
	});
});
