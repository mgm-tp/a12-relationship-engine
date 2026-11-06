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
