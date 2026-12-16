// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
