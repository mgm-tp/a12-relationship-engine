// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi, test, expect, describe, afterEach } from "vitest";

import type { Query } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { QueryBuilder } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { makeConfig, mockSelectors, stubRequestSelectorMap } from "./oeRequestSelectorMap.test-helpers.js";
import { createOERelationshipRequestSelectorMap } from "./OERequestSelectorMapFactory.js";

function linksWithParentFieldConstraint(): Query.QueryLink[] {
	return [
		{
			relationshipModel: "ProductCategory",
			targetRole: "category",
			constraint: QueryBuilder.exactMatch("/Category/AcceptedType", "${Product_DM, [/Product/Type]}").build(),
			linkDocumentConstraint: QueryBuilder.exactMatch("/Link/Kind", "${Product_DM, [/Product/Note]}").build()
		}
	] as Query.QueryLink[];
}

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.overview.oeRequestSelectorMapLinks", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("leaves the placeholders of empty parent fields inside link constraints unchanged", () => {
		mockSelectors({ Product: { Type: "" } });

		const rsm = createOERelationshipRequestSelectorMap(
			stubRequestSelectorMap(undefined, linksWithParentFieldConstraint())
		);
		const requests = rsm.loadListDocuments(makeConfig())({});

		expect(requests[0].params.query.links).toEqual([
			{
				relationshipModel: "ProductCategory",
				targetRole: "category",
				constraint: {
					operator: "exact_match",
					field: "/Category/AcceptedType",
					value: "${Product_DM, [/Product/Type]}",
					caseSensitive: true
				},
				linkDocumentConstraint: {
					operator: "exact_match",
					field: "/Link/Kind",
					value: "${Product_DM, [/Product/Note]}",
					caseSensitive: true
				},
				links: undefined
			}
		]);
	});

	test("substitutes a filled parent field inside a link constraint", () => {
		mockSelectors({ Product: { Type: "Footwear", Note: "n" } });

		const rsm = createOERelationshipRequestSelectorMap(
			stubRequestSelectorMap(undefined, linksWithParentFieldConstraint())
		);
		const requests = rsm.loadListDocuments(makeConfig())({});
		const links = requests[0].params.query.links as Query.QueryLink[];

		expect(links[0].constraint).toEqual({
			operator: "exact_match",
			field: "/Category/AcceptedType",
			value: "Footwear",
			caseSensitive: true
		});
	});
});
