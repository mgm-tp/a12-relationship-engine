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

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { matches } from "./base.js";
import type { FindLinkParams } from "./types.js";

const RELATIONSHIP_MODEL = "CategoryCategory";

const SELF_REFERENTIAL_DESCRIPTOR: Relationship.LinkDescriptor = {
	relationshipModel: RELATIONSHIP_MODEL,
	entities: [
		{ role: "ParentCategory", docRef: "cat-1" },
		{ role: "ChildCategory", docRef: "cat-2" }
	]
};

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.link.base.matches", () => {
	test("matches a normal 2-entity link when source and target are on different entities", () => {
		const params: FindLinkParams = {
			relationshipName: RELATIONSHIP_MODEL,
			source: { role: "ParentCategory", docRef: "cat-1" },
			target: { role: "ChildCategory", docRef: "cat-2" }
		};

		expect(matches(SELF_REFERENTIAL_DESCRIPTOR, params)).toBe(true);
	});

	test("rejects a query whose source and target both resolve to the same entity", () => {
		// Duplicate-participant case: exactly one entity satisfies (docRef=cat-1, role=ParentCategory) —
		// nothing else can satisfy the identical target criterion as a distinct entity.
		const duplicateParams: FindLinkParams = {
			relationshipName: RELATIONSHIP_MODEL,
			source: { role: "ParentCategory", docRef: "cat-1" },
			target: { role: "ParentCategory", docRef: "cat-1" }
		};

		expect(matches(SELF_REFERENTIAL_DESCRIPTOR, duplicateParams)).toBe(false);
	});

	test("returns false when no entity satisfies the source criterion", () => {
		const params: FindLinkParams = {
			relationshipName: RELATIONSHIP_MODEL,
			source: { role: "ParentCategory", docRef: "missing" },
			target: { role: "ChildCategory", docRef: "cat-2" }
		};

		expect(matches(SELF_REFERENTIAL_DESCRIPTOR, params)).toBe(false);
	});

	test("returns false when no entity satisfies the target criterion", () => {
		const params: FindLinkParams = {
			relationshipName: RELATIONSHIP_MODEL,
			source: { role: "ParentCategory", docRef: "cat-1" },
			target: { role: "ChildCategory", docRef: "missing" }
		};

		expect(matches(SELF_REFERENTIAL_DESCRIPTOR, params)).toBe(false);
	});
});
